// Dev tekerlekli kamyonet (canavar kamyonet, "Boran"): markasız, özgün tasarım. Örnek alınan sınıf: 1,7 m lastikli gösteri
// kamyonetleri; eski usul düz kasalı kamyonet gövdesi, boru şasi, dört kollu akslar, sarmal yaylı amortisörler, kasada iskelet
// borular, altın bilezikli jantlar. Desen (çemberi izleyen dişli ağız, göz, "BORAN" yazısı, arkada Ağrı Dağı arması) koda çizilidir;
// başka markanın adı, logosu ya da karakteri yok.
// Çizim: boya, ayrıntı (şasi, akslar, iç, lambalar), tekerlek (4 örnek) = 3.
// Sözleşme: canavarOlustur({ mobil, renk }, bilgi?) → { grup, tekerler, onlar, tekerYaricap, surusAyar, farlar, lambalar, renkAyarla, … }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur } from './arac-ic.js';
import { egri, yumusak, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla } from './arac-ortak.js';

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const R = 0.84, YG = 0.42, IZ = 1.36, ON_AKS = 1.38, ARKA_AKS = -1.32;   // teker yarıçapı, yarı genişlik, merkez x, akslar
const ALT = 1.42, Z_ON = 2.36, Z_ARKA = -2.36, OMUZ = 0.06, PAY = 0.08; // gövde altı, burun, kuyruk, omuz yarıçapı, üst iç kenar
const KEMER_EN = 0.74, KEMER_BOY = 0.36;
const Z_KAPUT = 0.90, Z_KASA = -0.74, Y_KASA = 1.80;                    // kaput arkası, kasa önü, kasa tabanı
const YB = 2.03, YR = 2.50, RR = 0.085, RC = 0.07;                       // kabin altı, üstü, tavan ve köşe yuvarlağı
export const CANAVAR_SURUS = { maxHiz: 31, ivme: 9.5, fren: 14, donus: 0.80, agirlik: 4500, yerdenYukseklik: 0.62, tekerYaricap: R, aks: ON_AKS - ARKA_AKS };

const HAKI = '#4e5533', KOYU = '#262b1c', SIYAH = '#121315', BORU = '#1a1b1d', ALTIN = '#c8a02a', KROM = '#cfd2d6', LASTIK = '#131416';

const belY = egri([[-2.4, YB], [0.9, YB], [1.7, 2.0], [2.4, 1.95]]);
const enW = egri([[-2.4, 0.888], [-1.5, 0.915], [0, 0.925], [1.2, 0.915], [1.9, 0.890], [2.4, 0.842]]);
const icGir = egri([[0, 0.045], [0.25, 0.022], [0.55, 0.002], [0.62, 0], [0.72, 0.010], [0.86, 0.016], [1, 0.02]]); // omuz çizgisi 0,62'de
function altY(z) { // gövde alt kenarı: çamurluk kemerleriyle
  let y = ALT;
  for (const za of [ON_AKS, ARKA_AKS]) { const t = Math.abs((z - za) / KEMER_EN); if (t < 1) y = Math.max(y, ALT + KEMER_BOY * Math.pow(1 - Math.pow(t, 2.6), 1 / 2.2)); }
  return y;
}

