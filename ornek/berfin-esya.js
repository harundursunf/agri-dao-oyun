// "Berfin: B Yüzü" yol hikâyesinin eşyaları (iletisim/berfin-plan.md): Berfin'in beklediği eski yol kenarı durağı ve pilli teyp + kaset. Dış dosya yok:
// biçim makine-orgu.js'in takımıyla (pahlı kutu, torna, boru) örülür, renk tek tuvalden gelir (boyası dökülmüş ahşap, taş, paslı sac, deri, bez).
//   esyaKur(ctx, { mobil }) → { grup, guncelle(dt, oyuncu, evre), birak(), … }   durak 1 çizim + valiz 1 çizim (Berfin arabaya binince gizlenir)
//   teypModeli({ mobil, kulp }) → { grup, makara(dt), kapak(a 0–1), yuz('a'|'b'), birak(), olcu }   gövde 1 çizim + kapak ve kaset 1 çizim
// TEYBİN EKSENİ: köken tabanının ortası, +y yukarı, +z ÖN YÜZ (hoparlör, kaset kapağı, tuşlar), +x önden bakana göre sağ. Birim metre, gerçek boy (olcu).
// Deneme: node araclar/berfin-esya-dene.mjs
import * as THREE from './lib/three.module.js';
import { Orgu, yuzey, yuvar } from './makine-orgu.js';
import { dokuEkle } from './stiller/ortak.js';
import { inceEngelEkle, GOVDE_R } from './ince-engel.js';
import { DURAK_ALANI } from './berfin-yer.js';

const PI = Math.PI, kis = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), yum = (x) => { const t = kis(x); return t * t * (3 - 2 * t); };
const rast = (tohum) => { let a = tohum >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ================= tuval =================
const TUVAL = 1024, renk = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, YAZI = (kal, punto) => `${kal} ${punto}px "Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif`;
function leke(g, x, y, r, rr, { n = 9, ox = 1, oy = 1, oyna = 0.45 } = {}) { // kenarı düzensiz leke (dökülen boya, liken, pas)
  g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, q = r * (1 - oyna + rr() * oyna * 1.6); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * ox, y + Math.sin(a) * q * oy); } g.closePath(); g.fill();
}
const benek = (g, [x, y, w, h], n, r, boy, acik, koyu) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? acik : koyu; const b = boy * (0.4 + r()); g.fillRect(x + r() * (w - b), y + r() * (h - b), b, b * (0.5 + r() * 0.8)); } };
function ahsapCiz(g, [x, y, w, h], r, k, boya = 0) { // yıpranmış ahşap, damar x boyunca; boya: eski boyadan kalan adaların yoğunluğu
  g.fillStyle = renk([152, 139, 120]); g.fillRect(x, y, w, h);
  const cizgi = (n, kal, a, acik, koyu, dalga) => { for (let i = 0; i < n; i++) { const x0 = x + r() * w * 0.75, x1 = Math.min(x + w, x0 + w * (0.12 + r() * 0.7)), yy = y + r() * h, s = (r() - 0.5) * dalga * k; g.strokeStyle = renk(r() > 0.45 ? koyu : acik, a * (0.4 + r())); g.lineWidth = kal * k * (0.5 + r()); g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy + s, x0 + (x1 - x0) * 0.7, yy - s, x1, yy + s * 0.4); g.stroke(); } };
  cizgi((h * 0.09) / k, 12, 0.1, [206, 196, 176], [92, 80, 66], 5); cizgi((h * 1.5) / k, 1.3, 0.24, [222, 210, 188], [66, 54, 42], 4);
  if (boya) { for (let i = 0; i < (w * h * boya) / (520 * k * k); i++) { g.fillStyle = renk(r() > 0.3 ? [98, 132, 122] : [124, 152, 138], 0.5 + r() * 0.4); leke(g, x + r() * w, y + r() * h, (3 + r() * 9) * k, r, { ox: 4.5, oy: 0.75, n: 11 }); } cizgi((h * 1.1) / k, 1.5, 0.5, [168, 154, 134], [104, 92, 78], 3); }
  for (let i = 0; i < (w * h) / (24000 * k * k); i++) { const bx = x + r() * w, by = y + h * (0.12 + r() * 0.76), b = (3 + r() * 5) * k; for (let j = 4; j > 0; j--) { g.strokeStyle = renk([58, 44, 32], 0.16 + 0.1 * (4 - j)); g.lineWidth = 1.2 * k; g.beginPath(); g.ellipse(bx, by, b * j * 0.62, b * j * 0.3, 0, 0, 7); g.stroke(); } }
  for (let i = 0; i < (w * h) / (9000 * k * k); i++) { const x0 = x + r() * w * 0.9, u = w * (0.03 + r() * 0.14), yy = y + 2 * k + r() * (h - 4 * k), e = (r() - 0.5) * 4 * k; for (const [d, c, a, q] of [[1.5, [226, 214, 192], 0.35, 1.2], [0, [34, 26, 20], 0.8, 1.7]]) { g.strokeStyle = renk(c, a); g.lineWidth = q * k; g.beginPath(); g.moveTo(x0, yy + d * k); g.quadraticCurveTo(x0 + u / 2, yy + e + d * k, Math.min(x + w, x0 + u), yy + e * 0.6 + d * k); g.stroke(); } }
}
function pasLeke(g, x, y, r, rr, o) { g.fillStyle = renk([196, 188, 170], 0.8); leke(g, x, y, r * 1.22, rr, o); g.fillStyle = renk([112, 62, 34], 0.95); leke(g, x, y, r, rr, o); g.fillStyle = renk([74, 44, 32], 0.75); leke(g, x + r * 0.12, y + r * 0.1, r * 0.55, rr, o); } // dökülen boya: kenarda astar, içte pas
const akinti = (g, x, y, w, h, a) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, renk([120, 62, 30], a)); q.addColorStop(1, renk([120, 62, 30], 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.35, y + h * 0.6, x, y + h); g.quadraticCurveTo(x + w * 0.35, y + h * 0.6, x + w / 2, y); g.closePath(); g.fill(); };

// El yazısı: her harf birkaç kalem çizgisi (taban 0, küçük harf boyu 1, uzun harf 1,9). Yazı tipi yok: her cihazda aynı el.
const EL = {
  S: [1.12, [1, 1.5, 0.72, 1.8, 0.26, 1.66, 0.2, 1.25, 0.6, 0.95, 0.95, 0.58, 0.76, 0.1, 0.32, -0.02, 0, 0.24]], a: [1.06, [0.8, 0.82, 0.5, 1, 0.12, 0.74, 0.12, 0.26, 0.4, 0, 0.74, 0.36, 0.82, 0.95, 0.8, 0.28, 0.94, 0, 1.12, 0.12]],
  r: [0.78, [0.05, 1, 0.13, 0.5, 0.12, 0], [0.13, 0.55, 0.36, 0.92, 0.66, 0.93]], y: [1, [0.04, 1, 0.14, 0.4, 0.44, 0.2, 0.74, 0.5, 0.86, 1], [0.86, 1, 0.8, 0.2, 0.6, -0.6, 0.26, -0.74, 0.08, -0.5]],
  o: [0.96, [0.48, 1, 0.13, 0.76, 0.1, 0.26, 0.4, 0, 0.76, 0.25, 0.78, 0.72, 0.5, 1.02, 0.36, 0.94]], l: [0.56, [0.16, 1.9, 0.11, 0.9, 0.15, 0.14, 0.34, 0, 0.5, 0.12]],
  u: [1.1, [0.07, 1, 0.08, 0.35, 0.32, 0, 0.64, 0.2, 0.8, 0.9], [0.82, 1, 0.8, 0.3, 0.93, 0, 1.1, 0.12]], '.': [0.5, [0.1, 0.02, 0.17, 0.05]], "'": [0.34, [0.18, 1.92, 0.08, 1.5]],
  B: [1.16, [0.16, 1.8, 0.11, 0.9, 0.14, 0], [0.02, 1.72, 0.6, 1.82, 0.86, 1.44, 0.58, 1.05, 0.2, 0.96], [0.2, 0.97, 0.76, 0.9, 0.96, 0.46, 0.6, 0.03, 0.06, 0]], e: [0.92, [0.12, 0.5, 0.68, 0.6, 0.7, 0.9, 0.4, 1, 0.11, 0.65, 0.15, 0.2, 0.46, 0, 0.84, 0.22]],
  f: [0.72, [0.78, 1.68, 0.54, 1.92, 0.32, 1.5, 0.28, 0.5, 0.24, -0.5], [0, 0.93, 0.68, 1.0]], i: [0.46, [0.12, 1, 0.12, 0.25, 0.28, 0, 0.42, 0.1], [0.13, 1.42, 0.19, 1.46]], n: [1.06, [0.04, 1, 0.1, 0], [0.1, 0.6, 0.36, 0.97, 0.68, 0.85, 0.72, 0.3, 0.84, 0, 1, 0.12]], ' ': [0.62],
};
const elBoyu = (yazi) => [...yazi].reduce((t, h) => t + (EL[h]?.[0] ?? 0.6) + 0.06, 0);
function elYaz(g, yazi, x, y, boy, r) { // x sol, y taban çizgisi, boy: küçük harfin yüksekliği (piksel)
  g.lineCap = g.lineJoin = 'round'; let u = 0;
  for (const h of yazi) { const [en, ...C] = EL[h] ?? EL[' '], dy = (r() - 0.5) * 0.14, b = 0.95 + r() * 0.1;
    for (const c of C) { const P = []; for (let i = 0; i < c.length; i += 2) P.push([x + (u + c[i] * b + c[i + 1] * 0.16) * boy, y - (c[i + 1] * b + dy) * boy]); g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[P.length - 1]); g.stroke(); }
    u += en + 0.06; }
}

// Bölge: [x, y, en, boy (1024'lük tuvalde piksel), kaç metre en, kaç metre boy]
const DURAK_B = {
  ahsap: [0, 0, 1024, 128, 2, 0.25], boyali: [0, 128, 1024, 128, 2, 0.25], oyma: [0, 256, 768, 64, 1.55, 0.125], kayis: [768, 256, 256, 64, 0.5, 0.125],
  tas: [0, 320, 512, 256, 1, 0.5], boru: [512, 320, 512, 64, 3, 0.2], demir: [512, 384, 256, 192, 0.5, 0.375], bez: [768, 384, 256, 192, 1, 1],
  levha: [0, 576, 512, 288, 1, 1], arka: [512, 576, 512, 288, 1, 1], valiz: [0, 864, 288, 160, 0.46, 0.31], duz: [416, 864, 64, 64, 0.2, 0.2],
};
const durakCiz = {
  ahsap: (g, b, r, k) => ahsapCiz(g, b, r, k), boyali: (g, b, r, k) => ahsapCiz(g, b, r, k, 0.8), 
  oyma(g, b, r, k) { // sırt tahtası: solda çakıyla kazınmış "C + B" (Cafer ile Berfin); oyuk koyu, alt kenarı ışık alır
    ahsapCiz(g, b, r, k, 0.45); const [x, y, w, h] = b, X = x + w * 0.24, Y = y + h * 0.5, B = h * 0.34, harf = [[[0.78, -0.86, 0.3, -1, -0.28, -0.72, -0.5, 0, -0.26, 0.74, 0.3, 1, 0.8, 0.8]], [[-0.42, 0.04, 0.44, -0.02], [0, -0.44, 0.03, 0.46]], [[-0.45, -1, -0.42, 1], [-0.52, -0.96, 0.28, -0.84, 0.5, -0.46, 0.22, -0.1, -0.38, 0], [-0.38, 0, 0.42, 0.14, 0.62, 0.54, 0.34, 0.92, -0.5, 0.98]]];
    g.fillStyle = renk([176, 152, 118], 0.55); leke(g, X + B * 1.8, Y, B * 1.3, r, { ox: 2.3, oy: 0.95, n: 16, oyna: 0.2 }); g.lineCap = g.lineJoin = 'round';
    for (const [q, c, a, l] of [[1.6, [238, 222, 190], 0.6, 3], [0, [46, 28, 16], 0.95, 3.6]]) { g.strokeStyle = renk(c, a); g.lineWidth = l * k; harf.forEach((H, i) => { for (const L of H) { g.beginPath(); for (let j = 0; j < L.length; j += 2) g[j ? 'lineTo' : 'moveTo'](X + (i * 1.8 + L[j] * 0.92) * B + q * 0.4 * k, Y + L[j + 1] * B * 0.92 + q * k); g.stroke(); } }); }
  },
  tas(g, b, r, k) { const [x, y, w, h] = b; g.fillStyle = renk([150, 142, 130]); g.fillRect(x, y, w, h); // boz taş: bulut leke, kum, liken
    for (let i = 0; i < 190; i++) { g.fillStyle = renk(r() > 0.5 ? [186, 178, 164] : [104, 97, 88], 0.05 + r() * 0.1); leke(g, x + r() * w, y + r() * h, (6 + r() * 34) * k, r); } benek(g, b, 1500, r, 3 * k, renk([224, 218, 206], 0.22), renk([44, 40, 36], 0.24));
    for (let i = 0; i < 26; i++) { const lx = x + r() * w, ly = y + r() * h, c = r() > 0.55 ? [184, 160, 88] : r() > 0.4 ? [206, 204, 190] : [118, 122, 88]; for (let j = 0; j < 6; j++) { g.fillStyle = renk(c, 0.16 + r() * 0.26); leke(g, lx + (r() - 0.5) * 24 * k, ly + (r() - 0.5) * 18 * k, (2 + r() * 7) * k, r); } } },
  kayis(g, [x, y, w, h], r, k) { g.fillStyle = renk([124, 80, 46]); g.fillRect(x, y, w, h); benek(g, [x, y, w, h], 420, r, 3 * k, renk([176, 126, 80], 0.2), renk([58, 34, 20], 0.26)); g.fillStyle = renk([214, 186, 140], 0.8); for (const q of [0.1, 0.9]) for (let i = 0; i < 32; i++) g.fillRect(x + ((i + 0.2) * w) / 32, y + h * q, (w / 32) * 0.55, 1.6 * k); },
  demir(g, b, r, k) { const [x, y, w, h] = b; g.fillStyle = renk([98, 70, 54]); g.fillRect(x, y, w, h); for (let i = 0; i < 120; i++) { g.fillStyle = renk(r() > 0.5 ? [142, 84, 46] : [62, 52, 48], 0.12 + r() * 0.24); leke(g, x + r() * w, y + r() * h, (3 + r() * 16) * k, r); } benek(g, b, 700, r, 2.4 * k, renk([188, 118, 66], 0.35), renk([30, 24, 22], 0.35)); },
  boru(g, b, r, k) { const [x, y, w, h] = b; g.fillStyle = renk([204, 198, 180]); g.fillRect(x, y, w, h); benek(g, b, 420, r, 3 * k, renk([240, 236, 224], 0.3), renk([120, 108, 92], 0.25)); // solda dip (pas), sağda tepe (solmuş krem)
    for (let i = 0; i < 74; i++) { const t = r() ** 1.7; pasLeke(g, x + t * w, y + r() * h, (1.4 + r() * 6 * (1.15 - t)) * k, r, { ox: 1.7 }); }
    const q = g.createLinearGradient(x, 0, x + w * 0.24, 0); q.addColorStop(0, renk([92, 54, 34], 0.95)); q.addColorStop(0.7, renk([110, 64, 38], 0.6)); q.addColorStop(1, renk([110, 64, 38], 0)); g.fillStyle = q; g.fillRect(x, y, w * 0.24, h); },
  levha(g, [x, y, w, h], r, k) { // solmuş mavi emaye, beyaz çerçeve, DURAK; kenardan ve cıvatadan başlayan dökülme
    const q = g.createLinearGradient(x, y, x + w * 0.3, y + h); q.addColorStop(0, '#6f93ad'); q.addColorStop(0.5, '#4d789b'); q.addColorStop(1, '#3d658a'); g.fillStyle = q; g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = renk(r() > 0.5 ? [150, 178, 196] : [40, 70, 98], 0.05 + r() * 0.08); leke(g, x + r() * w, y + r() * h, (10 + r() * 40) * k, r); }
    g.strokeStyle = renk([232, 230, 218], 0.92); g.lineWidth = 9 * k; const c = 24 * k; g.beginPath(); g.moveTo(x + c, y + c); g.lineTo(x + w - c, y + c); g.lineTo(x + w - c, y + h - c); g.lineTo(x + c, y + h - c); g.closePath(); g.stroke();
    let p = h * 0.56; g.font = YAZI(800, p); const en = g.measureText('DURAK').width; if (en > 0) { p *= Math.min(1.25, (w * 0.76) / en); g.font = YAZI(800, p); } g.fillStyle = renk([236, 233, 221], 0.96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DURAK', x + w / 2, y + h * 0.52);
    g.fillStyle = renk([90, 118, 138], 0.6); for (let i = 0; i < 46; i++) leke(g, x + w * (0.12 + r() * 0.76), y + h * (0.24 + r() * 0.56), (1 + r() * 4.5) * k, r, { ox: 1.5 }); // harfin boyası yer yer kalkmış
    for (let i = 0; i < 64; i++) { const u = r(), kenar = r() < 0.72, v = kenar ? (r() < 0.5 ? r() * 0.045 : 1 - r() * 0.045) : 0.1 + r() * 0.8, [px, py] = r() < 0.5 ? [v, u] : [u, v]; pasLeke(g, x + px * w, y + py * h, (kenar ? 3 + r() * 11 : 1.5 + r() * 6.5) * k, r, { n: 11 }); }
    pasLeke(g, x + w * 0.93, y + h * 0.87, 34 * k, r, { n: 15 }); pasLeke(g, x + w * 0.05, y + h * 0.1, 22 * k, r, { n: 13 });
    for (const v of [0.13, 0.87]) { akinti(g, x + w * 0.5, y + h * v, 15 * k, h * 0.12, 0.75); pasLeke(g, x + w * 0.5, y + h * v, 9 * k, r); } for (let i = 0; i < 16; i++) akinti(g, x + r() * w, y + r() * h * 0.6, (4 + r() * 9) * k, h * (0.12 + r() * 0.3), 0.3); },
  arka(g, b, r, k) { const [x, y, w, h] = b; g.fillStyle = renk([142, 138, 128]); g.fillRect(x, y, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = renk(r() > 0.45 ? [128, 78, 46] : [176, 172, 160], 0.07 + r() * 0.16); leke(g, x + r() * w, y + r() * h, (8 + r() * 34) * k, r); } for (let i = 0; i < 34; i++) akinti(g, x + r() * w, y + r() * h * 0.7, (5 + r() * 14) * k, h * (0.15 + r() * 0.4), 0.42); for (let i = 0; i < 26; i++) pasLeke(g, x + (r() < 0.5 ? r() * 0.05 : 1 - r() * 0.05) * w, y + r() * h, (3 + r() * 10) * k, r); },
  bez(g, [x, y, w, h], r, k) { // ham pamuk dokuma, ortada nakışlı kuşak
    g.fillStyle = renk([208, 193, 160]); g.fillRect(x, y, w, h); for (let i = 0; i < w / (3 * k); i++) { g.fillStyle = renk(i % 2 ? [236, 224, 196] : [150, 134, 104], 0.2); g.fillRect(x + i * 3 * k, y, 1.4 * k, h); } for (let i = 0; i < h / (3 * k); i++) { g.fillStyle = renk(i % 2 ? [240, 230, 204] : [140, 124, 96], 0.18); g.fillRect(x, y + i * 3 * k, w, 1.4 * k); }
    const y0 = y + h * 0.36, H = h * 0.3, n = 8, s = w / n; for (const [t, u, c] of [[0, 0.1, [44, 58, 92]], [0.14, 0.72, [148, 44, 38]], [0.9, 0.1, [44, 58, 92]]]) { g.fillStyle = renk(c, 0.95); g.fillRect(x, y0 + H * t, w, H * u); }
    for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * s, cy = y0 + H * 0.5; for (const [q, c] of [[0.46, [222, 190, 106]], [0.3, [44, 58, 92]], [0.14, [236, 226, 200]]]) { g.fillStyle = renk(c); g.beginPath(); g.moveTo(cx - s * q, cy); g.lineTo(cx, cy - H * q * 0.68); g.lineTo(cx + s * q, cy); g.lineTo(cx, cy + H * q * 0.68); g.closePath(); g.fill(); } } },
  valiz(g, b, r, k) { const [x, y, w, h] = b, R = h * 0.2; g.fillStyle = renk([74, 104, 96]); g.fillRect(x, y, w, h); benek(g, b, 1100, r, 2.4 * k, renk([128, 156, 144], 0.2), renk([28, 46, 42], 0.25)); // yeşil suni deri, deri köşe, yol tozu
    for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const s = Math.sign(x + w / 2 - cx), t = Math.sign(y + h / 2 - cy); g.fillStyle = renk([134, 88, 52]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + s * R * 1.25, cy); g.quadraticCurveTo(cx + s * R, cy + t * R, cx, cy + t * R * 1.25); g.closePath(); g.fill(); g.strokeStyle = renk([222, 200, 156], 0.8); g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(cx + s * R * 1.12, cy); g.quadraticCurveTo(cx + s * R * 0.9, cy + t * R * 0.9, cx, cy + t * R * 1.12); g.stroke(); }
    const q = g.createLinearGradient(0, y + h * 0.6, 0, y + h); q.addColorStop(0, renk([132, 112, 84], 0)); q.addColorStop(1, renk([132, 112, 84], 0.5)); g.fillStyle = q; g.fillRect(x, y + h * 0.6, w, h * 0.4); },
  duz(g, b, r, k) { g.fillStyle = '#ffffff'; g.fillRect(...b); benek(g, b, 60, r, 5 * k, renk([255, 255, 255], 0.4), renk([190, 184, 172], 0.25)); },
};
function tuvalDoku(B, ciz, T, tohum, zemin) {
  const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'), k = T / TUVAL; g.fillStyle = zemin; g.fillRect(0, 0, T, T); let i = 0;
  for (const ad in B) { const b = B[ad].slice(0, 4).map((v) => v * k); g.save(); g.beginPath(); g.rect(...b); g.clip(); ciz[ad](g, b, rast(tohum + 97 * i++), k); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ================= örgü =================
// Orgu + tuval yeri: doku(bölge, …, fn) içindeki parçalar bölgeden boyanır, renk (yuzey) dokuyla çarpılır. Pah (kenar) aşınmış görünsün diye açılır; taban verilirse yere yakın köşe koyulaşır.
class Dokulu extends Orgu {
  constructor(B, tohum = 1) { super(); this.B = B; this.r = rast(tohum); this._b = null; this.taban = null; this.kenarTon = 1.3; }
  uvYer(ad, u, v) { const [x, y, w, h] = this.B[ad], p = 2.5; return [(x + p + kis(u) * (w - 2 * p)) / TUVAL, 1 - (y + p + kis(v) * (h - 2 * p)) / TUVAL]; }
  // eks: damarın gittiği yerel eksen; boy, gen: parçanın o ve öteki yöndeki en büyük ölçüsü. duzlem: [u ekseni, sol, sağ, v ekseni, üst, alt]; sar: [kayma] X çevresinde
  doku(ad, { eks = 0, boy = 0.1, gen = 0.05, duzlem = null, sar = null } = {}, fn) { const e = this._b, [, , , , W, H] = this.B[ad], k = Math.min(1, (W * 0.98) / boy, (H * 0.98) / gen); this._b = { ad, eks, k, W, H, duzlem, sar, du: (boy * k) / 2 + this.r() * (W - boy * k), dv: (gen * k) / 2 + this.r() * (H - gen * k) }; fn(this); this._b = e; return this; }
  _uv(...P) {
    const b = this._b, D = b.duzlem; if (D) return P.map((p) => this.uvYer(b.ad, (p[D[0]] - D[1]) / (D[2] - D[1]), (p[D[3]] - D[4]) / (D[5] - D[4])));
    if (b.sar) { const A = P.map((p) => Math.atan2(p[2], p[1]) / (PI * 2) + 0.5), m = Math.max(...A); return P.map((p, i) => this.uvYer(b.ad, p[0] / b.W + b.sar[0], (A[i] < m - 0.5 ? A[i] + 1 : A[i]) / 1.25)); }
    const [a, c, d] = P, n = [0, 1, 2].map((i) => { const j = (i + 1) % 3, q = (i + 2) % 3; return Math.abs((c[j] - a[j]) * (d[q] - a[q]) - (c[q] - a[q]) * (d[j] - a[j])); }), ne = n.indexOf(Math.max(...n)), K = [0, 1, 2].filter((q) => q !== ne), iu = K.includes(b.eks) ? b.eks : K[0], iv = K.find((q) => q !== iu);
    return P.map((p) => this.uvYer(b.ad, (p[iu] * b.k + b.du) / b.W, (p[iv] * b.k + b.dv) / b.H));
  }
  uc(a, b, c, na, nb, nc, y, kenar = 0) {
    const n0 = this.k.length, el = this._b && !this._e; if (el) this._e = this._uv(a, b, c); super.uc(a, b, c, na, nb, nc, y, kenar); if (el) this._e = null;
    for (let i = n0; i < this.k.length; i++) { let f = kenar ? this.kenarTon : 1; if (this.taban !== null) f *= 0.5 + 0.5 * yum((this.p[i * 3 + 1] - this.taban) / 0.17 + 0.1); if (f !== 1) { f = Math.sqrt(f); for (let k = 0; k < 3; k++) this.c[i * 4 + k] *= f; } }
  }
  dortUV(ad, P, U, N, y) { for (const T of [[0, 1, 2], [0, 2, 3]]) { this._e = T.map((i) => this.uvYer(ad, ...U[i])); this.uc(...T.map((i) => P[i]), ...T.map((i) => N[i]), y); this._e = null; } }
  bitir(alfa = false) { // sıkışık geometri: konum f32, normal i8, renk u8 (dördüncü: saydamlık), uv u16
    const n = this.k.length, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), U = new Uint16Array(n * 2), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); C[i * 4 + k] = Math.round(kis(this.c[i * 4 + k] ** 2) * 255); } C[i * 4 + 3] = alfa ? Math.round(this.u[i * 3] * 255) : 255; for (let k = 0; k < 2; k++) U[i * 2 + k] = Math.round(kis(this.e[i * 2 + k]) * 65535); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  // Eskimiş tahta: x boyunca, h (y) × d (z); burulmuş, ucu düzensiz, kenarı kırık. egri: ortada sehim (m); oyma: +z yüzü 'oyma' bölgesinden
  tahta(y, boy, h, d, { n = 6, pah = 0.008, egri = 0, burgu = 0, uc = 0.012, oyma = false, bolge = 'ahsap' } = {}) {
    if (Orgu.sade) { n = 3; pah = 0; }
    const H = h / 2, D = d / 2, r = this.r, K = pah ? [[H, D - pah], [H, pah - D], [H - pah, -D], [pah - H, -D], [-H, pah - D], [-H, D - pah], [pah - H, D], [H - pah, D]] : [[H, D], [H, -D], [-H, -D], [-H, D]], m = K.length, ucKay = [0, 1].map(() => K.map(() => (r() - 0.5) * 2 * uc));
    const S = Array.from({ length: n + 1 }, (_, j) => { const t = j / n - 0.5, a = burgu * t, ca = Math.cos(a), sa = Math.sin(a), dy = egri * (1 - 4 * t * t); return K.map(([a0, b0], i) => { const q = pah && j % n ? (r() - 0.5) * pah * 0.7 : 0, yy = a0 - Math.sign(a0) * Math.abs(q), zz = b0 + q; return [t * boy + (j === 0 ? ucKay[0][i] : j === n ? ucKay[1][i] : 0), yy * ca - zz * sa + dy, yy * sa + zz * ca]; }); });
    return this.doku(bolge, { boy: boy + uc * 2, gen: Math.max(h, d) + 0.02 }, () => {
      for (let i = 0; i < m; i++) { const a = K[i], b = K[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let N = [0, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (N[1] * (a[0] + b[0]) + N[2] * (a[1] + b[1]) < 0) N = N.map((v) => -v);
        const seri = () => { for (let j = 0; j < n; j++) this.dort(S[j][i], S[j + 1][i], S[j + 1][(i + 1) % m], S[j][(i + 1) % m], N, N, N, N, y, pah > 0 && i % 2 ? 1 : 0); }; if (oyma && N[2] > 0.9) this.doku('oyma', { duzlem: [0, -boy / 2, boy / 2, 1, H, -H] }, seri); else seri(); }
      for (const [j, s] of [[0, -1], [n, 1]]) for (let i = 1; i < m - 1; i++) this.uc(S[j][0], S[j][i], S[j][i + 1], [s, 0, 0], [s, 0, 0], [s, 0, 0], y);
    });
  }
  // Kırık yüzlü taş: yirmi yüzlü küre rastgele düzlemlerle kesilir; köşesi keskin, yüzü düz. ol: [x, y, z] yarı ölçü
  tas(y, ol, detay) {
    const r = this.r, g = new THREE.IcosahedronGeometry(1, detay), P = g.attributes.position, V = [], F = [], no = new Map(), f0 = r() * 9, D = Array.from({ length: 9 }, () => { const t = r() * PI * 2, u = r() * 1.7 - 0.7, s = Math.sqrt(Math.max(0, 1 - u * u)); return [Math.cos(t) * s, u, Math.sin(t) * s, 0.6 + r() * 0.28]; });
    for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], a = p.map((v) => (v + 2).toFixed(3)).join(); let j = no.get(a);
      if (j === undefined) { for (const [a1, b1, c1, d1] of D) { const q = p[0] * a1 + p[1] * b1 + p[2] * c1 - d1; if (q > 0) { p[0] -= a1 * q; p[1] -= b1 * q; p[2] -= c1 * q; } } const w = 1 + 0.045 * (Math.sin(p[0] * 5.1 + f0) + Math.sin(p[1] * 6.3 + f0 * 2) + Math.sin(p[2] * 5.7 + f0 * 3)); j = V.length; V.push(p.map((v, q) => v * w * ol[q])); no.set(a, j); }
      F.push(j); }
    g.dispose(); const n = F.length / 3, FN = [], kom = V.map(() => []);
    for (let i = 0; i < n; i++) { const [a, b, c] = [0, 1, 2].map((k) => V[F[i * 3 + k]]), u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q) || 1; FN.push([q[0] / l, q[1] / l, q[2] / l, l]); for (let k = 0; k < 3; k++) kom[F[i * 3 + k]].push(i); }
    return this.doku('tas', { boy: Math.max(ol[0], ol[2]) * 2.3, gen: Math.max(...ol) * 2.3 }, () => { for (let i = 0; i < n; i++) { const m = FN[i], N = [0, 1, 2].map((k) => { const t = [0, 0, 0]; for (const j of kom[F[i * 3 + k]]) { const q = FN[j]; if (q[0] * m[0] + q[1] * m[1] + q[2] * m[2] > 0.8) for (let e = 0; e < 3; e++) t[e] += q[e] * q[3]; } return t; }); this.uc(V[F[i * 3]], V[F[i * 3 + 1]], V[F[i * 3 + 2]], ...N, y); } });
  }
}
const BEYAZ = { ...yuzey('#ffffff', 1), kir: 0 }, tonla = (t, c = '#ffffff') => { const y = yuzey(c, 1), k = Math.sqrt(t); return { ...y, r: y.r * k, g: y.g * k, b: y.b * k, kir: 0 }; }; // pu burada saydamlıktır (1: dolu)
const cizerken = (mobil, fn) => { const e = Orgu.sade; Orgu.sade = !!mobil; try { return fn(); } finally { Orgu.sade = e; } };