const V = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const birim = (a) => { const L = Math.hypot(...a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };

// Izgarayı üçgene çevir: normaller komşulardan (ya da N ile verilir), dış yön dis(p) ile seçilir. yaz(p, n, i, j) köşe yazar.
function izgara(P, dis, yaz, N = null) {
  const m = P.length, n = P[0].length, nor = N ?? P.map((s, i) => s.map((p, j) => {
    const a = cik(P[Math.min(m - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), b = cik(P[i][Math.min(n - 1, j + 1)], P[i][Math.max(0, j - 1)]);
    let v = carp(a, b); if (Math.hypot(...v) < 1e-9) v = dis(p); v = birim(v); return nokta(v, dis(p)) < 0 ? [-v[0], -v[1], -v[2]] : v;
  }));
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (const u of [[0, 1, 2], [0, 2, 3]]) {
      const [a, b, c] = u.map((k) => q[k]), pa = P[a[0]][a[1]], pb = P[b[0]][b[1]], pc = P[c[0]][c[1]], g = carp(cik(pb, pa), cik(pc, pa));
      if (Math.hypot(...g) < 1e-10) continue;
      const o = V(V(nor[a[0]][a[1]], nor[b[0]][b[1]], 1), nor[c[0]][c[1]], 1);
      for (const k of nokta(g, o) < 0 ? [a, c, b] : [a, b, c]) yaz(P[k[0]][k[1]], nor[k[0]][k[1]], k[0], k[1]);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Desen dokusu: 2048² (telefonda 1024²); 430 px/m. Üst iki sıra sol ve sağ yan, altta üstten görünüş; arka kapak ve ön yüz
// yan sıraların kasa üstündeki boş köşelerinde.
// ---------------------------------------------------------------------------------------------
const PX = 430, BOY = 2048, SIRA = 576, UST0 = 1152, ARKA_PX = 385;
const uvYan = (sol, z, y) => [(sol ? 2.38 - z : z + 2.38) * PX, (2.70 - y) * PX + (sol ? 0 : SIRA)];
const uvUst = (x, z) => [(2.38 - z) * PX, UST0 + (x + 0.975) * PX];
const uvArka = (x, y) => [1700 - x * ARKA_PX, 12 + (2.06 - y) * ARKA_PX];
const uvOn = (x, y) => [345 + x * ARKA_PX, SIRA + 12 + (2.03 - y) * ARKA_PX];

const HARF = { // çizgi harfler (0..1 kutu, y yukarı): yazı tipi yüklenmesini beklemez, her cihazda aynı
  A: [1, [[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]], B: [0.92, [[0, 0], [0, 1], [0.7, 1], [0.92, 0.86], [0.92, 0.66], [0.7, 0.53], [0, 0.53]], [[0.7, 0.53], [1, 0.38], [1, 0.14], [0.76, 0], [0, 0]]],
  O: [1, [[0.2, 0], [0, 0.2], [0, 0.8], [0.2, 1], [0.8, 1], [1, 0.8], [1, 0.2], [0.8, 0], [0.2, 0]]], R: [0.92, [[0, 0], [0, 1], [0.75, 1], [1, 0.85], [1, 0.62], [0.75, 0.47], [0, 0.47]], [[0.5, 0.47], [1, 0]]],
  N: [1, [[0, 0], [0, 1], [1, 0], [1, 1]]], G: [1, [[1, 0.8], [0.8, 1], [0.2, 1], [0, 0.8], [0, 0.2], [0.2, 0], [0.8, 0], [1, 0.2], [1, 0.48], [0.58, 0.48]]],
  'Ğ': [1, [[1, 0.8], [0.8, 1], [0.2, 1], [0, 0.8], [0, 0.2], [0.2, 0], [0.8, 0], [1, 0.2], [1, 0.48], [0.58, 0.48]], [[0.28, 1.30], [0.5, 1.18], [0.72, 1.30]]],
  I: [0.12, [[0.5, 0], [0.5, 1]]], D: [0.95, [[0, 0], [0, 1], [0.65, 1], [1, 0.75], [1, 0.25], [0.65, 0], [0, 0]]],
  0: [0.8, [[0.2, 0], [0, 0.2], [0, 0.8], [0.2, 1], [0.8, 1], [1, 0.8], [1, 0.2], [0.8, 0], [0.2, 0]]], 4: [0.85, [[0.75, 0], [0.75, 1], [0, 0.32], [1, 0.32]]], ' ': [0.5],
};
// yazıyı çizgilere ayır: [[x, y], …] listeleri, harf boyu 1; en = toplam genişlik
function yaziCizgi(yazi, oran = 0.72, ara = 0.30) {
  const l = []; let x = 0;
  for (const h of yazi) { const [w, ...c] = HARF[h] ?? HARF[' ']; for (const q of c) l.push(q.map(([a, b]) => [x + a * w * oran, b])); x += w * oran + ara; }
  return { l, en: x - ara };
}

function desenCiz(c, olcek, renk) {
  const g = c.getContext('2d'); g.setTransform(olcek, 0, 0, olcek, 0, 0); g.lineJoin = g.lineCap = 'round';
  let tohum = 7; const rs = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const t = C(renk), ton = (k, a = 1) => { const q = t.clone().multiplyScalar(k); return `rgba(${q.getStyle().match(/[\d.]+/g).slice(0, 3).join(',')},${a})`; };
  g.fillStyle = ton(1); g.fillRect(0, 0, BOY, BOY);
  for (let i = 0; i < 260; i++) { // boyanın hafif dalgası, güneş solması
    const x = rs() * BOY, y = rs() * BOY, r = 40 + rs() * 150, q = g.createRadialGradient(x, y, 0, x, y, r), k = rs() < 0.5 ? 0.72 : 1.35;
    q.addColorStop(0, ton(k, 0.16)); q.addColorStop(1, ton(k, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const yol = (n, kapali = true) => { g.beginPath(); n.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (kapali) g.closePath(); };
  const egriYol = (n) => { g.beginPath(); g.moveTo(...n[0]); for (let i = 1; i < n.length - 1; i++) { const s = i === n.length - 2 ? n[i + 1] : [(n[i][0] + n[i + 1][0]) / 2, (n[i][1] + n[i + 1][1]) / 2]; g.quadraticCurveTo(...n[i], ...s); } };
  // tabela usulü yazı: koyu gölge, altın gövde, ince açık ışık
  const yazi = (s, x, y, h, { egik = 0.22, kal = 0.21, renk: rk = '#e0b83a', golge = '#15110a', ortala = false } = {}) => {
    const { l, en } = yaziCizgi(s), ciz = (w, dx, dy, r2) => { g.strokeStyle = r2; g.lineWidth = w; for (const q of l) { yol(q.map(([a, b]) => [x + (ortala ? -en * h / 2 : 0) + a * h + b * h * egik + dx, y - b * h + dy]), false); g.stroke(); } };
    ciz(h * (kal + 0.13), h * 0.045, h * 0.055, golge); ciz(h * kal, 0, 0, rk); ciz(h * kal * 0.22, -h * 0.03, -h * 0.045, 'rgba(255,240,190,.55)');
  };
  const persin = (n, ad = 0.05) => { // perçin sırası
    for (let i = 0; i < n.length - 1; i++) { const [a, b] = [n[i], n[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / (ad * PX)));
      for (let j = 0; j <= k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, y = a[1] + (b[1] - a[1]) * j / k; g.fillStyle = ton(0.45, 0.8); g.beginPath(); g.arc(x, y + 0.8, 2.7, 0, 7); g.fill(); g.fillStyle = ton(1.7, 0.75); g.beginPath(); g.arc(x - 0.5, y - 0.6, 1.5, 0, 7); g.fill(); } }
  };
  const derz = (n, w = 3) => { g.strokeStyle = ton(1.7, 0.45); g.lineWidth = w; yol(n.map(([x, y]) => [x + 1.6, y + 1.6]), false); g.stroke(); g.strokeStyle = 'rgba(12,14,9,.92)'; g.lineWidth = w; yol(n, false); g.stroke(); };
  // Ağrı Dağı: büyük ve küçük doruk, karlı tepe
  const dag = (x, y, w, kaya, kar) => {
    const P = (a, b) => [x + a * w, y - b * w];
    g.fillStyle = kaya; yol([P(-0.5, 0), P(-0.36, 0.09), P(-0.22, 0.24), P(-0.13, 0.335), P(-0.07, 0.345), P(0.0, 0.29), P(0.10, 0.17), P(0.19, 0.105), P(0.27, 0.165), P(0.32, 0.205), P(0.37, 0.16), P(0.45, 0.05), P(0.5, 0)]); g.fill();
    g.fillStyle = kar; yol([P(-0.245, 0.213), P(-0.13, 0.335), P(-0.07, 0.345), P(0.0, 0.29), P(0.045, 0.238), P(0.0, 0.218), P(-0.03, 0.25), P(-0.065, 0.195), P(-0.10, 0.24), P(-0.14, 0.18), P(-0.18, 0.225)]); g.fill();
    yol([P(0.285, 0.177), P(0.32, 0.205), P(0.35, 0.178), P(0.33, 0.165), P(0.315, 0.182)]); g.fill();
  };

  for (const sol of [true, false]) {
    const A = (z, y) => uvYan(sol, z, y), y0 = sol ? 0 : SIRA;
    g.save(); g.beginPath(); g.rect(0, y0, BOY, SIRA); g.clip();
    // ağız: ön çamurluğun arkasından kapıya uzanır, kemer boşluğu gırtlağı olur
    const ustD = [A(1.34, 1.775), A(1.10, 1.885), A(0.78, 1.952), A(0.42, 1.962), A(0.12, 1.925), A(-0.05, 1.955)], altD = [A(-0.05, 1.955), A(0.05, 1.80), A(0.20, 1.655), A(0.42, 1.525), A(0.66, 1.425), A(0.90, 1.36)];
    const agizYol = () => { egriYol(ustD); for (let i = 1; i < altD.length - 1; i++) { const n = altD[i], s = i === altD.length - 2 ? altD[i + 1] : [(n[0] + altD[i + 1][0]) / 2, (n[1] + altD[i + 1][1]) / 2]; g.quadraticCurveTo(...n, ...s); } g.lineTo(...A(1.34, 1.36)); g.closePath(); };
    agizYol(); g.strokeStyle = '#14100d'; g.lineWidth = 34; g.stroke(); g.strokeStyle = '#a81d22'; g.lineWidth = 23; g.stroke(); g.strokeStyle = 'rgba(255,150,130,.35)'; g.lineWidth = 3; g.stroke();
    agizYol(); const q = g.createLinearGradient(...A(-0.05, 1.7), ...A(0.95, 1.7)); q.addColorStop(0, '#5d1216'); q.addColorStop(0.55, '#2c070a'); q.addColorStop(1, '#0c0405'); g.fillStyle = q; g.fill();
    g.save(); agizYol(); g.clip();
    const dis = (z, y, w, h, eg = 0) => { // diş: hafif kavisli üçgen, kökte gölge
      const [x, py] = A(z, y), [ux, uy] = A(z + eg, y - h), yy = w * PX / 2; g.beginPath(); g.moveTo(x - yy, py); g.quadraticCurveTo(x - yy * 0.55, (py + uy) / 2, ux, uy); g.quadraticCurveTo(x + yy * 0.75, (py + uy) / 2, x + yy, py); g.closePath();
      const d = g.createLinearGradient(0, py, 0, uy); d.addColorStop(0, '#b9ae92'); d.addColorStop(0.3, '#efe8d3'); d.addColorStop(1, '#fbf7ea'); g.fillStyle = d; g.fill(); g.strokeStyle = 'rgba(20,10,8,.75)'; g.lineWidth = 2.4; g.stroke();
    };
    for (const [z, y, w, h] of [[1.14, 1.90, 0.15, 0.19], [0.985, 1.94, 0.155, 0.25], [0.825, 1.968, 0.155, 0.275], [0.665, 1.982, 0.15, 0.25], [0.515, 1.985, 0.14, 0.21], [0.375, 1.98, 0.125, 0.165], [0.25, 1.965, 0.11, 0.12], [0.145, 1.95, 0.09, 0.085]]) dis(z, y, w, h, 0.02);
    for (const [z, y, w, h] of [[0.74, 1.38, 0.13, -0.20], [0.61, 1.425, 0.13, -0.205], [0.485, 1.475, 0.12, -0.18], [0.37, 1.535, 0.11, -0.145], [0.265, 1.60, 0.10, -0.115], [0.175, 1.67, 0.08, -0.085]]) dis(z, y, w, h, 0.03);
    g.restore();
    // göz: kemerin üstünde, öne doğru çatık
    const gz = [A(1.36, 1.945), A(1.62, 1.905), A(1.96, 1.812), A(1.80, 1.795), A(1.58, 1.812), A(1.43, 1.868)];
    yol(gz); g.strokeStyle = '#14100d'; g.lineWidth = 22; g.stroke(); g.fillStyle = '#e9b52c'; g.fill(); g.save(); yol(gz); g.clip(); const [ex, ey] = A(1.665, 1.862);
    g.fillStyle = '#d8541c'; g.beginPath(); g.arc(ex, ey, 27, 0, 7); g.fill(); g.fillStyle = '#0b0807'; g.beginPath(); g.ellipse(ex, ey, 9, 25, sol ? 0.25 : -0.25, 0, 7); g.fill(); g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(ex - 7, ey - 9, 4.5, 0, 7); g.fill(); g.restore();
    g.strokeStyle = '#14100d'; g.lineWidth = 15; yol([A(1.30, 1.985), A(1.60, 1.945), A(2.02, 1.835)], false); g.stroke();
    const [bx, by] = A(sol ? -0.95 : -2.10, 1.832); yazi('BORAN', bx, by, 62);
    const [kx, ky] = A(sol ? -0.20 : -0.455, 1.665); yazi('04', kx, ky, 72, { renk: '#ece7d6', golge: '#17130c' });
    for (let i = 0; i < 3; i++) { const [x, y] = A(-0.215 - i * 0.115, 1.555); dag(x, y, 45, '#ddd8c4', '#a81d22'); } // çıkılan doruklar
    // kapı, kasa aralığı, perçinler
    derz([A(0.74, 2.03), A(0.74, 1.62), A(0.66, 1.47), A(-0.50, 1.47), A(-0.50, 2.03)]); derz([A(Z_KASA, 1.40), A(Z_KASA, 2.12)], 9);
    persin([A(0.785, 2.0), A(0.785, 1.80)]); persin([A(-0.545, 2.0), A(-0.545, 1.46)]); persin([A(-0.80, 2.0), A(-0.80, 1.86)]); persin([A(-0.80, 1.985), A(-2.32, 1.985)]); persin([A(-2.325, 1.96), A(-2.325, 1.47)]); persin([A(-0.44, 1.452), A(0.62, 1.452)], 0.07); persin([A(2.14, 1.93), A(2.14, 1.56)]);
    const kir = g.createLinearGradient(0, A(0, 1.72)[1], 0, A(0, 1.40)[1]); kir.addColorStop(0, 'rgba(122,100,72,0)'); kir.addColorStop(1, 'rgba(122,100,72,.42)'); g.fillStyle = kir; g.fillRect(0, A(0, 1.72)[1], BOY, 0.34 * PX); // toz
    for (let i = 0; i < 90; i++) { const [x, y] = A(-2.3 + rs() * 4.5, 1.43 + Math.pow(rs(), 2) * 0.5); g.strokeStyle = rs() < 0.6 ? ton(1.8, 0.35) : 'rgba(40,34,24,.4)'; g.lineWidth = 0.8 + rs() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rs() - 0.5) * 34, y + (rs() - 0.5) * 7); g.stroke(); } // çizik
    g.restore();
  }
  { // üstten: kaput siyahı, kaput ve kapı derzleri, tavanda 04 (arkadan bakınca okunur)
    const A = uvUst;
    g.fillStyle = '#1b1d18'; yol([A(-0.40, 0.98), A(-0.30, 2.24), A(0.30, 2.24), A(0.40, 0.98)]); g.fill(); g.strokeStyle = '#d2a930'; g.lineWidth = 7; g.stroke();
    derz([A(-0.815, 0.90), A(0.815, 0.90)], 5); derz([A(-0.80, 0.92), A(-0.76, 2.18), A(0.76, 2.18), A(0.80, 0.92)], 4); derz([A(-0.97, Z_KASA), A(0.97, Z_KASA)], 9);
    for (const s of [-1, 1]) { persin([A(s * 0.77, 0.98), A(s * 0.735, 2.10)], 0.07); persin([A(s * 0.60, 0.22), A(s * 0.60, -0.50)], 0.06); }
    const [x, y] = A(0, -0.38); g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); yazi('04', 0, 0, 150, { ortala: true, egik: 0.16, renk: '#ece7d6' }); g.restore();
  }
  { // arka kapak: ortada arma (gece mavisi, turuncu güneş, Ağrı Dağı), solda ad, sağda 04
    const A = uvArka, [x, y] = A(0, 1.775);
    g.save(); g.beginPath(); g.rect(1352, 0, 696, 262); g.clip(); derz([A(0.80, 1.99), A(0.80, 1.55), A(-0.80, 1.55), A(-0.80, 1.99)], 4); persin([A(0.76, 1.96), A(-0.76, 1.96)], 0.055); persin([A(0.76, 1.58), A(-0.76, 1.58)], 0.055);
    g.beginPath(); g.arc(x, y, 76, 0, 7); g.fillStyle = '#14100d'; g.fill(); g.beginPath(); g.arc(x, y, 71, 0, 7); g.fillStyle = '#d9b03a'; g.fill(); g.beginPath(); g.arc(x, y, 64, 0, 7); g.save(); g.clip();
    const q = g.createLinearGradient(0, y - 64, 0, y + 50); q.addColorStop(0, '#1b2350'); q.addColorStop(0.65, '#6b3f7c'); q.addColorStop(1, '#d9713a'); g.fillStyle = q; g.fillRect(x - 70, y - 70, 140, 140);
    g.fillStyle = '#f5a53a'; g.beginPath(); g.arc(x + 24, y - 14, 17, 0, 7); g.fill(); dag(x - 2, y + 38, 138, '#2b2f3f', '#f4f2ea'); g.fillStyle = '#20271a'; g.fillRect(x - 70, y + 36, 140, 40); g.restore();
    yazi('BORAN', A(0.755, 0)[0], y + 20, 37); yazi('04', A(-0.36, 0)[0], y + 24, 48, { renk: '#ece7d6' }); g.restore();
  }
}

// ---------------------------------------------------------------------------------------------
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X)
// ---------------------------------------------------------------------------------------------
function tekerYigini(mobil) {
  const y = new Yigin(), seg = mobil ? 26 : 56;
  const torna = (prof, renk, m, sg = seg) => { y.ayar(renk, m); const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), sg); g.rotateZ(Math.PI / 2); y.geo(g); };
  const PROF = [[0.462, 0.385], [0.480, 0.418], [0.530, 0.440], [0.600, 0.446], [0.670, 0.436], [0.735, 0.400], [0.775, 0.330], [0.790, 0.200], [0.794, 0]];
  const yanX = egri(PROF.slice(0, 7)), icP = PROF.slice(0, -1).reverse().map(([r, x]) => [r, -x]);
  torna([...PROF, ...icP], LASTIK, M.LASTIK);
  // ok başı dişler: ortadan omza, omuzdan yanağa iner; iki yan yarım adım kaymalı
  const N = 14, YOL = [[-0.035, 0.838, 0.775, 0], [0.10, R, 0.775, 0.085], [0.22, 0.838, 0.772, 0.170], [0.330, 0.828, 0.760, 0.240], [0.418, 0.792, 0.725, 0.285], [0.468, 0.725, 0.68, 0.308], [0.474, 0.650, 0.64, 0.316]];
  for (const s of [1, -1]) for (let k = 0; k < N; k++) {
    const a0 = (k + (s < 0 ? 0.5 : 0)) / N * Math.PI * 2, kes = YOL.map(([x, rt, ra, da], i) => {
      const w = [0.052, 0.057, 0.060, 0.063, 0.063, 0.057, 0.046][i], P = (r, dx, dt) => { const a = a0 + da + dt / r; return [s * (x + dx), r * Math.cos(a), r * Math.sin(a)]; };
      const omuz = i > 3 ? (i - 3) / 3 : 0, iR = ra - 0.012, ix = omuz ? -0.03 * omuz : 0; // yanakta diş dışa (x) doğru kabarır
      return [P(iR, ix, -w * 1.25), P(rt - 0.012 * (1 - omuz), ix * 0.2, -w * 1.02), P(rt, 0, -w * 0.80), P(rt, 0, w * 0.80), P(rt - 0.012 * (1 - omuz), ix * 0.2, w * 1.02), P(iR, ix, w * 1.25)];
    });
    const orta = [s * 0.2, 0.70 * Math.cos(a0 + 0.14), 0.70 * Math.sin(a0 + 0.14)];
    y.ayar('#17181b', [0.86, 0]);
    const dort = (a, b, c, d) => { const n = birim(carp(cik(b, a), cik(c, a))), m2 = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4); if (nokta(n, cik(m2, orta)) < 0) y.dortgen(a, d, c, b); else y.dortgen(a, b, c, d); };
    for (let i = 0; i < kes.length - 1; i++) for (let j = 0; j < 5; j++) { if (mobil && (j === 1 || j === 3)) { continue; } const jj = mobil ? { 0: [0, 2], 2: [2, 3], 4: [3, 5] }[j] : [j, j + 1]; dort(kes[i][jj[0]], kes[i][jj[1]], kes[i + 1][jj[1]], kes[i + 1][jj[0]]); }
    for (const e of [kes[0], kes[kes.length - 1]]) { dort(e[0], e[1], e[4], e[5]); if (!mobil) dort(e[1], e[2], e[3], e[4]); }
  }
  if (!mobil) { // yanak: kabartma yazı ve ince halkalar
    y.ayar('#26282c', [0.7, 0]);
    const { l, en } = yaziCizgi('AĞRI DAĞI', 0.8, 0.34), h = 0.062, r0 = 0.545;
    for (const s of [0, Math.PI]) for (const q of l) {
      const n = []; for (let i = 0; i < q.length - 1; i++) { const k = Math.max(1, Math.ceil(Math.abs(q[i + 1][0] - q[i][0]) / 0.4)); for (let j = 0; j < k; j++) n.push([q[i][0] + (q[i + 1][0] - q[i][0]) * j / k, q[i][1] + (q[i + 1][1] - q[i][1]) * j / k]); } n.push(q[q.length - 1]);
      const P = n.map(([a, b]) => { const r = r0 + b * h, t = s + (a - en / 2) * h / r0; return [yanX(r), r * Math.cos(t), -r * Math.sin(t)]; });
      y.serit(P, P.map(() => [1, 0, 0]), 0.0135, -0.001, 0.007);
    }
    for (const r of [0.508, 0.647]) torna([[r - 0.006, yanX(r - 0.006) - 0.002], [r, yanX(r) + 0.006], [r + 0.006, yanX(r + 0.006) - 0.002]], '#1b1c1f', M.LASTIK);
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.62) continue; const P = [0.525, 0.575, 0.63].map((r) => [yanX(r), r * Math.cos(a + (r - 0.5) * 0.5), -r * Math.sin(a + (r - 0.5) * 0.5)]); y.serit(P, P.map(() => [1, 0, 0]), 0.008, -0.001, 0.004); }
  }
  // altın bilezik: düz halka, pahlı kenarlar, cıvatalar
  const BM = [0.34, 0.85];
  torna([[0.386, 0.400], [0.386, 0.430]], '#8f7120', BM); torna([[0.386, 0.430], [0.392, 0.437]], ALTIN, BM); torna([[0.392, 0.437], [0.464, 0.437]], ALTIN, BM); torna([[0.464, 0.437], [0.476, 0.428], [0.480, 0.405]], ALTIN, BM);
  const NC = mobil ? 12 : 24;
  for (let i = 0; i < NC; i++) {
    const a = (i + 0.5) / NC * Math.PI * 2, cy = 0.428 * Math.cos(a), cz = 0.428 * Math.sin(a);
    if (!mobil) y.ayar('#4a3a10', [0.6, 0.5]).geo(new THREE.CircleGeometry(0.0165, 10).rotateY(Math.PI / 2).translate(0.4378, cy, cz));
    y.ayar('#2a2b2e', [0.35, 0.9]).geo(new THREE.CylinderGeometry(0.0105, 0.0115, 0.012, 6).rotateZ(-Math.PI / 2).translate(0.443, cy, cz));
  }
  // derin koyu jant çanağı, sekiz kol, planet göbek
  torna([[0.352, 0.02], [0.372, 0.10], [0.378, 0.30], [0.388, 0.405]], '#1c1d20', [0.42, 0.6]); torna([[0.19, 0.055], [0.30, 0.035], [0.352, 0.02]], '#17181a', [0.5, 0.5]);
  for (let i = 0; i < 8; i++) { const m = new THREE.Matrix4().makeRotationX(i / 8 * Math.PI * 2); y.ayar('#232528', [0.45, 0.6]); y.yKutu(0.085, 0.272, 0, 0.075, 0.185, 0.045, 0.012, mobil ? 1 : 2, m); }
  torna([[0.0, 0.250], [0.060, 0.250]], '#3b3e43', [0.3, 0.8]); torna([[0.060, 0.250], [0.068, 0.242], [0.070, 0.215]], '#3b3e43', [0.3, 0.8]); torna([[0.070, 0.215], [0.150, 0.205]], HAKI, [0.5, 0.2]); torna([[0.150, 0.205], [0.172, 0.190], [0.182, 0.150], [0.190, 0.055]], HAKI, [0.5, 0.2]);
  if (!mobil) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; y.ayar(KROM, M.ALU).geo(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6).rotateZ(-Math.PI / 2).translate(0.214, 0.118 * Math.cos(a), 0.118 * Math.sin(a))); }
  // iç yüz: kapalı çanak
  y.ayar('#141517', [0.6, 0.3]); { const g = new THREE.LatheGeometry([[0.462, -0.385], [0.40, -0.392], [0.385, -0.25], [0.20, -0.20], [0.0, -0.20]].map(([r, x]) => new THREE.Vector2(r, -x)), seg); g.rotateZ(Math.PI / 2); y.geo(g); }
  return y;
}