// ================= teyp =================
const T = { en: 0.28, boy: 0.15, der: 0.074, ayak: 0.004, on: 0.037, kapak: { x: 0.066, y: 0.017, en: 0.12, boy: 0.08, kal: 0.009 }, makara: [[-0.0212, 0.0415], [0.0212, 0.0415]] }; // kapak.y: menteşe (alt kenar); makara: kapağın yerelinde
const TEYP_B = { on: [0, 0, 1024, 549, 0.28, 0.15], kasetA: [0, 552, 400, 254, 1, 1], kasetB: [404, 552, 400, 254, 1, 1], arka: [0, 810, 392, 210, 0.28, 0.15], tus: [396, 810, 384, 56, 1, 1], bant: [396, 870, 256, 60, 0.2, 0.05], kabuk: [808, 552, 212, 212, 0.2, 0.2], krom: [808, 768, 212, 100, 0.2, 0.1], duz: [660, 870, 120, 60, 0.2, 0.1] };
const teypCiz = {
  on(g, [x, y, w, h], r, k) { // gümüş boyalı kasa: solda hoparlör deliği, sağda kaset yuvası, üstte frekans camı
    const m = w / T.en, X = (v) => x + w / 2 + v * m, Y = (v) => y + h - v * m, dolu = (a, b, R) => { g.beginPath(); g.arc(X(a), Y(b), R * m, 0, 7); g.fill(); }, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#c3c4bf'); q.addColorStop(0.55, '#aeafaa'); q.addColorStop(1, '#969791'); g.fillStyle = q; g.fillRect(x, y, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(40,40,38,0.05)'; g.fillRect(x, y + r() * h, w, 1.2 * k); }
    g.fillStyle = '#2a2b2c'; dolu(-0.074, 0.07, 0.054); g.fillStyle = '#7e8080'; dolu(-0.074, 0.07, 0.05);
    for (let hal = 0; hal <= 13; hal++) { const R = hal * 0.00365, n = hal ? hal * 6 : 1; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, px = -0.074 + Math.cos(a) * R, py = 0.07 + Math.sin(a) * R; g.fillStyle = 'rgba(214,216,214,0.5)'; dolu(px + 0.0002, py - 0.0003, 0.00142); g.fillStyle = '#0e0f10'; dolu(px, py, 0.0013); } } // delikli sac
    g.fillStyle = 'rgba(96,66,40,0.28)'; leke(g, X(-0.052), Y(0.044), 0.012 * m, r, { n: 14 });
    const K = T.kapak; g.fillStyle = '#111213'; g.fillRect(X(K.x - K.en / 2 + 0.003), Y(K.y + K.boy - 0.003), (K.en - 0.006) * m, (K.boy - 0.006) * m); g.fillStyle = '#b8bab8'; for (const s of [-1, 1]) dolu(K.x + s * 0.0212, K.y + 0.0415, 0.0032); // kapak açılınca görünen yuva
    g.fillStyle = '#191a1b'; g.fillRect(X(0.004), Y(0.1445), 0.124 * m, 0.0235 * m); const c = g.createLinearGradient(0, Y(0.143), 0, Y(0.1225)); c.addColorStop(0, '#e9dfb9'); c.addColorStop(1, '#cdbd8a'); g.fillStyle = c; g.fillRect(X(0.0065), Y(0.1425), 0.119 * m, 0.0195 * m); // sararmış frekans camı
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = YAZI(700, 0.0062 * m); for (const [v, renk2, ad, L] of [[0.1382, '#3a3124', 'FM', ['88', '92', '96', '100', '104', '108']], [0.1265, '#7a2a1c', 'AM', ['54', '60', '70', '90', '120', '160']]]) { g.fillStyle = renk2; g.fillText(ad, X(0.0118), Y(v)); L.forEach((s, i) => g.fillText(s, X(0.0235 + i * 0.0188), Y(v))); }
    g.fillStyle = '#5b4c34'; for (let i = 0; i <= 48; i++) g.fillRect(X(0.018 + i * 0.00215), Y(0.1339), 0.8 * k, (i % 4 ? 0.0016 : 0.0032) * m); g.fillStyle = '#d4371f'; g.fillRect(X(0.0725), Y(0.1425), 0.0011 * m, 0.0195 * m); // ibre
    g.fillStyle = '#2b2c2d'; g.fillRect(X(-0.122), Y(0.1418), 0.058 * m, 0.0042 * m); g.fillStyle = '#d9d9d3'; g.fillRect(X(-0.098), Y(0.1436), 0.0075 * m, 0.0078 * m); g.fillStyle = '#4a4b49'; g.font = YAZI(700, 0.0052 * m); g.fillText('SES', X(-0.0545), Y(0.1397)); g.fillText('PİL', X(-0.0265), Y(0.1397)); g.fillStyle = '#6d1a12'; dolu(-0.0165, 0.1397, 0.0021);
    for (const [a, b, R] of [[0.1345, 0.145, 0.013], [-0.1345, 0.0085, 0.011], [0.135, 0.008, 0.008], [-0.135, 0.1455, 0.007]]) for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? 'rgba(48,46,43,0.85)' : 'rgba(224,222,212,0.8)'; leke(g, X(a - Math.sign(a) * r() * R * 0.9), Y(b + (b > 0.07 ? -1 : 1) * r() * R * 0.8), (0.0008 + r() * 0.0032) * m * (R / 0.009), r, { n: 8 }); } // köşede aşınma
    for (let i = 0; i < 34; i++) { const a = X(-0.135 + r() * 0.27), b = Y(r() * 0.148), u = (4 + r() * 30) * k, t = r() * 7; g.strokeStyle = r() > 0.4 ? 'rgba(240,240,234,0.4)' : 'rgba(50,48,44,0.35)'; g.lineWidth = (0.6 + r()) * k; g.beginPath(); g.moveTo(a, b); g.lineTo(a + Math.cos(t) * u, b + Math.sin(t) * u); g.stroke(); }
    const t = g.createLinearGradient(0, Y(0.03), 0, Y(0)); t.addColorStop(0, 'rgba(120,98,66,0)'); t.addColorStop(1, 'rgba(120,98,66,0.4)'); g.fillStyle = t; g.fillRect(x, Y(0.03), w, 0.03 * m);
  },
  kaset(g, [x, y, w, h], r, k, yuz) { // koyu kaset, krem etiket, el yazısı; pencerede bant ve iki göbek (dönen dişler geometride)
    const m = w / 0.1, X = (v) => x + w / 2 + v * m, Y = (v) => y + h - v * m, dolu = (a, b, R) => { g.beginPath(); g.arc(X(a), Y(b), R * m, 0, 7); g.fill(); }, serit = yuz === 'A' ? '#b2452f' : '#3f6a86';
    g.fillStyle = '#2c2a29'; g.fillRect(x, y, w, h); benek(g, [x, y, w, h], 300, r, 2 * k, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.14)');
    g.fillStyle = '#e9dfc6'; g.fillRect(X(-0.0445), Y(0.0595), 0.089 * m, 0.0445 * m); g.fillStyle = serit; g.fillRect(X(-0.0445), Y(0.0195), 0.089 * m, 0.0045 * m); g.fillStyle = 'rgba(140,104,52,0.16)'; leke(g, X(0.036), Y(0.054), 0.0085 * m, r, { n: 16 }); leke(g, X(-0.037), Y(0.024), 0.007 * m, r, { n: 14 });
    g.fillStyle = 'rgba(90,110,140,0.4)'; for (const v of [0.0476, 0.0395]) g.fillRect(X(-0.0335), Y(v), 0.075 * m, 1.1 * k);
    g.strokeStyle = '#22355e'; g.lineWidth = 3 * k; const yaz = (s, a, v) => elYaz(g, s, X(a), Y(v), Math.min(0.0041 * m, (0.054 * m) / elBoyu(s)), r); yaz('Saray yolu.', -0.0315, 0.0483); yaz("Berfin'le.", -0.0095, 0.0402); // babanın yazısı; kapağın camından okunacak yükseklikte
    g.fillStyle = serit; g.font = YAZI(800, 0.0105 * m); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yuz, X(-0.0385), Y(0.0495));
    g.fillStyle = '#1b1a1a'; g.fillRect(X(-0.031), Y(0.0385), 0.062 * m, 0.0155 * m); const q = g.createLinearGradient(X(-0.012), 0, X(0.012), 0); q.addColorStop(0, '#5b3a26'); q.addColorStop(0.55, '#3a251a'); q.addColorStop(1, '#4c4a48'); g.fillStyle = q; g.fillRect(X(-0.0115), Y(0.0365), 0.023 * m, 0.0115 * m);
    for (const s of [-1, 1]) { g.fillStyle = '#e2ddd0'; dolu(s * 0.0212, 0.0308, 0.0068); g.fillStyle = '#0b0b0b'; dolu(s * 0.0212, 0.0308, 0.0054); }
    g.fillStyle = '#3a3836'; g.beginPath(); g.moveTo(X(-0.032), Y(0)); g.lineTo(X(-0.029), Y(0.012)); g.lineTo(X(0.029), Y(0.012)); g.lineTo(X(0.032), Y(0)); g.closePath(); g.fill(); g.fillStyle = '#8b8a86'; for (const [a, v] of [[-0.0465, 0.061], [0.0465, 0.061], [-0.0465, 0.0035], [0.0465, 0.0035], [0, 0.0062]]) dolu(a, v, 0.0015);
  },
  kasetA(g, b, r, k) { teypCiz.kaset(g, b, r, k, 'A'); }, kasetB(g, b, r, k) { teypCiz.kaset(g, b, r, k, 'B'); },
  arka(g, b, r, k) { const [x, y, w, h] = b, m = w / T.en; g.fillStyle = '#4a4a48'; g.fillRect(x, y, w, h); benek(g, b, 500, r, 2 * k, 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.16)'); g.fillStyle = '#262625'; for (let i = 0; i < 9; i++) g.fillRect(x + (0.2 + i * 0.0072) * m, y + h - 0.12 * m, 0.003 * m, 0.045 * m); g.fillStyle = '#8f8e8a'; for (const [a, v] of [[0.01, 0.01], [0.27, 0.01], [0.01, 0.14], [0.27, 0.14]]) { g.beginPath(); g.arc(x + a * m, y + h - v * m, 0.003 * m, 0, 7); g.fill(); } },
  tus(g, [x, y, w, h], r, k) { // altı tuş: kayıt, çal, geri, ileri, dur, ara
    const s = w / 6, P = (L) => { g.beginPath(); L.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.closePath(); g.fill(); };
    for (let i = 0; i < 6; i++) { g.fillStyle = i ? '#d8d6cc' : '#a53a2c'; g.fillRect(x + i * s, y, s, h); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(255,255,255,0.35)'); q.addColorStop(1, 'rgba(60,50,36,0.35)'); g.fillStyle = q; g.fillRect(x + i * s, y, s, h); const cx = x + (i + 0.5) * s, cy = y + h * 0.52, a = h * 0.21; g.fillStyle = i ? (i === 1 ? 'rgba(42,42,42,0.55)' : '#2a2a2a') : '#f3ddd4'; // çal tuşunun işareti parmaktan silinmiş
      if (i === 0) { g.beginPath(); g.arc(cx, cy, a * 0.8, 0, 7); g.fill(); } else if (i === 1) P([[cx - a * 0.7, cy - a], [cx + a, cy], [cx - a * 0.7, cy + a]]); else if (i < 4) { const u = i === 2 ? -1 : 1; for (const d of [-0.55, 0.55]) P([[cx + (d - 0.5 * u) * a, cy - a * 0.8], [cx + (d + 0.5 * u) * a, cy], [cx + (d - 0.5 * u) * a, cy + a * 0.8]]); } else if (i === 4) g.fillRect(cx - a * 0.8, cy - a * 0.8, a * 1.6, a * 1.6); else for (const d of [-0.75, 0.2]) g.fillRect(cx + d * a, cy - a * 0.85, a * 0.5, a * 1.7); }
  },
  bant(g, b, r, k) { const [x, y, w, h] = b; g.fillStyle = '#b08a52'; g.fillRect(x, y, w, h); for (let i = 0; i < 46; i++) { g.fillStyle = r() > 0.5 ? 'rgba(232,204,150,0.22)' : 'rgba(84,58,26,0.2)'; g.fillRect(x + r() * w, y, (1 + r() * 4) * k, h); } g.fillStyle = 'rgba(70,56,40,0.24)'; for (let i = 0; i < 12; i++) leke(g, x + r() * w, y + (r() > 0.5 ? 0.06 : 0.94) * h, (3 + r() * 6) * k, r); },
  kabuk(g, b, r, k) { g.fillStyle = '#ffffff'; g.fillRect(...b); benek(g, b, 900, r, 2.2 * k, 'rgba(255,255,255,0.4)', 'rgba(120,118,112,0.2)'); },
  krom(g, [x, y, w, h], r, k) { const q = g.createLinearGradient(0, y, 0, y + h); for (const [t, c] of [[0, '#f4f5f4'], [0.3, '#b9bcbd'], [0.5, '#7d8183'], [0.62, '#d9dbdb'], [1, '#9a9d9e']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(x, y, w, h); benek(g, [x, y, w, h], 90, r, 2.5 * k, 'rgba(255,255,255,0.2)', 'rgba(92,62,40,0.4)'); },
  duz(g, b) { g.fillStyle = '#ffffff'; g.fillRect(...b); },
};
function teypGovde(mobil, kulp) {
  const { en: W, boy: H, der: D, ayak: A, on: Z, kapak: K } = T, o = new Dokulu(TEYP_B, 3), SY = tonla(0.9, '#3a3b3c'), KR = tonla(0.95), kb = { boy: 0.15, gen: 0.1 }, C = yuvar([[-W / 2, A], [W / 2, A], [W / 2, H], [-W / 2, H]], 0.011, mobil ? 1 : 3); o.kenarTon = 1.45;
  // kasa: profil X'te kalın, −90° dönünce +X yüzü öne (+z) gelir. Ön yüz 'on', arka 'arka', yanlar koyu plastik
  o._b = { kasa: 1 }; const uv = o._uv; o._uv = (...P) => { const on = P.every((q) => q[0] > D / 2 - 1e-6), ar = P.every((q) => q[0] < 1e-6 - D / 2); return P.map(([x, y, z]) => (on ? o.uvYer('on', 0.5 - z / W, 1 - y / H) : ar ? o.uvYer('arka', 0.5 + z / W, 1 - y / H) : o.uvYer('kabuk', 0.5 + (z + y) / 0.6, 0.5 + x / 0.2))); };
  o.yer([0, 0, 0, 0, -PI / 2, 0], () => o.profil(BEYAZ, C, D, null, { pah: mobil ? 0 : 0.0045 })); o._uv = uv; o._b = null; for (let i = 0; i < o.k.length; i++) if (Math.abs(o.n[i * 3 + 2]) < 0.8) for (let k = 0; k < 3; k++) o.c[i * 4 + k] *= 0.36;
  o.doku('krom', kb, () => o.torna(KR, [[-0.001, 0.0545], [0.0028, 0.0535], [0.0036, 0.0515], [0.0004, 0.0495]], mobil ? 28 : 24, [-0.074, 0.07, Z, 0, -PI / 2, 0], { yum: 0.4 })); // hoparlör çemberi
  o.doku('kabuk', kb, () => { for (const [x, y, w, h] of [[0.066, 0.1452, 0.127, 0.0026], [0.066, 0.1206, 0.127, 0.0026], [0.0033, 0.1329, 0.0026, 0.022], [0.1287, 0.1329, 0.0026, 0.022]]) o.kutu(SY, w, h, 0.003, [x, y, Z + 0.001], { pah: 0 }); for (const y of [0.112, 0.078]) o.torna(SY, [[0, 0.0135], [0.009, 0.0128], [0.0105, 0.0115], [0.0105, 0]], 14, [W / 2 - 0.0005, y, -0.004], { yum: 0.4 }); }); // frekans camının çerçevesi, yan düğmeler
  for (let i = 0; i < 6; i++) { const x = K.x + (i - 2.5) * 0.0202, z = Z + (i === 1 ? 0.0055 : 0.009), a = 0.0093, y0 = 0.1012, y1 = 0.1148, S = tonla(0.9, i ? '#cfcdc3' : '#a53a2c'), n = [0, 0.2, 0.98]; // tuşlar (çal tuşu basılı): önü hafif yatık
    o.dortUV('tus', [[x - a, y0, z], [x + a, y0, z], [x + a, y1, z - 0.0026], [x - a, y1, z - 0.0026]], [[i / 6 + 0.006, 1], [(i + 1) / 6 - 0.006, 1], [(i + 1) / 6 - 0.006, 0], [i / 6 + 0.006, 0]], [n, n, n, n], BEYAZ);
    o.doku('kabuk', kb, () => { const zi = Z - 0.001; o.dort([x - a, y1, z - 0.0026], [x + a, y1, z - 0.0026], [x + a, y1, zi], [x - a, y1, zi], ...Array(4).fill([0, 1, 0]), S); o.dort([x - a, y0, z], [x + a, y0, z], [x + a, y0, zi], [x - a, y0, zi], ...Array(4).fill([0, -1, 0]), S); for (const s of [-1, 1]) o.dort([x + s * a, y0, z], [x + s * a, y1, z - 0.0026], [x + s * a, y1, zi], [x + s * a, y0, zi], ...Array(4).fill([s, 0, 0]), S); }); }
  const ay = H - 0.012, kx = W / 2 - 0.004, uz = 0.052, yon = kulp === 'dik' ? 0 : -1.32, uca = (x, t) => [x, ay + Math.cos(yon) * t, -0.008 + Math.sin(yon) * t]; // kulp: iki mafsal, köşeli U, plastik tutamak
  o.doku('kabuk', { boy: 0.12, gen: 0.05 }, () => { for (const s of [-1, 1]) o.torna(SY, [[-0.004, 0.0085], [0.004, 0.0085], [0.0052, 0]], 10, [s * (W / 2 + 0.003), ay, -0.008, 0, s < 0 ? PI : 0, 0]); o.cubuk(SY, uca(-0.05, uz), uca(0.05, uz), 0.0052, 0.0052, 8, true); });
  o.doku('krom', { boy: 0.19, gen: 0.05 }, () => { o.boru(KR, [uca(-kx - 0.007, 0), uca(-kx - 0.006, uz * 0.7), uca(-kx + 0.012, uz), uca(kx - 0.012, uz), uca(kx + 0.006, uz * 0.7), uca(kx + 0.007, 0)], 0.0032, 6, 14); // sonra katlı anten, ucu eğri
    o.cubuk(KR, [-0.118, H + 0.0035, -0.024], [0.02, H + 0.0035, -0.024], 0.003, 0.003, 6, true); o.cubuk(KR, [0.02, H + 0.0035, -0.024], [0.096, H + 0.0035, -0.0235], 0.002, 0.002, 5, true); o.cubuk(KR, [0.096, H + 0.0035, -0.0235], [0.113, H + 0.0075, -0.02], 0.002, 0.0026, 5, true); });
  o.doku('kabuk', kb, () => { o.kutu(SY, 0.014, 0.009, 0.012, [-0.121, H + 0.003, -0.024], { pah: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) o.kutu(SY, 0.018, A + 0.002, 0.01, [a * 0.112, A / 2 + 0.001, b * 0.022], { pah: 0 }); o.kutu(tonla(0.8, '#55534f'), 0.14, 0.055, 0.004, [0.04, 0.0475, -D / 2 - 0.0008, 0, 0, 0.022], { pah: 0 }); }); // ayaklar, arkada pil kapağı
  const BA = tonla(0.95), bant = (P, N, u) => o.dortUV('bant', P, [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]], [N, N, N, N], BA), zb = -D / 2 - 0.0034, zo = D / 2 + 0.0007, xs = -W / 2 - 0.0007, a = 0.026, b = 0.046, xi = -W / 2 + 0.007, zk = D / 2 - 0.006; // koli bandı: biri pil kapağında, öteki sol yandan öne dolanır
  bant([[0.085, 0.09, zb], [0.066, 0.092, zb], [0.055, 0.008, zb], [0.074, 0.006, zb]], [0, 0, -1], [0, 0.5]); bant([[0.128, a, zb], [xi, a, zb], [xi, b, zb], [0.126, b, zb]], [0, 0, -1], [0, 1]); bant([[xi, a, zb], [xs, a, -zk], [xs, b, -zk], [xi, b, zb]], [-0.7, 0, -0.7], [0.4, 0.45]);
  bant([[xs, a, -zk], [xs, a, zk], [xs, b, zk], [xs, b, -zk]], [-1, 0, 0], [0.2, 0.55]); bant([[xs, a, zk], [xi, a, zo], [xi, b, zo], [xs, b, zk]], [-0.7, 0, 0.7], [0.5, 0.55]); bant([[xi, a, zo], [xi + 0.014, a + 0.002, zo], [xi + 0.0115, b, zo], [xi, b, zo]], [0, 0, 1], [0.55, 0.65]);
  return o;
}
function teypKapak(mobil) { // kökeni menteşe (alt kenarın ortası, gövdenin ön yüzü): çerçeve, içinde kaset, makaralar, en son cam (saydam üçgen en son çizilir)
  const K = T.kapak, p = new Dokulu(TEYP_B, 9), z0 = 0.0008, kb = { boy: 0.15, gen: 0.1 }, dik = (en, boy, y0, rr, n) => yuvar([[-en / 2, y0], [en / 2, y0], [en / 2, y0 + boy], [-en / 2, y0 + boy]], rr, n), kz = z0 + K.kal - 0.0034, y0 = 0.0107, N = [0, 0, 1], N4 = [N, N, N, N], mak = []; p.kenarTon = 1.8;
  p.doku('kabuk', kb, () => { p.yer([0, 0, z0 + K.kal / 2, 0, -PI / 2, 0], () => p.profil(tonla(1, '#2f3032'), dik(K.en, K.boy, 0, 0.005, mobil ? 1 : 2), K.kal, null, { pah: mobil ? 0 : 0.0016, delik: [dik(0.096, 0.053, 0.0155, 0.004, 1)] })); p.kutu(tonla(0.95, '#c9cac6'), 0.026, 0.0032, 0.0026, [0, K.boy - 0.0045, z0 + K.kal + 0.0008], { pah: 0 }); p.kutu(tonla(0.9, '#3a3836'), 0.1, 0.0635, 0.0045, [0, y0 + 0.03175, kz - 0.0026], { pah: 0 }); });
  const e0 = p.k.length; p.dortUV('kasetA', [[-0.05, y0, kz], [0.05, y0, kz], [0.05, y0 + 0.0635, kz], [-0.05, y0 + 0.0635, kz]], [[0, 1], [1, 1], [1, 0], [0, 0]], N4, BEYAZ); const etiket = [e0, p.k.length], nm = mobil ? 8 : 12, h = (a, R) => [Math.cos(a) * R, Math.sin(a) * R, 0];
  T.makara.forEach(([x, y], s) => { const a0 = p.k.length; p.doku('duz', { boy: 0.02, gen: 0.02 }, () => p.yer([x, y, kz + 0.0006], () => { for (let i = 0; i < nm; i++) { const a = (i / nm) * PI * 2, b = ((i + 1) / nm) * PI * 2; p.dort(h(a, 0.0043), h(a, 0.0058), h(b, 0.0058), h(b, 0.0043), ...N4, tonla(1, '#efeadd')); } for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; p.dort(h(a - 0.17, 0.0046), h(a + 0.17, 0.0046), h(a + 0.24, 0.0024), h(a - 0.24, 0.0024), ...N4, tonla(1, i ? '#efeadd' : '#8d3b2a')); } })); mak.push({ x, y, a0, a1: p.k.length, aci: s * 0.4, hiz: s ? 2.3 : 3.9 }); }); // bir dişi kızıl: döndüğü okunsun
  const cam = (P, a, c) => p.doku('duz', {}, () => p.dort(...P, ...N4, { ...tonla(1, c), pu: a })), zc = z0 + K.kal - 0.0012; cam([[-0.047, 0.0165, zc], [0.047, 0.0165, zc], [0.047, 0.0675, zc], [-0.047, 0.0675, zc]], 0.12, '#9fb2b8'); cam([[-0.035, 0.0675, zc + 0.0002], [-0.023, 0.0675, zc + 0.0002], [-0.043, 0.0165, zc + 0.0002], [-0.047, 0.0285, zc + 0.0002]], 0.14, '#ffffff'); // füme cam, eğik yansıma
  return { p, mak, etiket };
}
let teypDoku = null, teypKul = 0; // birden çok teyp olursa (elde ve ön panelde) aynı tuval
export function teypModeli({ mobil = false, kulp = 'yatik' } = {}) { // kulp: 'yatik' (arkaya katlı, ön panel için) | 'dik' (elde taşınırken)
  teypDoku ??= tuvalDoku(TEYP_B, teypCiz, mobil ? 512 : 1024, 77, '#4a4a48'); teypKul++;
  const { o, k } = cizerken(mobil, () => ({ o: teypGovde(mobil, kulp), k: teypKapak(mobil) })), ortak = { map: teypDoku, vertexColors: true, roughness: 0.52, metalness: 0.08 }, gM = new THREE.MeshStandardMaterial(ortak), kM = new THREE.MeshStandardMaterial({ ...ortak, transparent: true }); gM.name = 'berfin_teyp'; kM.name = 'berfin_teyp_kapak'; for (const m of [gM, kM]) m.userData.outlineParameters = { visible: false };
  const grup = new THREE.Group(), govde = new THREE.Mesh(o.bitir(), gM), kap = new THREE.Mesh(k.p.bitir(true), kM), KP = kap.geometry.attributes.position, KU = kap.geometry.attributes.uv, ornek = KP.array.slice(), mak = k.mak, kutu = govde.geometry.boundingBox; KP.setUsage(THREE.DynamicDrawUsage);
  grup.name = 'berfin_teyp'; govde.name = 'berfin_teyp_govde'; kap.name = 'berfin_teyp_kapak'; kap.position.set(T.kapak.x, T.kapak.y, T.on); govde.castShadow = !mobil; govde.receiveShadow = kap.receiveShadow = true; grup.add(govde, kap); let acik = 0, yuzu = 'a', bitti = false;
  return {
    grup, govde, kapakAg: kap,
    olcu: { en: kutu.max.x - kutu.min.x, boy: kutu.max.y, on: T.on + T.kapak.kal + 0.003, arka: kutu.min.z, kasa: [T.en, T.boy, T.der], kapakAcik: 0.093 }, // m; on, arka: z sınırları (kapak kapalı); kapakAcik: kapak açılınca öne varan z
    makara(dt) { if (bitti || !dt) return; const P = KP.array; for (const q of mak) { q.aci = (q.aci - dt * q.hiz) % (PI * 2); const c = Math.cos(q.aci), s = Math.sin(q.aci); for (let i = q.a0; i < q.a1; i++) { const x = ornek[i * 3] - q.x, y = ornek[i * 3 + 1] - q.y; P[i * 3] = q.x + x * c - y * s; P[i * 3 + 1] = q.y + x * s + y * c; } } KP.clearUpdateRanges(); KP.addUpdateRange(mak[0].a0 * 3, (mak[1].a1 - mak[0].a0) * 3); KP.needsUpdate = true; }, // eksi dt geri sarar
    kapak(a) { acik = kis(a); kap.rotation.x = yum(acik) * 0.62; }, // üst kenarı öne açılır, kaset kapakla gelir
    yuz(y) { if (y === yuzu || (y !== 'a' && y !== 'b')) return; const d = ((TEYP_B.kasetB[0] - TEYP_B.kasetA[0]) / TUVAL) * 65535 * (y === 'b' ? 1 : -1); for (let i = k.etiket[0]; i < k.etiket[1]; i++) KU.array[i * 2] = Math.round(KU.array[i * 2] + d); KU.needsUpdate = true; yuzu = y; }, // kasetin görünen yüzü (etikette A / B)
    get acik() { return acik; }, get gorunenYuz() { return yuzu; },
    birak() { if (bitti) return; bitti = true; grup.removeFromParent(); for (const m of [govde, kap]) { m.geometry.dispose(); m.material.dispose(); } if (--teypKul <= 0) { teypDoku?.dispose(); teypDoku = null; teypKul = 0; } },
  };
}

// ================= durak =================
// Yerleşim (m): alanın yerelinde, +z yola, x yol boyunca (araba +x yanından gelir). Alan küçükse levha içeri çekilir.
export const YERLESIM = { olcu: [6, 4], kaide: { x: -0.62, z: -0.08, en: 2.36, boy: 1.24 }, bank: { x: -0.88, z: -0.2, en: 1.55, boy: 0.52 }, valiz: { x: 0.27, z: 0.14, yon: 0.34, en: 0.48, boy: 0.17 }, levha: { x: 2.08, z: 0.98, yon: 1.12 },
  kaya: [[-2.36, -0.98, 0.44, 0.8, 0.4], [-1.52, -1.42, 0.27, 0.75, 2.1], [0.98, -1.3, 0.4, 0.72, 1.2], [2.38, -0.86, 0.31, 0.85, 3.3], [-2.52, 0.72, 0.25, 0.7, 5.1]], // x, z, yarıçap, boy oranı, dönüş
  kucuk: [[-2.0, -0.42, 0.12], [-2.02, -1.6, 0.14], [0.46, -1.58, 0.13], [1.58, -1.02, 0.12], [1.86, -1.34, 0.1], [2.26, 0.74, 0.1], [1.86, 1.16, 0.085], [-2.12, 0.98, 0.09]],
  ot: [[-1.92, -1.02, 1], [-2.6, -0.44, 0.9], [-1.1, -1.18, 1.15], [0.42, -1.02, 0.9], [1.48, -1.42, 1.1], [2.02, -0.62, 1], [2.24, 1.08, 0.95], [1.92, 0.8, 0.8], [-2.2, 0.5, 0.95], [-2.62, 1.06, 0.8], [-1.96, 0.36, 0.7], [0.72, 0.42, 0.65], [2.62, -1.24, 0.85], [-0.28, -1.0, 0.8], [2.6, 0.3, 0.7]] };
const donukNokta = (q, u, w) => [q.x + u * Math.cos(q.yon ?? 0) + w * Math.sin(q.yon ?? 0), q.z - u * Math.sin(q.yon ?? 0) + w * Math.cos(q.yon ?? 0)];
function levhaYuzu(o, w, h) { // sac levha: köşesi yuvarlak, hafif bombeli, bir köşesi bükük. Önü +z
  const W = w / 2, H = h / 2, L = yuvar([[-W, -H], [W, -H], [W, H], [-W, H]], 0.045, Orgu.sade ? 1 : 3), nk = L.length, kal = 0.0035, H0 = Orgu.sade ? [1, 0.5, 0] : [1, 0.72, 0.4, 0], f = (x, y) => { const k = Math.max(0, x / W - y / H - 1.15); return -0.012 * (x / W) ** 2 - 0.055 * k * k + 0.004 * Math.sin(x * 14 + y * 9); };
  const nrm = ([x, y], s) => { const e = 0.004, a = (f(x + e, y) - f(x - e, y)) / (2 * e), b = (f(x, y + e) - f(x, y - e)) / (2 * e), l = Math.hypot(a, b, 1); return [(-a / l) * s, (-b / l) * s, s / l]; };
  for (const s of [1, -1]) o.doku(s > 0 ? 'levha' : 'arka', { duzlem: [0, -W * s, W * s, 1, H, -H] }, () => { const y = s > 0 ? BEYAZ : tonla(0.8); for (let q = 0; q < H0.length - 1; q++) for (let i = 0; i < nk; i++) { const j = (i + 1) % nk, P = [[H0[q], i], [H0[q], j], [H0[q + 1], j], [H0[q + 1], i]].map(([k, m]) => [L[m][0] * k, L[m][1] * k]), N = P.map((p) => nrm(p, s)), V = P.map((p) => [...p, f(...p) + (s * kal) / 2]); o.uc(V[0], V[1], V[2], N[0], N[1], N[2], y); if (H0[q + 1]) o.uc(V[0], V[2], V[3], N[0], N[2], N[3], y); } });
  o.doku('demir', { boy: 0.7, gen: 0.37 }, () => { for (let i = 0; i < nk; i++) { const a = L[i], b = L[(i + 1) % nk], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0], z = (p, s) => [p[0], p[1], f(...p) + (s * kal) / 2]; o.dort(z(a, 1), z(b, 1), z(b, -1), z(a, -1), N, N, N, N, tonla(0.7)); } });
}
function otObek(o, x, z, boy, n, Y) { // kuru ot: her sap iki yüzlü geometri (saydam doku yok), normali yukarı yatık: ışık yumuşak düşer
  const r = o.r, R = [tonla(0.82, '#b59a62'), tonla(0.9, '#cbb27a'), tonla(0.7, '#8d8450'), tonla(0.8, '#a5824c')];
  for (let i = 0; i < n; i++) {
    const a = r() * PI * 2, q = Math.sqrt(r()) * 0.1 * boy, bx = x + Math.cos(a) * q, bz = z + Math.sin(a) * q, h = (0.15 + r() * 0.27) * boy, yat = h * (0.2 + r() * 0.75), w = 0.0035 + r() * 0.0035, e = a + 1.07 + r(), c = Math.cos(e) * w, s = Math.sin(e) * w, ux = Math.cos(a), uz = Math.sin(a), y0 = Y(bx, bz), y = R[Math.floor(r() * 4)];
    const A = [bx - c, y0 - 0.03, bz - s], B = [bx + c, y0 - 0.03, bz + s], m = [bx + ux * yat * 0.36, y0 + h * 0.62, bz + uz * yat * 0.36], C = [m[0] - c * 0.8, m[1], m[2] - s * 0.8], D = [m[0] + c * 0.8, m[1], m[2] + s * 0.8], U = [bx + ux * yat, y0 + h * (0.82 + r() * 0.18), bz + uz * yat]; o.taban = y0;
    for (const k of [1, -1]) { const N = [ux * k * 0.75, k > 0 ? 0.65 : 0.3, uz * k * 0.75]; o.dort(A, B, D, C, N, N, N, N, y); o.uc(C, D, U, N, N, N, y); }
  }
}
function cayCiz(o) { // ince belli bardak, tabak, kaşık; içinde soğumuş çay
  const TB = tonla(0.95, '#eae4d6'), C = tonla(0.9, '#5c1e0a'), K = tonla(0.95, '#c9d6d4'), M = tonla(0.85, '#b9bcbc'), dik = [0, 0, 0, 0, 0, PI / 2];
  o.doku('duz', {}, () => {
    o.torna(TB, [[0, 0.03], [0.011, 0.054], [0.0125, 0.053], [0.006, 0.032], [0.006, 0]], 14, dik, { yum: 0.4 });
    o.torna(K, [[0.0065, 0.019], [0.013, 0.0235, C], [0.03, 0.0225, C], [0.048, 0.018, C], [0.066, 0.0212, C], [0.088, 0.0262, K]], 12, dik, { yum: 0.3 }); o.torna(tonla(0.6, '#b9c6c4'), [[0.088, 0.0262], [0.0665, 0.0205], [0.0665, 0, tonla(0.85, '#8d3310')]], 12, dik); // içi ve çayın yüzü
    o.kutu(M, 0.052, 0.0018, 0.005, [0.012, 0.0145, 0.036, 0, 0.5, 0.05], { pah: 0 }); o.kutu(M, 0.02, 0.002, 0.012, [-0.02, 0.0135, 0.0535, 0, 0.5, 0.05], { pah: 0 });
  });
}
// Durağın hikâyesi: burası Cafer'in (Berfin'in babası) minibüsünün durağıydı; bankın sırtında "C + B" kazılıdır.
// Durağın durağan parçaları tek geometri. Y(x, z): alanın yerelinde yerin yüksekliği (grubun kökenine göre). olc: denemeler için parça listesi
function durakGeo(mobil, alan, Y, olc) {
  const o = new Dokulu(DURAK_B, 5), r = o.r, Q = YERLESIM, kx = Math.min(1, alan.en / Q.olcu[0]), kz = Math.min(1, alan.boy / Q.olcu[1]), yerde = (x, z, en, boy) => { const L = []; for (const u of [-0.5, 0, 0.5]) for (const w of [-0.5, 0, 0.5]) L.push(Y(x + u * en, z + w * boy)); return [Math.min(...L), Math.max(...L)]; };
  // --- taş kaide: iç içe geçen yassı taşlar; üstü düz, altı yerin en alçak noktasının altında ---
  const K = Q.kaide, [kmin, kmax] = yerde(K.x, K.z, K.en, K.boy), ust = kmax + 0.07, nx = 3, nz = 2, U = (i, j) => { const q = rast(i * 71 + j * 397 + 13), k = i % (nx * 2) && j % (nz * 2) ? 0.09 : 0.05; return [K.x - K.en / 2 + 0.05 + ((K.en - 0.1) * i) / (nx * 2) + (q() - 0.5) * k * 1.6, K.z - K.boy / 2 + 0.05 + ((K.boy - 0.1) * j) / (nz * 2) + (q() - 0.5) * k * 1.4]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = i * 2, b = j * 2, C = [U(a, b), U(a + 1, b), U(a + 2, b), U(a + 2, b + 1), U(a + 2, b + 2), U(a + 1, b + 2), U(a, b + 2), U(a, b + 1)], ox = C.reduce((t, p) => t + p[0], 0) / 8, oz = C.reduce((t, p) => t + p[1], 0) / 8, D = C.map(([x, z]) => { const k = 1 - 0.012 / Math.hypot(x - ox, z - oz); return [(x - ox) * k, (z - oz) * k]; });
    const yMin = Math.min(...C.map((p) => Y(...p))), alt = yMin - 0.06, y1 = ust - r() * 0.008; o.taban = kmin - 0.05; o.doku('tas', { eks: 2, boy: 0.98, gen: 0.49 }, () => o.profilY(tonla(0.74 + r() * 0.24, r() > 0.5 ? '#fff6ea' : '#f1f2f0'), D, y1 - alt, [ox, (y1 + alt) / 2, oz], { pah: 0.016 })); olc.push({ ad: 'kaide taşı', x: ox, z: oz, alt, ust: y1, yer: yMin, R: 0, C });
  }
  o.taban = ust - 0.03;
  // --- bank: iki örme taş ayak, üç oturak tahtası, paslı lama dikmeli sırt ---
  const B = Q.bank, oy = 0.45, ax = B.en / 2 - 0.23, dx = B.en / 2 - 0.2;
  o.yer([B.x, ust, B.z, 0, 0.035, 0], () => {
    for (const s of [-1, 1]) { let y = -0.012; for (let i = 0; i < 3; i++) { const h = [0.15, 0.143, 0.148][i]; o.doku('tas', { boy: 0.46, gen: 0.3, eks: 2 }, () => o.kutu(tonla(0.72 + r() * 0.26, i % 2 ? '#fff4e4' : '#f3f3f1'), 0.27 - r() * 0.05, h, 0.44 - r() * 0.05, [s * ax + (r() - 0.5) * 0.02, y + h / 2, (r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.12, 0], { pah: 0.018, bic: () => [(r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03] })); y += h; }
      o.doku('demir', { eks: 1, boy: 0.62, gen: 0.06 }, () => { o.kutu(tonla(0.95), 0.045, 0.78, 0.009, [s * dx, 0.55, -0.275, -0.16, 0, 0], { pah: 0 }); o.kutu(tonla(0.85), 0.045, 0.009, 0.2, [s * dx, 0.424, -0.18], { pah: 0 }); }); }
    o.yer([0, oy, -0.155], () => o.tahta(tonla(0.98), B.en, 0.042, 0.142, { egri: -0.004, burgu: 0.03, bolge: 'boyali' })); o.yer([0.012, oy - 0.002, 0], () => o.tahta(tonla(0.9), B.en - 0.03, 0.04, 0.138, { egri: -0.011, burgu: -0.03 })); o.yer([-0.045, oy + 0.001, 0.156], () => o.tahta(BEYAZ, B.en - 0.1, 0.042, 0.14, { egri: -0.005, uc: 0.024, bolge: 'boyali' })); // ortadaki sarkık, öndekinin bir ucu kısa
    o.yer([0, 0.66, -0.274, -0.16], () => o.tahta(tonla(0.92), B.en - 0.02, 0.12, 0.028, { egri: 0.004, bolge: 'boyali' })); o.yer([0.01, 0.835, -0.302, -0.16, 0, 0.012], () => o.tahta(BEYAZ, B.en, 0.125, 0.03, { egri: -0.003, oyma: true, bolge: 'boyali' }));
    o.doku('demir', {}, () => { for (const s of [-1, 1]) for (const [y, z, rx] of [[oy + 0.021, -0.155, -PI / 2], [oy + 0.014, 0, -PI / 2], [oy + 0.021, 0.156, -PI / 2], [0.664, -0.26, -0.16], [0.838, -0.287, -0.16]]) o.yer([s * dx, y, z, rx, 0, 0], () => o.torna(tonla(0.9), [[-0.004, 0.0125], [0.004, 0.011], [0.007, 0]], 7, [0, 0, 0, 0, -PI / 2, 0], { yum: 0.3 })); }); // cıvata başları
    const tb = o.taban; o.taban = null; o.yer([-0.44, oy + 0.0085, 0.005, 0, 0.7, 0], () => cayCiz(o)); o.taban = tb; // bardak ortadaki tahtada
  });
  olc.push({ ad: 'bank', x: B.x, z: B.z, alt: ust - 0.012, ust: ust + 0.92, yer: ust, R: 0 });
  // --- levha: hafif yatık direk, sac levha, iki kelepçe ---
  const L = Q.levha, x = L.x * kx, z = L.z * kz, y = Y(x, z), alt = yerde(x, z, 0.2, 0.2)[0] - 0.42; o.taban = y;
  o.yer([x, y, z, 0.028, L.yon, -0.05], () => {
    o.doku('boru', { sar: [0.14], boy: 0.1, gen: 0.1 }, () => o.torna(BEYAZ, [[alt - y, 0.0315], [0.9, 0.031], [2.44, 0.03], [2.452, 0.022], [2.456, 0]], 12, [0, 0, 0, 0, 0, PI / 2]));
    o.yer([0, 2.17, 0.041, 0, 0, 0.055], () => levhaYuzu(o, 0.66, 0.37));
    o.doku('demir', {}, () => { for (const v of [2.03, 2.31]) { o.torna(tonla(0.95), [[-0.013, 0.031], [-0.013, 0.036], [0.013, 0.036], [0.013, 0.031]], 10, [0, v, 0, 0, 0, PI / 2]); o.torna(BEYAZ, [[0, 0.011], [0.006, 0.0095], [0.008, 0]], 6, [0, v, 0.043, 0, -PI / 2, 0]); } });
  });
  olc.push({ ad: 'levha direği', x, z, alt, ust: y + 2.46, yer: y, R: 0.035 });
  // --- kayalar, küçük taşlar, çakıl, kuru ot ---
  const tasKoy = (tx, tz, R, oran, don, detay, ad) => { const [a, b] = yerde(tx, tz, R * 1.3, R * 1.3), h = R * oran, ty = a + h * 0.42; o.taban = a; const i0 = o.p.length; o.yer([tx, ty, tz, (r() - 0.5) * 0.25, don, (r() - 0.5) * 0.25], () => o.tas(tonla(0.7 + r() * 0.28, r() > 0.5 ? '#fff3e2' : '#eef0f0'), [R * (0.95 + r() * 0.05), h, R * (0.72 + r() * 0.2)], detay)); let e = 1e9, u = -1e9; for (let i = i0 + 1; i < o.p.length; i += 3) { e = Math.min(e, o.p[i]); u = Math.max(u, o.p[i]); } olc.push({ ad, x: tx, z: tz, alt: e, ust: u, yerMin: a, yerMax: b, R }); };
  for (const [a, b, R, oran, don] of Q.kaya) tasKoy(a * kx, b * kz, R, oran, don, mobil ? 1 : 3, 'kaya'); for (const [a, b, R] of Q.kucuk) tasKoy(a * kx, b * kz, R, 0.68, r() * 6, mobil ? 0 : 1, 'küçük taş');
  for (let i = 0, n = mobil ? 7 : 18; i < n; i++) { const a = r() * PI * 2, q = 0.6 + r() * 0.4, cx = Math.cos(a) * alan.en * 0.45 * q, cz = Math.sin(a) * alan.boy * 0.45 * q, R = 0.022 + r() * 0.035; if (Math.abs(cx - K.x) > K.en / 2 + 0.06 || Math.abs(cz - K.z) > K.boy / 2 + 0.06) tasKoy(cx, cz, R, 0.7, r() * 6, 0, 'çakıl'); }
  o.doku('duz', {}, () => Q.ot.forEach(([a, b, s], i) => { if (mobil && i % 3 === 2) return; a *= kx; b *= kz; otObek(o, a, b, s, Math.round((mobil ? 11 : 25) * s), Y); olc.push({ ad: 'ot', x: a, z: b, alt: Y(a, b) - 0.03, ust: Y(a, b) + 0.3 * s, yer: Y(a, b), R: 0.1 * s }); }));
  return { g: o.bitir(), ust };
}
// Berfin'in valizi: dik duran küçük bavul, iki kayış, sap; üstünde bez torba. Taban y = 0, geniş yüzü +z
function valizGeo(mobil) {
  const o = new Dokulu(DURAK_B, 29), W = 0.46, H = 0.31, D = 0.155, KY = tonla(0.95), M = tonla(0.9, '#c2a867'), z1 = D / 2 + 0.003, kose = (e) => yuvar([[-W / 2 - e, 0], [W / 2 + e, 0], [W / 2 + e, H + e], [-W / 2 - e, H + e]], 0.04, 3); o.taban = -0.02;
  o.yer([0, 0, 0, 0, -PI / 2, 0], () => { o.doku('valiz', { duzlem: [2, -W / 2, W / 2, 1, H, 0] }, () => o.profil(BEYAZ, kose(0), D, null, { pah: 0.021 })); o.doku('duz', {}, () => o.profil(tonla(0.75, '#a79a78'), kose(0.004), 0.012, null, { pah: 0 })); }); // ikinci: iki yarıyı birleştiren çıta
  for (const s of [-1, 1]) { const x = s * 0.125; o.doku('kayis', { eks: 1, boy: 0.34, gen: 0.12 }, () => { for (const k of [1, -1]) o.kutu(KY, 0.026, H - 0.004, 0.005, [x, H / 2 + 0.002, k * z1], { pah: 0 }); }); o.doku('kayis', { eks: 2, boy: 0.17, gen: 0.12 }, () => o.kutu(KY, 0.026, 0.005, D + 0.011, [x, H + 0.0055, 0], { pah: 0 })); o.doku('duz', {}, () => { o.kutu(M, 0.036, 0.028, 0.004, [x, H * 0.66, z1 + 0.004], { pah: 0 }); o.kutu(tonla(0.5, '#5a4630'), 0.024, 0.017, 0.002, [x, H * 0.66, z1 + 0.0065], { pah: 0 }); o.kutu(M, 0.03, 0.02, 0.007, [s * 0.185, H - 0.03, D / 2 + 0.002], { pah: 0 }); }); }
  o.doku('kayis', { boy: 0.2, gen: 0.1 }, () => o.boru(KY, [[-0.07, H + 0.004, 0.035], [-0.062, H + 0.02, 0.06], [0, H + 0.012, 0.094], [0.062, H + 0.02, 0.06], [0.07, H + 0.004, 0.035]], 0.0065, 6, 8));
  o.yer([-0.045, H + 0.006, -0.006, 0.02, 0.16, 0.05], () => { // bez torba: kıvrımlı yumuşak gövde, ağzı yarı kapalı, iki sap
    const n = mobil ? 10 : 18, m = mobil ? 4 : 7, us = (v) => Math.sign(v) * Math.abs(v) ** 0.74, KES = [[0, 0.1, 0.045], [0.1, 0.142, 0.07], [0.35, 0.156, 0.08], [0.62, 0.146, 0.07], [0.85, 0.128, 0.045], [1, 0.12, 0.03]], hal = (t) => { const i = Math.max(1, KES.findIndex((q) => t <= q[0] + 1e-9)), a = KES[i - 1], b = KES[i], k = yum((t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
    const G = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => { const t = j / m, a = ((i % n) / n) * PI * 2, [A, B2] = hal(t), kiv = 1 + 0.055 * Math.sin(a * 5 + t * 5) * t + 0.03 * Math.sin(a * 9 - t * 7) * t; return [us(Math.cos(a)) * A * kiv, 0.235 * t - 0.014 * t * (1 + Math.cos(a * 2 + 0.7)) - 0.012 * (1 - t) * Math.abs(Math.cos(a)), us(Math.sin(a)) * B2 * kiv + 0.026 * t * t]; }));
    const N = (j, i) => { const a = G[j][(i + n - 1) % n], b = G[j][(i + 1) % n], c = G[Math.max(0, j - 1)][i % n], d = G[Math.min(m, j + 1)][i % n], u = b.map((v, k) => v - a[k]), v = d.map((q, k) => q - c[k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = q[0] * G[j][i % n][0] + q[2] * G[j][i % n][2] < 0 ? -1 : 1; return q.map((k2) => k2 * w); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) o.dortUV('bez', [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]], [[i / n, 1 - j / m], [(i + 1) / n, 1 - j / m], [(i + 1) / n, 1 - (j + 1) / m], [i / n, 1 - (j + 1) / m]], [N(j, i), N(j, i + 1), N(j + 1, i + 1), N(j + 1, i)], BEYAZ);
    o.doku('duz', {}, () => { for (let i = 0; i < n; i++) o.uc(G[m][i], G[m][i + 1], [0, 0.16, 0.02], [0, 1, 0], [0, 1, 0], [0, 1, 0], tonla(0.12, '#c8b48c')); }); // ağzının içi karanlık
    o.doku('kayis', { boy: 0.4, gen: 0.1 }, () => { o.boru(tonla(0.98, '#ffe2b8'), [[-0.062, 0.2, 0.052], [-0.066, 0.262, 0.05], [-0.01, 0.292, 0.075], [0.05, 0.262, 0.07], [0.056, 0.2, 0.053]], 0.0055, 6, 10); o.boru(tonla(0.8, '#ffe2b8'), [[-0.05, 0.2, 0.002], [-0.06, 0.24, -0.03], [-0.01, 0.2, -0.085], [0.05, 0.236, -0.034], [0.048, 0.2, 0.002]], 0.0055, 6, 10); });
  });
  return o.bitir();
}

const VALIZ_YOK = new Set(['yol', 'vardi', 'son', 'bitti']); // Berfin arabadayken ve hikâye bitince valiz yolda durmaz
const GORUS = 260, KURMA = 400, SOKME = 1500; // m: görünür, boşta kurulur, belleği bırakılır
const bosta = (f) => (globalThis.requestIdleCallback ? globalThis.requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 40));
export function esyaKur(ctx, { mobil = false, alan = DURAK_ALANI } = {}) {
  const { sahne, zemin } = ctx, grup = new THREE.Group(); grup.name = 'berfin_durak'; grup.visible = false; grup.position.set(alan.x, 0, alan.z); grup.rotation.y = alan.yon; sahne?.add(grup); // grup kökte: ornek.js'in uzak gizlemesi yalnız kökteki ağlara bakar
  const dunya = (u, w) => donukNokta(alan, u, w), yuzeyY = (x, z) => zemin.ustYuzey?.(x, z) ?? zemin.yuzeyY?.(x, z) ?? zemin.y(x, z);
  let durum = 'yok', no = 0, malz = null, durak = null, valiz = null, kot = null, t = 0, engel = null, parca = [], ustY = 0; // durum: yok → kuruluyor → hazir | bozuk
  const kotOlc = () => { const L = []; for (const u of [-0.5, -0.17, 0.17, 0.5]) for (const w of [-0.5, 0, 0.5]) L.push(yuzeyY(...dunya(u * alan.en, w * alan.boy))); return L; };
  function malzeme() {
    if (malz) return malz; const map = tuvalDoku(DURAK_B, durakCiz, mobil ? 512 : 1024, 2512, '#8d8578'); if (mobil) map.anisotropy = 4;
    malz = dokuEkle(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, metalness: 0, ...(mobil ? {} : { bumpMap: map, bumpScale: 0.9 }) }), [[0.7, 0.05]], { havaTur: 'genel' }); malz.name = 'berfin_durak'; malz.userData.outlineParameters = { visible: false }; return malz; // tuvalin koyusu çukur: çatlak, damar ışıkta okunur
  }
  const agYap = (g, ad) => { const a = new THREE.Mesh(g, malzeme()); a.name = ad; a.castShadow = !mobil; a.receiveShadow = true; grup.add(a); return a; };
  function durakKur() { // yer yüklendikçe değişebilir: kot kayınca yalnız geometri yeniden kurulur
    kot = kotOlc(); const y0 = yuzeyY(alan.x, alan.z), L = [], q = cizerken(mobil, () => durakGeo(mobil, alan, (u, w) => yuzeyY(...dunya(u, w)) - y0, L)); parca = L; ustY = q.ust; grup.position.y = y0;
    if (durak) { durak.geometry.dispose(); durak.geometry = q.g; } else durak = agYap(q.g, 'berfin_durak_ag'); if (valiz) valiz.position.y = ustY - 0.003;
  }
  function valizKur() { const V = YERLESIM.valiz; valiz = agYap(cizerken(mobil, () => valizGeo(mobil)), 'berfin_valiz'); valiz.position.set(V.x, ustY - 0.003, V.z); valiz.rotation.y = V.yon; }
  function engelKur() { // yalnız bu alanda: bank kutusu, direk, iri kaya (Surus'a dokunulmaz, zemin.engelMi zincirine eklenir)
    if (engel) return; const B = YERLESIM.bank, L = parca.filter((q) => q.ad === 'kaya' || q.ad === 'levha direği');
    engel = { daire: L.map((q) => [...dunya(q.x, q.z), q.ad === 'kaya' ? Math.max(0.3, q.R * 0.95) : GOVDE_R * 0.7]), kutu: [[...dunya(B.x, B.z - 0.04), alan.yon + 0.035, B.en / 2 + 0.06, Math.max(GOVDE_R, B.boy / 2 + 0.08)]] }; inceEngelEkle(zemin, engel);
  }
  function engelKaldir() { if (!engel) return; const L = [...engel.daire, ...engel.kutu]; for (const [k, l] of [...(zemin.inceKova ?? [])]) { const q = l.filter((e) => !L.some((b) => b[0] === e.x && b[1] === e.z)); if (q.length === l.length) continue; if (q.length) zemin.inceKova.set(k, q); else zemin.inceKova.delete(k); } engel = null; }
  function kur() {
    durum = 'kuruluyor'; const n = ++no, adim = [malzeme, durakKur, engelKur, valizKur, () => ctx.renderer?.initTexture?.(malz.map)];
    const ileri = () => { if (n !== no) return; try { const f = adim.shift(); if (f) { f(); bosta(ileri); return; } Promise.resolve(ctx.renderer?.compileAsync?.(grup, ctx.kamera, sahne)).catch(() => {}).then(() => { if (n === no) durum = 'hazir'; }); } catch (h) { durum = 'bozuk'; console.warn('[berfin] durak kurulamadı', h?.message ?? h); } }; bosta(ileri); // gölgelendirici derlenmeden görünmez
  }
  function sok() { no++; durum = 'yok'; grup.visible = false; for (const a of [durak, valiz]) if (a) { a.removeFromParent(); a.geometry.dispose(); } durak = valiz = null; if (malz) { malz.map.dispose(); malz.dispose(); malz = null; } }
  return {
    grup,
    guncelle(dt, oyuncu, evre) {
      if (!oyuncu) return; const d = Math.hypot(oyuncu.x - alan.x, oyuncu.z - alan.z); if (durum === 'yok' && d < KURMA) kur(); else if (durum === 'hazir' && d > SOKME) sok();
      grup.visible = durum === 'hazir' && d < GORUS; if (valiz) valiz.visible = !VALIZ_YOK.has(evre); if (!grup.visible) return;
      if ((t -= dt) < 0) { t = 1.5; if (kotOlc().some((y, i) => Math.abs(y - kot[i]) > 0.02)) durakKur(); }
    },
    birak() { sok(); engelKaldir(); grup.removeFromParent(); },
    get hazir() { return durum === 'hazir'; }, get durum() { return durum; }, get engel() { return engel; }, get parcalar() { return parca; }, get valiz() { return valiz; }, get durak() { return durak; }, get kaideY() { return grup.position.y + ustY; },
  };
}