// ---------------------------------------------------------------------------------------------
export function canavarOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil, grup = new THREE.Group(); grup.name = 'canavar';
  let renk = sec.renk ?? bilgi?.varsayilanRenk ?? HAKI;
  const bP = [], bN = [], bU = [], ayr = new Yigin(); ayr.ince = !mobil;
  const uvYaz = (u) => bU.push(u[0] / BOY, 1 - u[1] / BOY);
  const boyaIzgara = (P, dis, uv, N = null) => izgara(P, dis, (p, n, i, j) => { bP.push(...p); bN.push(...n); uvYaz(uv(p, i, j)); }, N);
  const ayrIzgara = (P, dis, renk2, m, N = null) => { ayr.ayar(renk2, m); izgara(P, dis, (p, n) => ayr.kose(p, n), N); };
  const ara = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

  // ============================ 1) GÖVDE KUŞAĞI ============================
  // Plan çizgisi (sol yarı): burun ortası → ön köşe → yan → arka köşe → arka orta. Her sütun: konum, dışa yön, bölge, alt kenar
  const PLAN = [];
  { const RO = 0.16, RA = 0.05, wo = enW(2.2), zf = (x) => Z_ON - 0.05 * (x / 0.8) ** 2, xk = wo - RO, zk = zf(xk) - RO, NK = mobil ? 5 : 8;
    for (const x of ara(0, xk, mobil ? 4 : 8)) PLAN.push({ x, z: zf(x), nx: 0.125 * x / 0.8, nz: 1, b: 'on', ab: 1.50 });
    for (let i = 1; i <= NK; i++) { const a = i / NK * Math.PI / 2, r = { x: xk + RO * Math.sin(a), z: zk + RO * Math.cos(a), nx: Math.sin(a), nz: Math.cos(a) }; if (i === NK >> 1) PLAN.push({ ...r, b: 'on', ab: 1.47 }); PLAN.push({ ...r, b: i < NK >> 1 ? 'on' : 'yan', ab: 1.50 - 0.08 * i / NK }); }
    const zs = [], kem = (za) => { const n = mobil ? 14 : 26; for (let k = 0; k <= n; k++) zs.push(za + KEMER_EN * Math.cos(Math.PI * k / n)); }; // uçlarda sık
    kem(ON_AKS); for (const z of ara(ON_AKS - KEMER_EN, ARKA_AKS + KEMER_EN, mobil ? 7 : 16).slice(1, -1)) zs.push(z); kem(ARKA_AKS); zs.push(Z_KAPUT, Z_KASA, -2.2);
    for (const z of [...new Set(zs.map((v) => +v.toFixed(4)))].sort((a, b) => b - a)) { const e = 0.01; PLAN.push({ x: enW(z), z, nx: 1, nz: -(enW(z + e) - enW(z - e)) / (2 * e), b: 'yan', ab: altY(z) }); }
    const wa = enW(Z_ARKA), xa = wa - RA; for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2, r = { x: xa + RA * Math.cos(a), z: Z_ARKA + RA - RA * Math.sin(a), nx: Math.cos(a), nz: -Math.sin(a) }; PLAN.push({ ...r, b: i <= 2 ? 'yan' : 'arka', ab: ALT + 0.04 * i / 4 }); if (i === 2) PLAN.push({ ...r, b: 'arka', ab: ALT + 0.02 }); }
    for (const x of ara(xa, 0, mobil ? 3 : 6).slice(1)) PLAN.push({ x, z: Z_ARKA, nx: 0, nz: -1, b: 'arka', ab: 1.46 });
    for (const p of PLAN) { const L = Math.hypot(p.nx, p.nz); p.nx /= L; p.nz /= L; p.bel = belY(p.z); }
  }
  const YK = mobil ? [0.3, 0.55, 0.62, 0.72, 1] : [0.12, 0.25, 0.38, 0.48, 0.56, 0.61, 0.63, 0.68, 0.74, 0.84, 1], NO = mobil ? 3 : 6;
  const sutun = (p) => { // bir sütunun köşeleri ve normalleri: alttan omza, omuz yayı, üst iç kenar
    const ys = p.bel - OMUZ, H = ys - ALT, P = [], N = [], koy = (y, d, a, b) => { P.push([p.x - p.nx * d, y, p.z - p.nz * d]); N.push(birim([p.nx * a, b, p.nz * a])); };
    for (const t of [null, ...YK]) { const y = t === null ? p.ab : Math.max(p.ab, ALT + t * H), k = (y - ALT) / H, e = 0.02; koy(y, icGir(k), 1, (icGir(k + e) - icGir(k - e)) / (2 * e * H)); }
    for (let i = 1; i <= NO; i++) { const a = i / NO * Math.PI / 2; koy(ys + OMUZ * Math.sin(a), 0.02 + OMUZ * (1 - Math.cos(a)), Math.cos(a), Math.sin(a)); }
    return { P, N };
  };
  const ayna = ([x, y, z]) => [-x, y, z];
  const bolgeUV = { yan: (p) => uvYan(p[0] > 0, p[2], p[1]), on: (p) => uvOn(p[0], p[1]), arka: (p) => uvArka(p[0], p[1]) };
  const kusak = PLAN.map(sutun);
  for (const s of [1, -1]) for (const b of ['on', 'yan', 'arka']) {
    const q = kusak.filter((_, i) => PLAN[i].b === b);
    boyaIzgara(q.map((k) => (s > 0 ? k.P : k.P.map(ayna))), () => [0, 0, 0], bolgeUV[b], q.map((k) => (s > 0 ? k.N : k.N.map(ayna))));
  }
  // gövde sacının içi ve alt kenarı (tek yüzlü boya içeriden görünmesin)
  for (const s of [1, -1]) {
    const S = (p) => (s > 0 ? p : ayna(p)), ic = PLAN.map((p) => { const f = Math.min(0.045, Math.abs(p.x)); return [[p.x - p.nx * f, p.ab, p.z - p.nz * 0.045], [p.x - p.nx * f, Math.max(p.ab + 0.01, 1.98), p.z - p.nz * 0.045]].map(S); });
    ayrIzgara(ic, (p) => [-p[0], 0, -p[2] * 0.2], KOYU, [0.9, 0]);
    ayrIzgara(PLAN.map((p, i) => [S(kusak[i].P[0]), ic[i][0]]), () => [0, -1, 0], KOYU, [0.8, 0]);
    for (const za of [ON_AKS, ARKA_AKS]) { // kemer dudağı
      const n = mobil ? 12 : 28, L = Array.from({ length: n + 1 }, (_, i) => { const z = za - KEMER_EN * Math.cos(Math.PI * i / n), y = altY(z); return S([enW(z) - icGir((y - ALT) / 0.55) + 0.004, y + (i === 0 || i === n ? -0.004 : 0), z]); });
      ayr.ayar('#1b1d1c', [0.6, 0.1]); for (let i = 0; i < n; i++) ayr.boru(L[i], L[i + 1], 0.014, mobil ? 5 : 8);
    }
  }

  // ============================ 2) KAPUT, KABİN ALTI, KASA ============================
  const ustP = PLAN.map((p) => [p.x - p.nx * PAY, p.bel, p.z - p.nz * PAY]);
  const kaputY = (x, z, xw) => { const e = Z_ON - 0.05 * (x / 0.8) ** 2 - PAY - z, s = yumusak(0, 0.30, e) * yumusak(Z_KAPUT, Z_KAPUT + 0.16, z); return belY(z) + s * (0.040 * (1 - Math.min(1, Math.abs(x) / xw) ** 2) + 0.030 * yumusak(0.43, 0.35, Math.abs(x))); };
  { const q = PLAN.map((p, i) => [p, ustP[i]]).filter(([p]) => p.z >= Z_KAPUT - 1e-6), n = mobil ? 14 : 30;
    boyaIzgara(q.map(([p, o]) => ara(-1, 1, n).map((k) => { const x = o[0] * k; return [x, kaputY(x, o[2], Math.max(0.3, enW(p.z) - PAY)), o[2]]; })), () => [0, 1, 0], (p) => uvUst(p[0], p[2])); }
  // kabin çizgisi: verilen yükseklikte (ya da tavanda içe çekilmiş) kapalı halka; parça + a (0..1)
  const xg = (y) => 0.80 - 0.10 * (y - YB) / (YR - YB), za = (y) => 0.82 - 0.43 * (y - YB) / (YR - YB), zr = (y) => -0.655 + 0.06 * (y - YB) / (YR - YB);
  function kabin(par, a, y, ic = 0) {
    const w = xg(Math.min(y, YR)) - ic, o = za(Math.min(y, YR)) - ic, r = zr(Math.min(y, YR)) + ic, rc = Math.max(0.012, RC - ic * 0.4), k = (cx, cz, aci) => [cx + rc * Math.cos(aci), y, cz + rc * Math.sin(aci)];
    const by = 1 - (2 * a - 1) ** 2;
    switch (par) {
      case 0: return [(w - rc) * (2 * a - 1), y, o + 0.05 * by]; case 1: return k(w - rc, o - rc, Math.PI / 2 * (1 - a));
      case 2: return [w + 0.008 * by, y, o - rc + (r - o + 2 * rc) * a]; case 3: return k(w - rc, r + rc, -Math.PI / 2 * a);
      case 4: return [(w - rc) * (1 - 2 * a), y, r - 0.015 * by]; case 5: return k(-(w - rc), r + rc, -Math.PI / 2 * (1 + a));
      case 6: return [-w - 0.008 * by, y, r + rc + (o - r - 2 * rc) * a]; default: return k(-(w - rc), o - rc, Math.PI - Math.PI / 2 * a);
    }
  }
  const SAY = mobil ? [8, 3, 8, 3, 6, 3, 8, 3] : [16, 6, 16, 6, 10, 6, 16, 6], KY = ara(YB, YR, mobil ? 4 : 8);
  const kabN = (par, a, y) => { const e = 0.004, a0 = Math.max(0, a - e), a1 = Math.min(1, a + e), t = cik(kabin(par, a1, y), kabin(par, a0, y)), u = cik(kabin(par, a, Math.min(YR, y + e)), kabin(par, a, Math.max(YB, y - e))); const n = birim(carp(t, u)), p = kabin(par, a, y); return nokta(n, [p[0], 0, p[2] - 0.05]) < 0 ? [-n[0], -n[1], -n[2]] : n; };
  const kabUV = (par) => (p) => (par === 2 || par === 6 ? uvYan(p[0] > 0, p[2], p[1]) : uvYan(true, -1.0 - Math.abs(p[0]) * 0.1, 1.60 + (p[1] - YB) * 0.1)); // ön ve arka çerçeve düz boya
  const DELIK = { 0: [0.075, 0.925, YB + 0.045, YR - 0.035], 2: [0.10, 0.80, YB + 0.040, YR - 0.045], 4: [0.13, 0.87, YB + 0.12, YR - 0.06], 6: [0.20, 0.90, YB + 0.040, YR - 0.045] };
  for (let par = 0; par < 8; par++) {
    const d = DELIK[par], dg = (p) => [p[0], 0.2, p[2] - 0.05];
    if (!d) { const P = ara(0, 1, SAY[par]).map((a) => KY.map((y) => kabin(par, a, y))); boyaIzgara(P, dg, kabUV(3), ara(0, 1, SAY[par]).map((a) => KY.map((y) => kabN(par, a, y)))); ayrIzgara(P.map((s) => s.map((p) => [p[0] * 0.955, p[1], (p[2] - 0.05) * 0.955 + 0.05])), (p) => [-p[0], 0, -p[2]], '#1d1f1c', [0.85, 0]); continue; }
    const dis = [], n = SAY[par], m = KY.length - 1; // dış çerçeve (a, y) saat yönünde; komşu ızgaralarla aynı noktalar
    for (let i = 0; i < n; i++) dis.push([i / n, YB]); for (let i = 0; i < m; i++) dis.push([1, KY[i]]); for (let i = n; i > 0; i--) dis.push([i / n, YR]); for (let i = m; i >= 0; i--) dis.push([0, KY[i]]);
    const ic = dis.map(([a, y]) => { const u = 2 * a - 1, v = 2 * (y - YB) / (YR - YB) - 1, k = Math.pow(Math.abs(u) ** 9 + Math.abs(v) ** 9, 1 / 9); return [d[0] + (d[1] - d[0]) * (u / k + 1) / 2, d[2] + (d[3] - d[2]) * (v / k + 1) / 2]; });
    const satir = (f) => ara(0, 1, 2).map((k) => dis.map((o, i) => f(o[0] + (ic[i][0] - o[0]) * k, o[1] + (ic[i][1] - o[1]) * k)));
    boyaIzgara(satir((a, y) => kabin(par, a, y)), dg, kabUV(par), satir((a, y) => kabN(par, a, y)));
    ayrIzgara(satir((a, y) => V(kabin(par, a, y), kabN(par, a, y), -0.034)), (p) => [-p[0], 0, -p[2]], '#1d1f1c', [0.85, 0]);
    const O = [d[0] + d[1], d[2] + d[3]].map((v) => v / 2), orta = kabin(par, O[0], O[1]);
    ayrIzgara([0.002, -0.036].map((k) => ic.map(([a, y]) => V(kabin(par, a, y), kabN(par, a, y), k))), (p) => cik(orta, p), '#141614', [0.7, 0]);
  }
  { // tavan yuvarlağı ve üstü; içte koyu tavan döşemesi
    const halka = (y, ic) => { const l = []; for (let p = 0; p < 8; p++) for (let i = 0; i < SAY[p]; i++) l.push(kabin(p, i / SAY[p], y, ic)); l.push(l[0]); return l; }, L = [];
    for (let i = 0; i <= (mobil ? 3 : 6); i++) { const f = i / (mobil ? 3 : 6) * Math.PI / 2; L.push(halka(YR + RR * Math.sin(f), RR * (1 - Math.cos(f)))); }
    const son = L[L.length - 1], mz = (za(YR) + zr(YR)) / 2; for (const k of mobil ? [0.7, 0.35, 0] : [0.88, 0.7, 0.5, 0.3, 0.12, 0]) L.push(son.map((p) => [p[0] * k, YR + RR + 0.028 * (1 - k * k), mz + (p[2] - mz) * k]));
    boyaIzgara(L, (p) => [p[0] * 0.3, 1, (p[2] - mz) * 0.3], (p) => uvUst(p[0], p[2]));
    const T = halka(YR + 0.02, 0.03); ayrIzgara([T, T.map((p) => [p[0] * 0.02, YR + 0.05, mz + (p[2] - mz) * 0.02])], () => [0, -1, 0], '#1d1f1c', [0.9, 0]);
    // yağmur oluğu
    ayr.ayar('#191b18', [0.5, 0.1]); for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const f = (a) => { const p = kabin(2, a, YR - 0.004); return [s * (p[0] + 0.004), p[1], p[2]]; }; ayr.boru(f(i / 10), f((i + 1) / 10), 0.008, 5); }
    // kabin altı: omuzla kabin tabanı arasındaki düzlük
    const D0 = [], D1 = []; for (let p = 0; p < 8; p++) for (let i = 0; i <= SAY[p]; i++) {
      const a = i / SAY[p], q = kabin(p, a, YB), sx = p >= 1 && p <= 3 ? 1 : -1, wx = (z) => enW(z) - PAY; let o;
      if (p === 0) o = [q[0], Z_KAPUT]; else if (p === 4) o = [q[0], Z_KASA]; else if (p === 2 || p === 6) o = [sx * wx(q[2]), q[2]];
      else { const on = p === 1 || p === 7, uz = on ? Z_KAPUT : Z_KASA, t = p === 1 || p === 5 ? a : 1 - a, kose = [sx * wx(uz), uz], A = on ? [sx * (0.80 - RC), uz] : [sx * wx(-0.585), -0.585], B = on ? [sx * wx(0.75), 0.75] : [sx * (0.80 - RC), uz], u = p === 3 || p === 7 ? (p === 7 ? t : a) : (p === 5 ? 1 - a : a); o = u < 0.5 ? A.map((v, k) => v + (kose[k] - v) * u * 2) : kose.map((v, k) => v + (B[k] - v) * (u - 0.5) * 2); }
      D0.push(q); D1.push([o[0], YB, o[1]]); }
    boyaIzgara([D0, D1], () => [0, 1, 0], (p) => uvUst(p[0], p[2]), [D0, D1].map((l) => l.map(() => [0, 1, 0])));
  }
  { // kasa: küpeşte, iç duvarlar, oluklu taban
    const q = PLAN.map((p, i) => [p, ustP[i]]).filter(([p]) => p.z <= Z_KASA + 1e-6), icN = ([x, , z]) => [Math.min(x, enW(z) - 0.125), Math.max(z, Z_ARKA + 0.125)], U = (p) => uvUst(p[0], p[2]);
    for (const s of [1, -1]) { const S = (p) => (s > 0 ? p : ayna(p)); boyaIzgara(q.map(([, o]) => { const [x, z] = icN(o); return [S(o), S([x, YB, z])]; }), () => [0, 1, 0], U); boyaIzgara(q.map(([, o]) => { const [x, z] = icN(o); return [S([x, YB, z]), S([x, Y_KASA, z])]; }), (p) => [-p[0], 0, -(p[2] + 1.5)], U); }
    const xi = enW(-1.5) - 0.125, z0 = Z_ARKA + 0.125, z1 = Z_KASA - 0.07;
    boyaIzgara([[[-xi, YB, Z_KASA], [xi, YB, Z_KASA]], [[-xi, YB, z1], [xi, YB, z1]]], () => [0, 1, 0], U); boyaIzgara([[[-xi, YB, z1], [xi, YB, z1]], [[-xi, Y_KASA, z1], [xi, Y_KASA, z1]]], () => [0, 0, -1], U);
    const no = mobil ? 9 : 18, T = []; for (let i = 0; i < no; i++) { const x0 = -xi + 2 * xi * i / no, w = 2 * xi / no; T.push([x0 + w * 0.1, 0], [x0 + w * 0.2, 0.014], [x0 + w * 0.6, 0.014], [x0 + w * 0.7, 0]); }
    boyaIzgara([z0, z1].map((z) => [[-xi, 0], ...T, [xi, 0]].map(([x, y]) => [x, Y_KASA + y, z])), () => [0, 1, 0], U);
    ayr.ayar('#161815', [0.9, 0]).kutu(-0.84, 0.84, Y_KASA - 0.05, Y_KASA - 0.004, Z_ARKA + 0.06, Z_KASA);
  }

  // ============================ 3) ÖN YÜZ, LAMBALAR ============================
  const onZ = (x) => Z_ON - 0.05 * (x / 0.8) ** 2, sg = mobil ? 12 : 28, disk = (r, x, y, z, renk2, m, k = K.YOK, geri = false) => ayr.ayar(renk2, m, k).geo(new THREE.CircleGeometry(r, sg).rotateY(geri ? Math.PI : 0).translate(x, y, z));
  const halkaT = (r, b, x, y, z, renk2, m) => ayr.ayar(renk2, m).geo(new THREE.TorusGeometry(r, b, mobil ? 5 : 9, sg).translate(x, y, z));
  ayr.ayar('#0d0e0f', [0.7, 0.1]); ayr.yKutu(0, 1.735, 2.345, 1.40, 0.255, 0.05, 0.022, 2);
  const farNoktalari = [], stopNoktalari = [];
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) { ayr.ayar('#3a3d40', M.ALU_MAT); ayr.boru([s * 0.0, 1.635 + i * 0.040, 2.378], [s * 0.455, 1.635 + i * 0.040, 2.362], 0.0085, mobil ? 5 : 8); }
    const x = s * 0.575, z = 2.372; halkaT(0.098, 0.013, x, 1.735, z, KROM, M.KROM); disk(0.094, x, 1.735, z + 0.002, '#aeb4ba', M.REFLEKTOR); disk(0.088, x, 1.735, z + 0.006, '#e9edf0', M.LENS, K.FAR); if (!mobil) for (const d of [-0.045, 0, 0.045]) ayr.ayar('#c5cbd0', M.LENS).yKutu(x + d, 1.735, z + 0.008, 0.004, Math.sqrt(0.0074 - d * d) * 1.9, 0.004, 0.0015, 1);
    ayr.ayar('#d9831c', [0.25, 0], s > 0 ? K.SOL : K.SAG).yKutu(s * 0.60, 1.565, 2.338, 0.13, 0.036, 0.02, 0.008, 2);
    farNoktalari.push({ x, y: 1.735, z: z + 0.03 });
    ayr.ayar('#1a1b1c', [0.5, 0.2]).yKutu(s * 0.832, 1.755, Z_ARKA - 0.004, 0.062, 0.30, 0.02, 0.012, 2); ayr.ayar('#8f1218', [0.2, 0], K.STOP).yKutu(s * 0.832, 1.815, Z_ARKA - 0.012, 0.046, 0.15, 0.014, 0.007, 2); ayr.ayar('#c9781e', [0.2, 0], s > 0 ? K.SOL : K.SAG).yKutu(s * 0.832, 1.700, Z_ARKA - 0.012, 0.046, 0.058, 0.014, 0.007, 2); ayr.ayar('#d9d9d4', [0.2, 0], K.GERI).yKutu(s * 0.832, 1.645, Z_ARKA - 0.012, 0.046, 0.035, 0.014, 0.007, 2);
    stopNoktalari.push({ x: s * 0.832, y: 1.8, z: Z_ARKA - 0.03 });
    // kapı kolu ve menteşeler
    ayr.ayar(KROM, M.KROM).yKutu(s * 0.932, 1.90, -0.385, 0.018, 0.022, 0.13, 0.008, 2); ayr.ayar('#1b1d1a', [0.5, 0.2]).yKutu(s * 0.921, 1.90, -0.385, 0.012, 0.040, 0.16, 0.005, 1);
    // yan ayna
    ayr.ayar(BORU, [0.5, 0.4]); ayr.boru([s * 0.84, 2.035, 0.60], [s * 1.00, 2.17, 0.64], 0.010, 6); ayr.boru([s * 0.84, 2.035, 0.50], [s * 1.00, 2.15, 0.63], 0.008, 6); ayr.yKutu(s * 1.03, 2.21, 0.64, 0.17, 0.115, 0.045, 0.02, 3); ayr.ayar('#9fb0bd', [0.03, 1]).yKutu(s * 1.03, 2.21, 0.616, 0.145, 0.092, 0.006, 0.002, 1);
  }
  if (!mobil) for (const x of [-0.72, 0.72]) { ayr.ayar('#191b1a', [0.5, 0.3]); ayr.yKutu(x, 2.000, Z_ARKA - 0.002, 0.10, 0.026, 0.020, 0.008, 2); }
  // kaput üstü hava alığı
  { const y0 = 2.055; ayr.ayar('#1b1d18', [0.5, 0.15]); ayr.yKutu(0, y0 + 0.055, 1.36, 0.40, 0.14, 0.52, 0.045, mobil ? 2 : 5); ayr.ayar('#050505', [0.95, 0]).yKutu(0, y0 + 0.068, 1.614, 0.33, 0.075, 0.02, 0.009, 2); ayr.ayar(ALTIN, [0.34, 0.85]); for (const x of [-0.11, 0, 0.11]) ayr.kutu(x - 0.004, x + 0.004, y0 + 0.032, y0 + 0.104, 1.618, 1.628); }

  // ============================ 4) ŞASİ, AKSLAR, SÜSPANSİYON ============================
  const ts = mobil ? 6 : 12, boru = (a, b, r, renk2 = BORU, m = [0.45, 0.45], r2 = r) => { ayr.ayar(renk2, m); ayr.boru(a, b, r, ts, r2); };
  const cift = (f) => { f(1); f(-1); };
  cift((s) => {
    boru([s * 0.40, 1.24, -2.16], [s * 0.40, 1.24, 2.16], 0.042); boru([s * 0.46, 1.62, -1.98], [s * 0.46, 1.62, 1.95], 0.034);
    const zz = [-1.98, -1.32, -0.66, 0, 0.66, 1.38, 1.95]; for (let i = 0; i < zz.length; i++) { boru([s * 0.40, 1.24, zz[i]], [s * 0.46, 1.62, zz[i]], 0.026); if (i) boru([s * 0.40, 1.24, zz[i - 1]], [s * 0.46, 1.62, zz[i]], 0.022); }
    boru([s * 0.40, 1.24, 2.16], [s * 0.46, 1.62, 1.95], 0.03); boru([s * 0.40, 1.24, -2.16], [s * 0.46, 1.62, -1.98], 0.03);
    // egzoz: yandan dört çıkışlı boru, marşpiyelin altında toplanır
    for (let i = 0; i < 4; i++) { const z = 0.60 - i * 0.13, P = [[0.42, 1.50, z + 0.10], [0.72, 1.45, z + 0.08], [0.90, 1.385, z - 0.02], [0.975, 1.345, z - 0.16]].map((p) => [s * p[0], p[1], p[2]]); for (let j = 0; j < 3; j++) boru(P[j], P[j + 1], 0.029, '#b9b3a6', [0.24, 1]); if (!mobil) for (const p of P.slice(1)) ayr.geo(new THREE.SphereGeometry(0.029, 10, 6).translate(...p)); }
    boru([s * 0.975, 1.345, 0.50], [s * 0.975, 1.345, -0.56], 0.052, '#c4c0b6', [0.20, 1]); boru([s * 0.975, 1.345, -0.56], [s * 1.02, 1.345, -0.68], 0.048, '#8d8374', [0.35, 1]); ayr.ayar('#070707', [0.95, 0]).geo(new THREE.CircleGeometry(0.043, 12).rotateY(Math.PI - s * 0.36).translate(s * 1.0205, 1.345, -0.6815));
    if (!mobil) for (let i = 0; i < 7; i++) ayr.ayar('#24211c', [0.8, 0.3]).yKutu(s * 1.0245, 1.352, 0.28 - i * 0.10, 0.008, 0.026, 0.066, 0.003, 1);
  });
  for (const z of [-2.16, -0.66, 0, 0.66, 2.16]) boru([-0.40, 1.24, z], [0.40, 1.24, z], 0.034); for (const z of [-1.98, 1.95]) boru([-0.46, 1.62, z], [0.46, 1.62, z], 0.03);
  const sarmal = (a, b, r, tel, tur) => { // sarmal yay
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), L = A.distanceTo(B), n = tur * (mobil ? 6 : 14), P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = t * tur * Math.PI * 2; P.push(new THREE.Vector3(Math.cos(w) * r, t * L, Math.sin(w) * r).applyQuaternion(q).add(A)); }
    ayr.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n, tel, mobil ? 3 : 6));
  };
  for (const zA of [ON_AKS, ARKA_AKS]) {
    const y = R, yu = zA > 0 ? 1.88 : 1.715, ic = zA > 0 ? -1 : 1; // ic: aracın ortasına doğru
    boru([-1.17, y, zA], [1.17, y, zA], 0.082, HAKI, [0.5, 0.2]); cift((s) => { boru([s * 0.24, y, zA], [s * 0.52, y, zA], 0.17, HAKI, [0.5, 0.2], 0.088); boru([s * 0.86, y, zA], [s * 0.96, y, zA], 0.17, HAKI, [0.5, 0.2]); boru([s * 0.96, y, zA], [s * 1.17, y, zA], 0.125, '#2a2c2f', [0.4, 0.6], 0.15); });
    ayr.ayar(HAKI, [0.5, 0.2]).geo(new THREE.SphereGeometry(0.235, ts * 2, ts).scale(1, 1, 0.92).translate(0, y, zA)); boru([0, y, zA], [0, y, zA - ic * 0.25], 0.13, '#3a3d40', [0.4, 0.7], 0.12); if (!mobil) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ayr.ayar(KROM, M.ALU).geo(new THREE.SphereGeometry(0.012, 6, 4).translate(Math.cos(a) * 0.10, y + Math.sin(a) * 0.10, zA - ic * 0.25)); }
    boru([0, y + 0.03, zA + ic * 0.20], [0, 1.18, zA + ic * 0.98], 0.038, '#8b8f94', [0.3, 0.9]); // şaft
    cift((s) => {
      // dört kol: aks → şasi ortası
      boru([s * 0.62, y - 0.10, zA + ic * 0.05], [s * 0.42, 1.18, zA + ic * 1.02], 0.036, HAKI, [0.45, 0.25]); boru([s * 0.60, y + 0.17, zA], [s * 0.30, 1.42, zA + ic * 0.86], 0.030, HAKI, [0.45, 0.25]);
      ayr.ayar(HAKI, [0.5, 0.2]).yKutu(s * 0.62, y + 0.02, zA, 0.10, 0.40, 0.22, 0.03, 2);
      for (const d of [-1, 1]) { // tekerlek başına iki amortisör: gövde, sarı mil, sarmal yay, yan tüp
        const a = [s * 0.68, y + 0.16, zA + d * 0.13], b = [s * 0.60, yu, zA + d * 0.25], k = (t) => a.map((v, i) => v + (b[i] - v) * t);
        boru(a, k(0.45), 0.024, '#d8dbdf', M.KROM); boru(k(0.40), b, 0.047, '#2a2c2f', [0.35, 0.6]); boru(k(0.10), k(0.13), 0.078, ALTIN, [0.34, 0.85]); boru(k(0.80), k(0.835), 0.078, ALTIN, [0.34, 0.85]); ayr.ayar('#35383c', [0.35, 0.5]); sarmal(k(0.13), k(0.80), 0.067, 0.0115, 8);
        if (!mobil) { const t = [s * -0.085, 0, 0]; boru(V(k(0.55), t, 1), V(k(0.95), t, 1), 0.030, ALTIN, [0.34, 0.85]); }
      }
      boru([s * 0.46, 1.62, zA - 0.25], [s * 0.62, yu + 0.02, zA - 0.25], 0.026); boru([s * 0.46, 1.62, zA + 0.25], [s * 0.62, yu + 0.02, zA + 0.25], 0.026); boru([s * 0.62, yu + 0.02, zA - 0.27], [s * 0.62, yu + 0.02, zA + 0.27], 0.028);
      if (!mobil) { boru([s * 0.90, y + 0.16, zA - ic * 0.20], [s * 0.18, y + 0.16, zA - ic * 0.22], 0.020, '#8b8f94', [0.3, 0.9]); } // direksiyon çubuğu (dört teker döner)
    });
    // tampon: çift boru, dikmeler
    const u = zA > 0 ? 1 : -1, zt = u * 2.44; for (const [ty, r] of [[1.20, 0.045], [1.40, 0.038]]) boru([-0.66, ty, zt], [0.66, ty, zt], r); cift((s) => { boru([s * 0.66, 1.20, zt], [s * 0.78, 1.32, zt - u * 0.10], 0.040); boru([s * 0.66, 1.40, zt], [s * 0.78, 1.32, zt - u * 0.10], 0.036); boru([s * 0.40, 1.20, zt], [s * 0.40, 1.24, u * 2.12], 0.036); boru([s * 0.40, 1.40, zt], [s * 0.44, 1.55, u * 1.96], 0.030); boru([s * 0.40, 1.18, zt], [s * 0.40, 1.42, zt], 0.030); });
    if (u > 0) { ayr.ayar('#6b6f74', [0.38, 0.8]); ayrIzgara([[[-0.34, 1.40, zt + 0.02], [0.34, 1.40, zt + 0.02]], [[-0.34, 1.20, zt + 0.035], [0.34, 1.20, zt + 0.035]], [[-0.30, 1.02, zt - 0.28], [0.30, 1.02, zt - 0.28]]], () => [0, -0.4, 1], '#7d8186', [0.36, 0.85]); }
  }
  // motor, şanzıman, aktarma: ön kemerden görünür
  ayr.ayar('#3b3e42', [0.5, 0.6]); ayr.yKutu(0, 1.50, 1.18, 0.44, 0.40, 0.62, 0.05, 2); cift((s) => { const m = new THREE.Matrix4().makeRotationZ(-s * 0.75).setPosition(s * 0.20, 1.70, 1.18); ayr.ayar('#4b4f54', [0.4, 0.7]).yKutu(0, 0, 0, 0.17, 0.20, 0.58, 0.02, 2, m); ayr.ayar(ALTIN, [0.34, 0.85]).yKutu(0, 0.115, 0, 0.14, 0.06, 0.54, 0.025, 3, m); });
  ayr.ayar('#55595e', [0.4, 0.7]); ayr.boru([0, 1.42, 0.90], [0, 1.36, 0.10], 0.15, ts, 0.10); ayr.yKutu(0, 1.22, 0, 0.46, 0.26, 0.30, 0.05, 2);
  ayr.ayar('#101112', [0.8, 0.1]); ayr.yKutu(0, 1.70, 2.20, 1.10, 0.36, 0.06, 0.01, 1); // radyatör

  // ============================ 5) KABİN İÇİ, İSKELET BORULAR ============================
  ayr.ayar('#191b19', [0.9, 0]); ayr.kutu(-0.83, 0.83, 1.46, 1.50, -0.72, 0.88); ayr.kutu(-0.83, 0.83, 1.50, YB - 0.01, -0.72, -0.68); ayr.kutu(-0.83, 0.83, 1.50, YB - 0.01, 0.84, 0.88); cift((s) => ayr.kutu(s * 0.80, s * 0.84, 1.50, YB - 0.01, -0.72, 0.88));
  ayr.ayar('#23251f', [0.7, 0]); ayr.yKutu(0, 1.965, 0.655, 1.54, 0.17, 0.26, 0.05, 3);
  for (const s of [1, -1]) {
    const x = s * 0.36; ayr.ayar('#1e1f22', [0.8, 0]); ayr.yKutu(x, 1.665, -0.12, 0.46, 0.13, 0.48, 0.05, 3); ayr.yKutu(0, 0, 0, 0.44, 0.66, 0.12, 0.055, 3, new THREE.Matrix4().makeRotationX(-0.22).setPosition(x, 2.00, -0.40)); for (const k of [-1, 1]) ayr.yKutu(0, 0, 0, 0.07, 0.50, 0.20, 0.03, 2, new THREE.Matrix4().makeRotationX(-0.22).setPosition(x + k * 0.215, 1.97, -0.34));
    ayr.ayar('#a81d22', [0.75, 0]); for (const k of [-1, 1]) ayr.yKutu(0, 0, 0, 0.05, 0.50, 0.012, 0.004, 1, new THREE.Matrix4().makeRotationX(-0.22).setPosition(x + k * 0.085, 2.00, -0.328));
  }
  { const m = new THREE.Matrix4().makeRotationX(-0.42).setPosition(0.36, 2.01, 0.335); ayr.ayar('#17181a', [0.7, 0]).geo(new THREE.TorusGeometry(0.165, 0.016, mobil ? 6 : 10, mobil ? 20 : 40), m); ayr.ayar(KROM, M.ALU); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; ayr.geo(new THREE.BoxGeometry(0.15, 0.024, 0.006).translate(0.08, 0, 0).rotateZ(a), m); } ayr.ayar(ALTIN, [0.34, 0.85]).geo(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 16).rotateX(Math.PI / 2), m); boru([0.36, 2.00, 0.35], [0.36, 1.90, 0.62], 0.020); }
  for (const x of [0.24, 0.36, 0.48]) { disk(0.042, x, 1.985, 0.523, '#e8e4d6', [0.5, 0], K.YOK, true); ayr.ayar('#17181a', [0.5, 0.2]).geo(new THREE.TorusGeometry(0.043, 0.006, 5, 18).translate(x, 1.985, 0.521)); ayr.ayar('#a81d22', [0.5, 0]).geo(new THREE.BoxGeometry(0.034, 0.005, 0.003).translate(0.013, 0, 0).rotateZ(2.4 - x * 3).translate(x, 1.985, 0.519)); }
  boru([0.02, 1.50, 0.12], [0.05, 1.86, 0.05], 0.013, '#8b8f94', [0.3, 0.9]); ayr.ayar('#a81d22', [0.3, 0]).geo(new THREE.SphereGeometry(0.030, 12, 8).translate(0.05, 1.875, 0.047));
  cift((s) => {
    const A = [s * 0.735, 2.05, 0.66], B = [s * 0.640, 2.475, 0.27], Cc = [s * 0.640, 2.475, -0.50], D = [s * 0.730, 1.52, -0.56]; boru(A, B, 0.021); boru(B, Cc, 0.021); boru(Cc, D, 0.021); boru([s * 0.735, 1.52, 0.70], A, 0.021);
    // kasada: tavandan arka köşeye inen iskelet, dikme ve çapraz
    const T = [s * 0.60, 2.56, -0.80], G = [s * 0.735, 2.05, -2.08]; boru([s * 0.60, 1.82, -0.86], T, 0.034); boru(T, G, 0.034); ayr.ayar(BORU, [0.45, 0.45]).geo(new THREE.SphereGeometry(0.034, ts, 6).translate(...T)); boru([s * 0.735, 1.82, -2.08], [s * 0.735, 2.05, -2.08], 0.034); boru([s * 0.668, 2.305, -1.44], [s * 0.70, 1.82, -1.44], 0.026); boru([s * 0.60, 1.82, -0.86], [s * 0.668, 2.305, -1.44], 0.022);
    ayr.ayar(BORU, [0.5, 0.4]).yKutu(s * 0.735, 1.825, -2.08, 0.12, 0.014, 0.12, 0.004, 1);
  });
  boru([-0.60, 2.56, -0.80], [0.60, 2.56, -0.80], 0.034); boru([-0.668, 2.305, -1.44], [0.668, 2.305, -1.44], 0.028); boru([-0.60, 2.54, -0.82], [0.668, 2.305, -1.44], 0.020); boru([0.60, 2.54, -0.82], [-0.668, 2.305, -1.44], 0.020); boru([-0.64, 2.475, -0.50], [0.64, 2.475, -0.50], 0.021); boru([-0.64, 2.475, 0.27], [0.64, 2.475, 0.27], 0.021);
  // iskelette dört yuvarlak projektör
  for (const x of [-0.45, -0.15, 0.15, 0.45]) { ayr.ayar('#17181a', [0.5, 0.3]).geo(new THREE.CylinderGeometry(0.082, 0.055, 0.085, sg).rotateX(Math.PI / 2).translate(x, 2.685, -0.80)); boru([x, 2.58, -0.80], [x, 2.62, -0.80], 0.014); halkaT(0.080, 0.007, x, 2.685, -0.757, KROM, M.KROM); disk(0.077, x, 2.685, -0.755, '#f1ead2', M.LENS, K.FAR); }
  // kasada yedek yakıt deposu ve sandık
  if (!mobil) { ayr.ayar('#7a2320', [0.45, 0.1]); for (const x of [0.36, 0.14]) { ayr.yKutu(x, 1.975, -1.02, 0.17, 0.32, 0.26, 0.03, 3); ayr.yKutu(x, 2.145, -1.02, 0.03, 0.03, 0.16, 0.01, 2); } ayr.ayar('#5b4a33', [0.8, 0]).yKutu(-0.32, 1.93, -1.04, 0.46, 0.22, 0.34, 0.015, 2); ayr.ayar('#1c1d1f', [0.5, 0.4]); for (const x of [-0.46, -0.18]) ayr.yKutu(x, 1.93, -1.04, 0.03, 0.226, 0.346, 0.004, 1); }

  // ============================ 6) MALZEMELER, ÇİZİMLER ============================
  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.5, 1.0) }, ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  let doku = null, tuval = null; const olcek = mobil ? 0.5 : 1;
  if (typeof document !== 'undefined') { tuval = document.createElement('canvas'); tuval.width = tuval.height = BOY * olcek; desenCiz(tuval, olcek, renk); doku = new THREE.CanvasTexture(tuval); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = mobil ? 4 : 8; }
  const boyaM = new THREE.MeshStandardMaterial({ color: doku ? '#ffffff' : renk, map: doku, roughness: 0.46, metalness: 0.08 }); boyaM.onBeforeCompile = yerYansimasi; boyaM.customProgramCacheKey = () => 'agrida-canavar-boya-v1';
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bP, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(bN, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bU, 2)); bg.computeBoundingSphere();
  const boyaMesh = new THREE.Mesh(bg, boyaM); boyaMesh.name = 'canavar_boya'; boyaMesh.castShadow = boyaMesh.receiveShadow = true;
  const ayrMesh = new THREE.Mesh(ayr.geometri(), ayrM); ayrMesh.name = 'canavar_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] }, tekerM = tekerMalzemesi(uTek);
  const yerler = [[IZ, ON_AKS], [-IZ, ON_AKS], [IZ, ARKA_AKS], [-IZ, ARKA_AKS]], tekerIM = new THREE.InstancedMesh(tekerYigini(mobil).geometri({ sabit: true }), tekerM, 4), _m = new THREE.Matrix4();
  const tekerOfsetAyarla = (dy = []) => { yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R + (dy[i] || 0), z))); tekerIM.instanceMatrix.needsUpdate = true; };
  tekerOfsetAyarla(); tekerIM.name = 'canavar_teker'; tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere(); tekerIM.frustumCulled = false; tekerIM.castShadow = tekerIM.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh, tekerIM);
  // dönme vekilleri: oyun döngüsü rotation.x / rotation.y yazar, gölgelendirici okur
  const tekerler = [], onlar = [], vekilGeo = new THREE.BufferGeometry(), vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R; return m; };
  for (const [x, z] of yerler.slice(0, 2)) { const mil = new THREE.Group(); mil.position.set(x, R, z); grup.add(mil); const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v); }
  { const v = vekil(); v.position.set(0, R, ARKA_AKS); grup.add(v); tekerler.push(v); }
  tekerIM.onBeforeRender = () => { const u = uTek.value, d = onlar[0].rotation.y; u[0].x = u[1].x = d; u[2].x = u[3].x = -d * 0.45; u[0].y = tekerler[0].rotation.x; u[1].y = -tekerler[1].rotation.x; u[2].y = tekerler[2].rotation.x; u[3].y = -tekerler[2].rotation.x; };
  ortamBagla(boyaMesh, [[boyaM, 1.0], [ayrM, 1.0], [tekerM, 1.0]]);
  lamba.guncelle({});
  return {
    grup, tekerler, onlar, tekerNoktalari: yerler.map(([x, z]) => [x, z]), tekerYaricap: R, tekerOfsetAyarla, farNoktalari, stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? CANAVAR_SURUS), tekerYaricap: R, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (!css) return; renk = css; if (tuval) { desenCiz(tuval, olcek, renk); doku.needsUpdate = true; } else boyaM.color.copy(C(css)); },
    lambalar(durum) { lamba.guncelle(durum); }, farlar(gece) { lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }); },
  };
}
