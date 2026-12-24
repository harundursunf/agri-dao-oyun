// Doğubayazıt ilçe stadı ve çevresindeki spor alanı (kodla çizim), Ahmedi Hani mahallesi, Ağrı Caddesi'nin kuzeyi.
// Yer ve ölçüler uydu görüntüsünden (4 piksel/m): 104,5 × 67,5 m sentetik saha, kiremit rengi koşu pisti (iç yarıçap 37,5, dış 44 m),
// mavi çatılı 53 m'lik tribün, iki tenis ve iki voleybol kortu, tel örtülü halı saha, kum saha, taş yürüyüş yolları.
// Uydudan görünmeyenler tahmindir: tribünün içi (koltuk rengi, kat yüksekliği), kulübeler, tel çitlerin boyu, tabela yazısı. Beyaz spor salonu
// ve öbür binalar mahalle verisinde (veri/mahalle/ahmedi-hani-dogu.json).
// Yerel çerçeve: a sahanın uzun ekseni (güneydoğuya), b tribüne doğru (güneybatıya). Beş çizim: zemin, çizgiler, yapı, tel, ışık + yazı.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

const M = [-2841.7, -3496.6], U = [0.557, 0.8305], N = [-0.8305, 0.557];
const dunya = (a, b) => [M[0] + U[0] * a + N[0] * b, M[1] + U[1] * a + N[1] * b];
const yerel = (x, z) => { const dx = x - M[0], dz = z - M[1]; return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1]]; };
const DUZ = 37, PIST = [37.5, 44], KULVAR = 1.22, SAHA = [52.25, 33.75];           // pistin düz yarısı; iç/dış yarıçap; sahanın yarı boyu ve eni
const TR = { a0: -25.7, a1: 27.3, b0: 47.3, b1: 58.3, cat: [46.3, 58.9], sira: 10 }; // tribün (çatı izi, dam kayması düşülmüş)
const P6 = (px, py) => [-2960 + px / 7, -3640 + py / 7], P7 = (px, py) => [-2960 + px / 7, -3470 + py / 7]; // ölçü karelerinin pikselinden dünyaya
const TENIS = [{ ic: [[1050, 445], [1105, 408], [1210, 550], [1155, 590]], dis: [[995, 420], [1100, 350], [1262, 572], [1152, 640]] },
  { ic: [[1208, 665], [1265, 625], [1365, 745], [1310, 790]], dis: [[1165, 642], [1268, 578], [1415, 750], [1318, 838]] }].map((k) => ({ ic: k.ic.map((p) => P6(...p)), dis: k.dis.map((p) => P6(...p)) }));
const VOLEY = [{ ic: [[555, 268], [650, 200], [693, 243], [597, 312]], dis: [[532, 262], [656, 172], [722, 246], [598, 338]] },
  { ic: [[418, 375], [520, 300], [565, 343], [462, 415]], dis: [[396, 372], [530, 272], [590, 345], [458, 442]] }].map((k) => ({ ic: k.ic.map((p) => P6(...p)), dis: k.dis.map((p) => P6(...p)) }));
const HALI = [[1120, 370], [1430, 235], [1500, 385], [1185, 540]].map((p) => P7(...p));
const KUM = [[165, 905], [268, 947], [185, 1118], [78, 1078]].map((p) => P6(...p));
const TASYOL = [ // [genişlik, köşeler…] taş yürüyüş yolları
  [1.4, [1000, 452], [1120, 625], [1318, 855]], [1.2, [905, 508], [1195, 690]], [1.1, [920, 556], [1022, 488]], [1.1, [956, 616], [1056, 548]], [1.1, [996, 678], [1100, 606]],
  [1.1, [1036, 734], [1138, 660]], [1.1, [1074, 790], [1180, 712]], [1.1, [1112, 846], [1222, 766]], [1.1, [1152, 898], [1262, 822]],
  [1.4, [580, 380], [752, 292]], [1.4, [688, 396], [832, 330]], [2.6, [448, 496], [596, 392], [700, 402], [800, 420], [884, 486]]].map(([g, ...p]) => [g, p.map((q) => P6(...q))]);

export const STADYUM = {
  ad: 'İlçe Stadı', x: M[0], z: M[1],
  durak: (() => { const [x, z] = dunya(44, 52); return { x, z, yon: Math.atan2(-U[0] * 0.6 - N[0], -U[1] * 0.6 - N[1]) }; })(),
  taban: [[TR.a0, TR.b0], [TR.a1, TR.b0], [TR.a1, TR.b1], [TR.a0, TR.b1]].map(([a, b]) => dunya(a, b)),
};

// Saha düzdür (yalnız binde 8 eğim): 16 m'lik yükselti ızgarası pistin çevresinde bu düzleme çekilir, 30 m'de araziye karışır. dunyaKur'dan önce.
export function stadyumZeminDuzle(yakin, h) {
  if (!yakin || !h?.length) return 0;
  const { x0, z0, dx, dz, nx, nz } = yakin, oku = (x, z) => h[Math.round((z - z0) / dz) * nx + Math.round((x - x0) / dx)];
  let y0 = 0, n = 0; for (let a = -40; a <= 40; a += 20) for (let b = -30; b <= 50; b += 20) { y0 += oku(...dunya(a, b)); n++; } y0 /= n;
  let say = 0; const i0 = Math.floor((M[0] - 150 - x0) / dx), i1 = Math.ceil((M[0] + 150 - x0) / dx), j0 = Math.floor((M[1] - 150 - z0) / dz), j1 = Math.ceil((M[1] + 150 - z0) / dz);
  for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
    const [a, b] = yerel(x0 + i * dx, z0 + j * dz), d = Math.hypot(Math.max(0, Math.abs(a) - DUZ), Math.max(0, -b, b - 16)) - 70, t = Math.min(1, Math.max(0, d / 30)), w = 1 - t * t * (3 - 2 * t);
    if (w <= 0) continue; const k = j * nx + i; h[k] += (y0 + a * 0.008 - h[k]) * w; say++;
  }
  return say;
}
// spor alanlarının içi: ağaç, kaya, ot dikilmez (sahne.js); yeşil zeminin uyduda ağaç sanıldığı yerler
const disa = (k, m) => { const ox = k.reduce((t, p) => t + p[0], 0) / k.length, oz = k.reduce((t, p) => t + p[1], 0) / k.length; return k.map(([x, z]) => { const L = Math.hypot(x - ox, z - oz); return [x + ((x - ox) / L) * m, z + ((z - oz) / L) * m]; }); };
const ALAN = [...TENIS, ...VOLEY].map((k) => disa(k.dis, 1.5)).concat([disa(HALI, 2.5), disa(KUM, 1)]);
const icinde = (x, z, k) => { let ic = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if ((k[i][1] > z) !== (k[j][1] > z) && x < ((k[j][0] - k[i][0]) * (z - k[i][1])) / (k[j][1] - k[i][1]) + k[i][0]) ic = !ic; return ic; };
export function stadyumBos(x, z) {
  if (Math.abs(x - M[0]) > 150 || Math.abs(z - M[1]) > 160) return false; const [a, b] = yerel(x, z);
  return Math.hypot(Math.max(0, Math.abs(a) - DUZ), b) < 47 || (a > TR.a0 - 3 && a < 53 && b > 0 && b < TR.b1 + 3) || ALAN.some((k) => icinde(x, z, k));
}
// tribünün tabanı çarpışma dizinine ve haritaya girer; üstüne düşen dolgu binalar silinir
export function stadyumVeriHazirla(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === 'stadyum')) return 0;
  const once = sehir.binalar.length;
  sehir.binalar = sehir.binalar.filter((b) => { let x = 0, z = 0; const n = (b.p?.length ?? 0) / 2; if (!n) return true; for (let i = 0; i < n; i++) { x += b.p[i * 2] / n; z += b.p[i * 2 + 1] / n; } const [a, c] = yerel(x, z); return !(Math.hypot(Math.max(0, Math.abs(a) - DUZ), c) < 46 || (a > TR.a0 - 2 && a < TR.a1 + 2 && c > 40 && c < TR.b1 + 1)); });
  sehir.binalar.push({ id: 'stadyum', p: STADYUM.taban.flat().map((v) => Math.round(v * 10) / 10), kat: 0, tarihi: 0, osm: 0, ozel: 'stadyum' });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !stadyumBos(x, z));
  // avludaki park etmiş araç ve gölge çizgileri duvar sanılmış: tribünün arkasındaki açıklıkta duvar yok
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((d) => { const p = d.p ?? d; let ic = 0; for (let i = 0; i < p.length; i += 2) { const [a, b] = yerel(p[i], p[i + 1]); if (Math.hypot(Math.max(0, Math.abs(a) - DUZ), b) < 48 || (a > -45 && a < 62 && b > 40 && b < 78)) ic++; } return ic * 4 < p.length; });
  return once + 1 - sehir.binalar.length;
}

// ---- ağ kurucu: köşe renkli, UV'li dörtgenler; yön (normal) verilen dışarı noktasından kendiliğinden bulunur ----
const _c = new THREE.Color();
export class Ag {
  constructor(olcek) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; this.o = olcek; }
  // dört köşe (çevre sırasıyla), renk, dışarı yönü (yaklaşık), uv (isteğe bağlı); iki: iki yüzlü
  dort(q, renk, dis, { uv = null, iki = false, ton = 1 } = {}) {
    const [a, b, c, d] = q, e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], e2 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const L = Math.hypot(...n) || 1; n = n.map((v) => v / L);
    const ters = n[0] * dis[0] + n[1] * dis[1] + n[2] * dis[2] < 0; if (ters) n = n.map((v) => -v);
    _c.set(renk); const yaz = (nn, t) => {
      const yat = Math.abs(nn[1]) > 0.7; for (let i = 0; i < 4; i++) { const v = q[i]; this.p.push(...v); this.n.push(...nn); this.c.push(_c.r * ton, _c.g * ton, _c.b * ton);
        if (uv) this.u.push(...uv[i]); else this.u.push((yat ? v[0] : v[0] * nn[2] - v[2] * nn[0]) / this.o, (yat ? v[2] : v[1]) / this.o); }
      const k = this.k; this.i.push(...(t ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); this.k += 4;
    };
    yaz(n, ters); if (iki) yaz(n.map((v) => -v), !ters);
  }
  ag(malzeme, ad) {
    const g = new THREE.BufferGeometry(), O = this.kok; const p = new Float32Array(this.p.length); for (let i = 0; i < p.length; i += 3) { p[i] = this.p[i] - O[0]; p[i + 1] = this.p[i + 1] - O[1]; p[i + 2] = this.p[i + 2] - O[2]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(this.k > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    const m = new THREE.Mesh(g, malzeme); m.name = ad; return m;
  }
}
const rasgele = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
export const tuval = (W, H = W) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
export const dokuYap = (c, tekrar = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
export function puruzDoku() { // çim, tartan ve beton için ortak ince pürüz (köşe rengiyle çarpılır)
  const [c, g] = tuval(256), r = rasgele(5), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 214 + Math.floor((r() * 0.6 + r() * 0.4) * 41); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
  for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, s = 20 + r() * 44, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(${r() < 0.5 ? '255,255,255' : '150,150,150'},0.10)`); q.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = q; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - s, y - s, 2 * s, 2 * s); } } g.setTransform(1, 0, 0, 1, 0, 0);
  return dokuYap(c);
}
function telDoku() { // baklava gözlü tel örgü
  const [c, g] = tuval(128); g.clearRect(0, 0, 128, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 2.6; g.beginPath(); for (let i = -4; i <= 8; i++) { g.moveTo(i * 32 - 32, -32); g.lineTo(i * 32 + 160, 160); g.moveTo(i * 32 + 32, -32); g.lineTo(i * 32 - 160, 160); } g.stroke(); return dokuYap(c);
}
// Türk bayrağı, (x0, y0) köşesinden, yüksekliği G piksel (ölçüleri Bayrak Kanunu oranlarında)
export function bayrakCiz(g, x0, y0, G) {
  const y = y0 + G / 2; g.fillStyle = '#e30a17'; g.fillRect(x0, y0, 1.5 * G + 4, G); const daire = (x, r, renk) => { g.fillStyle = renk; g.beginPath(); g.arc(x0 + x * G, y, r * G, 0, 2 * Math.PI); g.fill(); }; daire(0.5, 0.25, '#ffffff'); daire(0.5625, 0.2, '#e30a17');
  g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 5; i++) { const t = Math.PI + (i * 4 * Math.PI) / 5; g[i ? 'lineTo' : 'moveTo'](x0 + 0.8208 * G + Math.cos(t) * 0.125 * G, y + Math.sin(t) * 0.125 * G); } g.closePath(); g.fill();
}
function yaziDoku() { // atlas: üst yarı tribünün arkasındaki yazı, alt yarı solda Türk bayrağı (ölçüleri Bayrak Kanunu oranlarında)
  const [c, g] = tuval(1024, 256); g.fillStyle = '#1f5fa8'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ffffff'; g.font = '700 98px "Barlow SC", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '26px'; g.fillText('DOĞUBAYAZIT', 525, 69, 980);
  bayrakCiz(g, 0, 128, 128); return dokuYap(c, false);
}

export function stadyumKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'stadyum'; const Y = (x, z) => zemin.y(x, z), KOK = [M[0], Y(...M), M[1]]; grup.position.set(...KOK);
  const Z = new Ag(3.2), CZ = new Ag(3.2), S = new Ag(2.4), T = new Ag(0.64), I = new Ag(1), B = new Ag(1); for (const g of [Z, CZ, S, T, I, B]) g.kok = KOK;
  const UST = [0, 1, 0], w3 = (a, b, h = 0) => { const [x, z] = dunya(a, b); return [x, Y(x, z) + h, z]; }, d3 = ([x, z], h = 0) => [x, Y(x, z) + h, z];
  // iki nokta arasında zemine oturan şerit (genişlik g), arazi kırıklarına uyması için parçalı
  const serit = (ag, p, q, g, h, renk, adim = 6) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / adim)), tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, k = g / 2; for (let i = 0; i < n; i++) { const a = [p[0] + tx * L * i / n, p[1] + tz * L * i / n], b = [p[0] + tx * L * (i + 1) / n, p[1] + tz * L * (i + 1) / n]; ag.dort([d3([a[0] - tz * k, a[1] + tx * k], h), d3([b[0] - tz * k, b[1] + tx * k], h), d3([b[0] + tz * k, b[1] - tx * k], h), d3([a[0] + tz * k, a[1] - tx * k], h)], renk, UST); } };
  const yama = (ag, k, h, renk, n = 6) => { const [A, B, C, D] = k, ar = (s, t) => [0, 1].map((e) => (A[e] * (1 - s) + B[e] * s) * (1 - t) + (D[e] * (1 - s) + C[e] * s) * t); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ag.dort([ar(i / n, j / n), ar((i + 1) / n, j / n), ar((i + 1) / n, (j + 1) / n), ar(i / n, (j + 1) / n)].map((p) => d3(p, h)), renk, UST); };
  // dikey direk/kiriş: iki uç arasında kare kesit
  const cubuk = (ag, p, q, e, renk, yuz = 4) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1, t = d.map((v) => v / L), yan = Math.abs(t[1]) > 0.9 ? [U[0], 0, U[1]] : [0, 1, 0]; let s = [t[1] * yan[2] - t[2] * yan[1], t[2] * yan[0] - t[0] * yan[2], t[0] * yan[1] - t[1] * yan[0]]; const sL = Math.hypot(...s) || 1; s = s.map((v) => v / sL); const r = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], k = e / 2;
    const kos = yuz === 3 ? [[0, 1.1], [-1, -0.7], [1, -0.7]] : [[1, 1], [-1, 1], [-1, -1], [1, -1]], n = kos.length, nk = (u, [x, y]) => [0, 1, 2].map((i) => u[i] + (s[i] * x + r[i] * y) * k); for (let i = 0; i < n; i++) { const a = kos[i], b = kos[(i + 1) % n]; ag.dort([nk(p, a), nk(p, b), nk(q, b), nk(q, a)], renk, [0, 1, 2].map((j) => s[j] * (a[0] + b[0]) + r[j] * (a[1] + b[1]))); } };
  // yerel çerçevede kutu; y0/y1 saha düzlemine göre (Y = düzlem)
  const kutu = (a0, b0, y0, a1, b1, y1, renk, { alt = false, ust = true, ton = 1 } = {}) => { const k = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]; for (let i = 0; i < 4; i++) { const p = k[i], q = k[(i + 1) % 4], m = dunya((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), o = dunya((a0 + a1) / 2, (b0 + b1) / 2); S.dort([w3(...p, y0), w3(...q, y0), w3(...q, y1), w3(...p, y1)], renk, [m[0] - o[0], 0, m[1] - o[1]], { ton }); } if (ust) S.dort(k.map((p) => w3(...p, y1)), renk, UST, { ton }); if (alt) S.dort(k.map((p) => w3(...p, y0)), renk, [0, -1, 0], { ton }); };

  // ===== saha ve pist =====
  const HZ = 0.05, HC = 0.062, CIM = ['#3d6b45', '#376340'], UC = '#4d8a4f', TARTAN = '#a6573f', CIZGI = '#eef0ea';
  const yari = (a) => (Math.abs(a) <= DUZ ? PIST[0] : Math.sqrt(Math.max(0, PIST[0] ** 2 - (Math.abs(a) - DUZ) ** 2)));
  const kes = []; for (let i = -9; i <= 9; i++) kes.push(i * (SAHA[0] / 9)); for (const s of [-1, 1]) { for (const a of [DUZ, 40, 44, 49, 55, 58, 61, 64, 66.5, 69, 71, 72.6, 73.7, 74.3, 74.5]) kes.push(s * a); } kes.sort((p, q) => p - q);
  for (let i = 1; i < kes.length; i++) { const a0 = kes[i - 1], a1 = kes[i]; if (a1 - a0 < 0.02) continue; const w0 = yari(a0), w1 = yari(a1), am = (a0 + a1) / 2, ic = Math.abs(am) < SAHA[0], s = Math.floor((am + SAHA[0]) / (SAHA[0] / 9)) & 1;
    const q = (u0, v0, u1, v1, renk) => Z.dort([w3(a0, u0, HZ), w3(a1, u1, HZ), w3(a1, v1, HZ), w3(a0, v0, HZ)], renk, UST);
    if (!ic) { q(-w0, w0, -w1, w1, UC); continue; } q(-w0, -SAHA[1], -w1, -SAHA[1], UC); q(SAHA[1], w0, SAHA[1], w1, UC); q(-SAHA[1], 0, -SAHA[1], 0, CIM[s]); q(0, SAHA[1], 0, SAHA[1], CIM[s]); }
  const YAY = mobil ? 20 : 36, cevre = []; // pist çevresi: [a, b birim yön, düz payı]
  for (const s of [1, -1]) { for (let i = 0; i <= YAY; i++) { const t = -Math.PI / 2 + (Math.PI * i) / YAY; cevre.push([s * DUZ, s * Math.cos(t), s * Math.sin(t)]); } }
  const oval = (r, i) => { const [a, ca, sa] = cevre[i % cevre.length]; return [a + ca * r, sa * r]; };
  const halka = (ag, r0, r1, h, renk) => { for (let i = 0; i < cevre.length; i++) ag.dort([w3(...oval(r0, i), h), w3(...oval(r0, i + 1), h), w3(...oval(r1, i + 1), h), w3(...oval(r1, i), h)], renk, UST); };
  halka(Z, PIST[0], PIST[1], HZ, TARTAN); halka(Z, PIST[1], PIST[1] + 1.5, HZ, '#aaa496');
  for (let k = 0; k <= 5; k++) halka(CZ, PIST[0] + 0.12 + k * KULVAR, PIST[0] + 0.18 + k * KULVAR, HC, CIZGI);
  { const g = (a, b0, b1, e = 0.09) => CZ.dort([w3(a - e, b0, HC), w3(a + e, b0, HC), w3(a + e, b1, HC), w3(a - e, b1, HC)], CIZGI, UST); g(DUZ - 2, PIST[0] + 0.1, PIST[0] + 6.3, 0.1); for (const a of [-DUZ, -DUZ + 10, 0]) g(a, PIST[0] + 0.1, PIST[0] + 6.3, 0.05); g(-DUZ, -PIST[0] - 6.3, -PIST[0] - 0.1, 0.05); }
  // saha çizgileri (0,12 m)
  const E = 0.07, dz = (a0, b0, a1, b1) => CZ.dort([w3(a0, b0, HC), w3(a1, b0, HC), w3(a1, b1, HC), w3(a0, b1, HC)], CIZGI, UST), yatay = (a0, a1, b) => dz(a0 - E, b - E, a1 + E, b + E), dik = (a, b0, b1) => dz(a - E, b0 + E, a + E, b1 - E), [SA, SB] = SAHA;
  yatay(-SA, SA, -SB); yatay(-SA, SA, SB); for (const a of [-SA, 0, SA]) dik(a, -SB, SB);
  const yay = (ca, cb, r, t0, t1, n) => { for (let i = 0; i < n; i++) { const p = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n], k = (rr, t) => w3(ca + Math.cos(t) * rr, cb + Math.sin(t) * rr, HC); CZ.dort([k(r - E, p[0]), k(r - E, p[1]), k(r + E, p[1]), k(r + E, p[0])], CIZGI, UST); } };
  yay(0, 0, 9.15, 0, 2 * Math.PI, 40); yay(0, 0, 0.14, 0, 2 * Math.PI, 8);
  for (const s of [-1, 1]) { for (const [d, h] of [[16.5, 20.16], [5.5, 9.16]]) { const a = s * (SA - d); dik(a, -h, h); for (const b of [-h, h]) yatay(Math.min(a, s * SA), Math.max(a, s * SA), b); }
    yay(s * (SA - 11), 0, 0.14, 0, 2 * Math.PI, 8); const f = Math.acos(5.5 / 9.15), o = s > 0 ? Math.PI : 0; yay(s * (SA - 11), 0, 9.15, o - f, o + f, 14);
    for (const t of [-1, 1]) { const b0 = Math.atan2(-t, -s); yay(s * SA, t * SB, 1, b0 - Math.PI / 4, b0 + Math.PI / 4, 5); cubuk(S, w3(s * SA, t * SB), w3(s * SA, t * SB, 1.5), 0.04, '#f2f2ee', 3); const f0 = w3(s * SA, t * SB, 1.5), f1 = w3(s * SA - s * 0.42, t * SB, 1.38), f2 = w3(s * SA, t * SB, 1.16); S.dort([f0, f1, f1, f2], '#d8342c', [N[0], 0, N[1]], { iki: true }); }
    // kale: 7,32 × 2,44 m, file arkada
    const g = s * SA, ar = s * (SA + 1.9), k = 3.66; for (const b of [-k, k]) { cubuk(S, w3(g, b), w3(g, b, 2.5), 0.12, '#f4f4f0'); cubuk(S, w3(g, b, 2.44), w3(s * (SA + 0.8), b, 2.44), 0.05, '#e6e6e2', 3); cubuk(S, w3(s * (SA + 0.8), b, 2.44), w3(ar, b, 0.05), 0.05, '#e6e6e2', 3); cubuk(S, w3(g, b, 0.08), w3(ar, b, 0.08), 0.05, '#e6e6e2', 3);
      T.dort([w3(g, b, 0.05), w3(ar, b, 0.05), w3(s * (SA + 0.8), b, 2.44), w3(g, b, 2.44)], '#f4f4f4', [N[0] * b, 0, N[1] * b], { uv: [[0, 0], [3, 0], [1.3, 3.8], [0, 3.8]] }); }
    cubuk(S, w3(g, -k, 2.44), w3(g, k, 2.44), 0.12, '#f4f4f0'); cubuk(S, w3(ar, -k, 0.08), w3(ar, k, 0.08), 0.05, '#e6e6e2', 3); T.dort([w3(s * (SA + 0.8), -k, 2.44), w3(s * (SA + 0.8), k, 2.44), w3(ar, k, 0.05), w3(ar, -k, 0.05)], '#f4f4f4', [U[0] * s, 0.4, U[1] * s], { uv: [[0, 0], [11, 0], [11, 4], [0, 4]] }); T.dort([w3(g, -k, 2.44), w3(g, k, 2.44), w3(s * (SA + 0.8), k, 2.44), w3(s * (SA + 0.8), -k, 2.44)], '#f4f4f4', UST, { uv: [[0, 0], [11, 0], [11, 1.2], [0, 1.2]] });
  }
  halka(S, PIST[0] - 0.03, PIST[0] + 0.05, 0.1, '#e9e7df'); // iç bordür (alçak, beyaz)
  // yedek kulübeleri: kavisli saydam örtü yerine beyaz sırt ve mavi tente; içinde sıra
  for (const s of [-1, 1]) { const a0 = s * 13 - 3.2, a1 = s * 13 + 3.2, b0 = 35.1, b1 = 36.7; for (const a of [a0, a1]) { S.dort([w3(a, b0 + 0.5, 0), w3(a, b1, 0), w3(a, b1, 1.9), w3(a, b0, 2.1)], '#dfe5ea', [U[0] * (a - s * 13), 0, U[1] * (a - s * 13)], { iki: true }); }
    S.dort([w3(a0, b1, 0), w3(a1, b1, 0), w3(a1, b1, 1.9), w3(a0, b1, 1.9)], '#dfe5ea', [N[0], 0, N[1]], { iki: true }); S.dort([w3(a0, b0 - 0.1, 2.12), w3(a1, b0 - 0.1, 2.12), w3(a1, b1 + 0.05, 1.9), w3(a0, b1 + 0.05, 1.9)], '#2f74bd', UST, { iki: true }); kutu(a0 + 0.2, b1 - 0.55, 0.4, a1 - 0.2, b1 - 0.1, 0.48, '#2f74bd', { alt: true }); kutu(a0 + 0.2, b1 - 0.14, 0.48, a1 - 0.2, b1 - 0.1, 0.95, '#2f74bd'); }

  // ===== tribün =====
  { const { a0, a1, b0, b1, sira } = TR, G = 0.88, ON = 1.05, RIH = 0.43, BET = '#b9b4a8', SIVA = '#d9d3c4', b_ = (i) => b0 + 1.5 + i * G, y_ = (i) => ON + i * RIH, tepe = y_(sira);
    kutu(a0, b0, -0.6, a1, b0 + 0.16, ON + 0.75, BET); kutu(a0, b0 + 0.16, -0.6, a1, b0 + 1.5, ON, BET); // ön duvar ve gezinti
    const MERD = [a0 + 0.9, a0 + 13.6, a0 + 21.2, a0 + 31.8, a0 + 39.4, a1 - 0.9], MW = 0.62; // merdiven eksenleri (yarı en 0,62)
    for (let i = 0; i < sira; i++) { const y = y_(i), yy = y_(i + 1), b = b_(i); S.dort([w3(a0, b, y), w3(a1, b, y), w3(a1, b, yy), w3(a0, b, yy)], BET, [-N[0], 0, -N[1]], { ton: 0.86 }); S.dort([w3(a0, b, yy), w3(a1, b, yy), w3(a1, b + G, yy), w3(a0, b + G, yy)], BET, UST);
      for (const m of MERD) { kutu(m - MW, b - G / 2, y, m + MW, b, y + RIH / 2, '#c9c4b6'); CZ.dort([w3(m - MW, b, yy + 0.012), w3(m + MW, b, yy + 0.012), w3(m + MW, b + 0.09, yy + 0.012), w3(m - MW, b + 0.09, yy + 0.012)], '#d9b23a', UST); } }
    // koltuklar: mavi/beyaz bölmeler, ortada protokol (kırmızı)
    const SE = mobil ? 1.0 : 0.5, KO = SE * 0.86, renkler = ['#2f6fb6', '#e8eaec', '#b3302c', '#e8eaec', '#2f6fb6'];
    for (let m = 0; m < 5; m++) { const s0 = MERD[m] + MW + 0.1, s1 = MERD[m + 1] - MW - 0.1, n = Math.floor((s1 - s0) / SE), bas = (s0 + s1) / 2 - (n * SE) / 2; for (let i = 0; i < sira; i++) { const y = y_(i + 1), b = b_(i) + G - 0.36, renk = m !== 2 && (i === 4 || i === 5) ? renkler[(m + 1) % 5 === 2 ? 0 : (m + 1) % 5] : renkler[m];
        for (let k = 0; k < n; k++) { const a = bas + k * SE + (SE - KO) / 2; S.dort([w3(a, b - 0.12, y + 0.4), w3(a + KO, b - 0.12, y + 0.4), w3(a + KO, b + 0.28, y + 0.36), w3(a, b + 0.28, y + 0.36)], renk, UST); S.dort([w3(a, b + 0.28, y + 0.36), w3(a + KO, b + 0.28, y + 0.36), w3(a + KO, b + 0.34, y + 0.74), w3(a, b + 0.34, y + 0.74)], renk, [-N[0], 0.2, -N[1]], { ton: 0.93 }); if (!mobil) S.dort([w3(a, b - 0.12, y + 0.4), w3(a + KO, b - 0.12, y + 0.4), w3(a + KO, b - 0.1, y + 0.02), w3(a, b - 0.1, y + 0.02)], renk, [-N[0], 0, -N[1]], { ton: 0.6 }); } } }
    // arka duvar: sıvalı, altta mavi kuşak, kapı ve pencereler (soyunma odaları); üstte korkuluk
    const DY = tepe + 1.1, yon = [N[0], 0, N[1]]; S.dort([w3(a0, b1, -0.6), w3(a1, b1, -0.6), w3(a1, b1, DY), w3(a0, b1, DY)], SIVA, yon); S.dort([w3(a0, b1 - 0.15, tepe), w3(a1, b1 - 0.15, tepe), w3(a1, b1 - 0.15, DY), w3(a0, b1 - 0.15, DY)], SIVA, [-N[0], 0, -N[1]]); S.dort([w3(a0, b1 - 0.15, DY), w3(a1, b1 - 0.15, DY), w3(a1, b1, DY), w3(a0, b1, DY)], BET, UST);
    const arka = (u0, u1, y0, y1, renk, d = 0.03) => S.dort([w3(u0, b1 + d, y0), w3(u1, b1 + d, y0), w3(u1, b1 + d, y1), w3(u0, b1 + d, y1)], renk, yon); arka(a0, a1, -0.1, 0.9, '#3a78b8', 0.012);
    for (let k = 0; k < 8; k++) { const o = a0 + 6.6 * (k + 0.5); if (k % 3 === 1) { arka(o - 0.95, o + 0.95, 0, 2.35, '#8d9499'); arka(o - 0.85, o - 0.03, 0.02, 2.25, '#33526e', 0.04); arka(o + 0.03, o + 0.85, 0.02, 2.25, '#33526e', 0.04); } else { arka(o - 1.35, o + 1.35, 1.45, 2.65, '#eceae4'); arka(o - 1.27, o - 0.04, 1.53, 2.57, '#39464f', 0.04); arka(o + 0.04, o + 1.27, 1.53, 2.57, '#39464f', 0.04); } arka(o - 1.2, o + 1.2, 3.7, 4.3, '#39464f', 0.02); }
    arka(a0, a1, 3.1, 3.22, BET, 0.05);
    for (const s of [0, 1]) { const a = s ? a1 : a0, y = [U[0] * (s ? 1 : -1), 0, U[1] * (s ? 1 : -1)]; S.dort([w3(a, b0, -0.6), w3(a, b0 + 1.5, -0.6), w3(a, b0 + 1.5, ON + 0.9), w3(a, b0, ON + 0.75)], SIVA, y, { iki: true }); S.dort([w3(a, b0 + 1.5, -0.6), w3(a, b1, -0.6), w3(a, b1, DY), w3(a, b0 + 1.5, ON + 0.9)], SIVA, y, { iki: true }); }
    // çatı: arkadaki direklerden öne uzanan çelik makaslar, mavi oluklu sac
    const [c0, c1] = TR.cat, yOn = 11.1, yAr = 9.4, cy = (b) => yOn + ((yAr - yOn) * (b - c0)) / (c1 - c0), CEL = '#dfe2e3', sac = mobil ? 1.06 : 0.53, nS = Math.round((a1 - a0) / sac);
    for (let i = 0; i < nS; i++) { const u0 = a0 + ((a1 - a0) * i) / nS, u1 = a0 + ((a1 - a0) * (i + 1)) / nS; S.dort([w3(u0, c0, yOn), w3(u1, c0, yOn), w3(u1, c1, yAr), w3(u0, c1, yAr)], '#3f86cf', UST, { ton: i & 1 ? 1 : 0.88 }); }
    S.dort([w3(a0, c0, yOn - 0.06), w3(a1, c0, yOn - 0.06), w3(a1, c1, yAr - 0.06), w3(a0, c1, yAr - 0.06)], '#c9d3da', [0, -1, 0]); for (const b of [c0, c1]) { const y = cy(b); S.dort([w3(a0, b, y - 0.42), w3(a1, b, y - 0.42), w3(a1, b, y + 0.03), w3(a0, b, y + 0.03)], '#2c66a5', b === c0 ? [-N[0], 0, -N[1]] : yon, { iki: true }); }
    for (const a of [a0, a1]) S.dort([w3(a, c0, yOn - 0.42), w3(a, c1, yAr - 0.42), w3(a, c1, yAr + 0.03), w3(a, c0, yOn + 0.03)], '#2c66a5', [U[0] * a, 0, U[1] * a], { iki: true });
    for (let k = 0; k <= 8; k++) { const a = a0 + 0.35 + ((a1 - a0 - 0.7) * k) / 8, bd = b1 - 0.45, alt = (b) => cy(b) - 0.55 - 1.15 * Math.max(0, (b - c0) / (c1 - c0)); cubuk(S, w3(a, bd, tepe - 0.3), w3(a, bd, cy(bd) - 0.1), 0.26, CEL); cubuk(S, w3(a, c0 + 0.3, cy(c0) - 0.14), w3(a, c1 - 0.3, cy(c1) - 0.14), 0.14, CEL); cubuk(S, w3(a, c0 + 0.3, alt(c0) + 0.12), w3(a, bd, alt(bd)), 0.12, CEL); if (!mobil) for (let j = 0; j < 7; j++) { const p = c0 + 0.5 + j * 1.6, q = p + 0.8; cubuk(S, w3(a, p, cy(p) - 0.14), w3(a, q, alt(q)), 0.06, CEL, 3); cubuk(S, w3(a, q, alt(q)), w3(a, q + 0.8, cy(q + 0.8) - 0.14), 0.06, CEL, 3); } }
    for (const b of [c0 + 1.5, c0 + 5, c0 + 8.5]) cubuk(S, w3(a0, b, cy(b) - 0.1), w3(a1, b, cy(b) - 0.1), 0.1, CEL, 3);
    for (let k = 0; k < 4; k++) { const a = a0 + 6.6 + 13.25 * k; I.dort([w3(a - 0.9, c0 + 4, cy(c0 + 4) - 0.2), w3(a + 0.9, c0 + 4, cy(c0 + 4) - 0.2), w3(a + 0.9, c0 + 4.25, cy(c0 + 4) - 0.22), w3(a - 0.9, c0 + 4.25, cy(c0 + 4) - 0.22)], '#fff4dc', [0, -1, 0]); }
    // ön korkuluk
    for (let a = a0; a <= a1 + 0.01; a += 2.65) cubuk(S, w3(a, b0 + 0.08, ON + 0.7), w3(a, b0 + 0.08, ON + 1.15), 0.05, '#e4e6e7', 3); cubuk(S, w3(a0, b0 + 0.08, ON + 1.15), w3(a1, b0 + 0.08, ON + 1.15), 0.06, '#e4e6e7');
    // güneydeki küçük çelik basamaklı tribün (uyduda üç koyu sıra)
    for (let i = 0; i < 4; i++) { kutu(38.5, 47.2 + i * 0.75, 0.38 + i * 0.4, 50.5, 47.55 + i * 0.75, 0.44 + i * 0.4, '#8d969c', { alt: true }); for (const a of [39, 44.5, 50]) cubuk(S, w3(a, 47.4 + i * 0.75, -0.2), w3(a, 47.4 + i * 0.75, 0.4 + i * 0.4), 0.06, '#7b8389', 3); }
  }
  { const am = (TR.a0 + TR.a1) / 2, b = TR.b1 + 0.1; B.dort([w3(am - 6, b, 4.5), w3(am + 6, b, 4.5), w3(am + 6, b, 6), w3(am - 6, b, 6)], '#ffffff', [N[0], 0, N[1]], { uv: [[0, 0.505], [1, 0.505], [1, 0.995], [0, 0.995]] }); } // arkadan bakana soldan sağa

  // ===== tel çitler =====
  const tel = []; const cit = (p, h, { renk = '#4f6b57', ara = 3, engel = true, alt = null } = {}) => { for (let k = 1; k < p.length; k++) { const A = p[k - 1], B = p[k], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / ara)), nr = [-(B[1] - A[1]) / L, 0, (B[0] - A[0]) / L]; if (engel) tel.push([A[0], A[1], B[0], B[1]]);
    for (let i = 0; i < n; i++) { const a = [A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n], b = [A[0] + ((B[0] - A[0]) * (i + 1)) / n, A[1] + ((B[1] - A[1]) * (i + 1)) / n], u0 = (L * i) / n / 0.64, u1 = (L * (i + 1)) / n / 0.64; T.dort([d3(a), d3(b), d3(b, h), d3(a, h)], renk, nr, { uv: [[u0, 0], [u1, 0], [u1, h / 0.64], [u0, h / 0.64]] }); cubuk(S, d3(a, -0.2), d3(a, h + 0.05), 0.07, renk, 3); if (i === n - 1) cubuk(S, d3(b, -0.2), d3(b, h + 0.05), 0.07, renk, 3); cubuk(S, d3(a, h), d3(b, h), 0.05, renk, 3); if (alt) S.dort([d3(a, -0.3), d3(b, -0.3), d3(b, alt), d3(a, alt)], '#aca698', nr, { iki: true }); } } };
  { // pistin çevresi: tribün önü alçak korkuluk, iki yanında ve kuzeyde/güneyde birer kapı boşluğu
    const R = PIST[1] + 1.35, n = cevre.length, P = Array.from({ length: n + 1 }, (_, i) => oval(R, i)), acik = ([a, b]) => (b > 30 && Math.abs(a - 33.5) < 3) || (b > 30 && Math.abs(a + 32) < 3); let yol = [];
    const bit = () => { if (yol.length > 1) cit(yol.map((q) => dunya(...q)), 1.25, { renk: '#d9dcd8', ara: 2.6 }); yol = []; };
    for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 2.5)); for (let k = 0; k < m; k++) { const r = [p[0] + ((q[0] - p[0]) * k) / m, p[1] + ((q[1] - p[1]) * k) / m]; if (acik(r)) { bit(); continue; } const s = yol.length > 1 ? yol.at(-1) : null, t = yol.length > 1 ? yol.at(-2) : null; if (s && Math.abs((s[0] - t[0]) * (r[1] - s[1]) - (s[1] - t[1]) * (r[0] - s[0])) < 1e-6) yol[yol.length - 1] = r; else yol.push(r); } } yol.push(P[n]); bit(); }

  // ===== kortlar =====
  const kose = (k, s, t) => [0, 1].map((e) => (k[0][e] * (1 - s) + k[1][e] * s) * (1 - t) + (k[3][e] * (1 - s) + k[2][e] * s) * t);
  const cizgiC = (k, s0, t0, s1, t1, g = 0.07, renk = CIZGI) => serit(CZ, kose(k, s0, t0), kose(k, s1, t1), g, HC + 0.005, renk, 5);
  const kapili = (k, h, renk, kenar = 0) => { const [A, B, C, D] = k.map((_, i) => k[(i + kenar) % 4]), o = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], g = 1.7 / Math.hypot(B[0] - A[0], B[1] - A[1]); cit([o(A, B, 0.52 + g), B, C, D, A, o(A, B, 0.52 - g)], h, { renk }); }; // kenar: kapının açıldığı kenar
  const cevreYama = ({ ic, dis }, renk) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; yama(Z, [dis[i], dis[j], ic[j], ic[i]], HZ - 0.012, renk); } }; // kortun çevresi halka: üst üste iki yüzey arazinin kıvrımında birbirinin içinden çıkıyordu
  for (const k of TENIS) { const { ic, dis } = k; cevreYama(k, '#5f8d74'); yama(Z, ic, HZ + 0.004, '#c0604a'); // ic: 0→1 kısa kenar (10,97 m'ye yakın), 0→3 uzun kenar
    for (const t of [0, 1]) cizgiC(ic, 0, t, 1, t); for (const s of [0, 1, 0.125, 0.875]) cizgiC(ic, s, 0, s, 1); for (const t of [0.23, 0.77]) cizgiC(ic, 0.125, t, 0.875, t); cizgiC(ic, 0.5, 0.23, 0.5, 0.77);
    const p = kose(ic, -0.08, 0.5), q = kose(ic, 1.08, 0.5); for (const w of [p, q]) cubuk(S, d3(w), d3(w, 1.1), 0.08, '#2e4a3c'); T.dort([d3(p, 0.08), d3(q, 0.08), d3(q, 1.0), d3(p, 1.0)], '#2b2f2d', [q[1] - p[1], 0, p[0] - q[0]], { uv: [[0, 0], [30, 0], [30, 3], [0, 3]] }); S.dort([d3(p, 0.98), d3(q, 0.98), d3(q, 1.06), d3(p, 1.06)], '#f2f2ee', [q[1] - p[1], 0, p[0] - q[0]], { iki: true }); kapili(dis, 3.4, '#3f6b52', k === TENIS[1] ? 3 : 0); } // ikinci kortun kapısı taş yola: ilk kenarı öbür kortun çitine 1 m, araya girilmiyor
  for (const { ic, dis } of VOLEY) { cevreYama({ ic, dis }, '#557f69'); yama(Z, ic, HZ + 0.004, '#c4654c'); for (const s of [0, 1, 0.5, 1 / 3, 2 / 3]) cizgiC(ic, s, 0, s, 1); for (const t of [0, 1]) cizgiC(ic, 0, t, 1, t);
    const p = kose(ic, 0.5, -0.07), q = kose(ic, 0.5, 1.07); for (const w of [p, q]) cubuk(S, d3(w), d3(w, 2.5), 0.09, '#3a5f96'); T.dort([d3(p, 1.43), d3(q, 1.43), d3(q, 2.38), d3(p, 2.38)], '#f0f0ec', [q[1] - p[1], 0, p[0] - q[0]], { uv: [[0, 0], [16, 0], [16, 1.6], [0, 1.6]] }); S.dort([d3(p, 2.36), d3(q, 2.36), d3(q, 2.43), d3(p, 2.43)], '#f2f2ee', [q[1] - p[1], 0, p[0] - q[0]], { iki: true }); kapili(dis, 3, '#3f6b52'); }
  yama(Z, KUM, HZ - 0.01, '#c9b388', 5); { const p = kose(KUM, -0.02, 0.5), q = kose(KUM, 1.02, 0.5); for (const w of [p, q]) cubuk(S, d3(w), d3(w, 2.5), 0.1, '#7d6a4b'); T.dort([d3(p, 1.43), d3(q, 1.43), d3(q, 2.4), d3(p, 2.4)], '#f0ead6', [q[1] - p[1], 0, p[0] - q[0]], { uv: [[0, 0], [26, 0], [26, 1.6], [0, 1.6]] }); }
  for (const [g, p] of TASYOL) for (let i = 1; i < p.length; i++) serit(Z, p[i - 1], p[i], g, HZ - 0.008, '#c3b69c', 3);

  // ===== halı saha: yeşil zemin, kemerli çelik iskelet üstünde file =====
  { yama(Z, HALI, HZ, '#3b6a44', 7); const L0 = 0.045, L1 = 0.955, W0 = 0.08, W1 = 0.92; for (const t of [W0, W1]) cizgiC(HALI, L0, t, L1, t, 0.1); for (const s of [L0, 0.5, L1]) cizgiC(HALI, s, W0, s, W1, 0.1); for (const [s, yo] of [[L0, 1], [L1, -1]]) { const s1 = s + yo * 0.125; cizgiC(HALI, s1, 0.27, s1, 0.73, 0.1); for (const t of [0.27, 0.73]) cizgiC(HALI, s, t, s1, t, 0.1); const p = kose(HALI, s, 0.44), q = kose(HALI, s, 0.56); for (const w of [p, q]) cubuk(S, d3(w), d3(w, 2), 0.1, '#f2f2ee'); cubuk(S, d3(p, 2), d3(q, 2), 0.1, '#f2f2ee'); }
    { const m = kose(HALI, 0.5, 0.5), n = 20; for (let i = 0; i < n; i++) { const t0 = (2 * Math.PI * i) / n, t1 = (2 * Math.PI * (i + 1)) / n; serit(CZ, [m[0] + Math.cos(t0) * 3, m[1] + Math.sin(t0) * 3], [m[0] + Math.cos(t1) * 3, m[1] + Math.sin(t1) * 3], 0.1, HC + 0.005, CIZGI); } }
    const KEM = mobil ? 7 : 12, DIL = mobil ? 8 : 12, YUK = 6.6, OMUZ = 2.6, CEL = '#8b979c', nk = (s, j) => { const f = (Math.PI * j) / DIL, t = 0.5 - 0.5 * Math.cos(f) * 1.0, [x, z] = kose(HALI, s, t); return [x, Y(x, z) + (j === 0 || j === DIL ? 0 : OMUZ + (YUK - OMUZ) * Math.sin(f)), z]; }, yn = (s, j) => (j === 0 || j === DIL ? (() => { const [x, z] = kose(HALI, s, j ? 1 : 0); return [x, Y(x, z) + OMUZ, z]; })() : nk(s, j));
    for (let i = 0; i <= KEM; i++) { const s = i / KEM; for (const j of [0, DIL]) cubuk(S, nk(s, j), yn(s, j), 0.12, CEL, 3); for (let j = 0; j < DIL; j++) { cubuk(S, yn(s, j), yn(s, j + 1), 0.1, CEL, 3);
        if (i < KEM) T.dort([yn(s, j), yn((i + 1) / KEM, j), yn((i + 1) / KEM, j + 1), yn(s, j + 1)], '#5d6e63', UST, { uv: [[i * 5, j * 2.4], [i * 5 + 5, j * 2.4], [i * 5 + 5, j * 2.4 + 2.4], [i * 5, j * 2.4 + 2.4]] }); } }
    for (let j = 0; j <= DIL; j += 2) for (let i = 0; i < KEM; i++) cubuk(S, yn(i / KEM, j), yn((i + 1) / KEM, j), 0.07, CEL, 3);
    const [A, B, C, D] = HALI, o = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; cit([o(D, A, 0.55), A, B, C, D, o(D, A, 0.4)], OMUZ, { renk: '#48604f', ara: 4, alt: 0.4 });
    for (const [s, t] of [[0.14, -0.04], [0.5, -0.04], [0.86, -0.04], [0.14, 1.04], [0.5, 1.04], [0.86, 1.04]]) { const p = kose(HALI, s, t), i = kose(HALI, s, t < 0.5 ? 0.1 : 0.9), L = Math.hypot(i[0] - p[0], i[1] - p[1]), dx = (i[0] - p[0]) / L, dzz = (i[1] - p[1]) / L; cubuk(S, d3(p, -0.3), d3(p, 8.6), 0.16, '#a9afb1'); const k = [p[0] + dx * 0.5, p[1] + dzz * 0.5], y = Y(...p) + 8.5, e = [-dzz * 0.42, dx * 0.42]; const q = [[k[0] - e[0], y + 0.18, k[1] - e[1]], [k[0] + e[0], y + 0.18, k[1] + e[1]], [k[0] + e[0] - dx * 0.35, y - 0.2, k[1] + e[1] - dzz * 0.35], [k[0] - e[0] - dx * 0.35, y - 0.2, k[1] - e[1] - dzz * 0.35]]; S.dort(q.map((v) => [v[0] - dx * 0.06, v[1] + 0.06, v[2] - dzz * 0.06]), '#6f777a', [-dx, 0.8, -dzz]); I.dort(q, '#fff6e2', [dx, -0.9, dzz]); }
  }
  // bayrak direkleri (tribünün kuzey ucu)
  { const a = -31, b = 56, H = 10; cubuk(S, w3(a, b, -0.3), w3(a, b, H), 0.11, '#e3e5e6'); const n = 8, bx = (t) => { const d = Math.sin(t * 5.2) * 0.16 * t; return [a - t * 2.7, b + d, H - 0.15 - t * t * 0.25]; };
    for (let i = 0; i < n; i++) { const [p0, q0, r0] = bx(i / n), [p1, q1, r1] = bx((i + 1) / n), u = (t) => (t * 191) / 1024; B.dort([w3(p0, q0, r0 - 1.8), w3(p1, q1, r1 - 1.8), w3(p1, q1, r1), w3(p0, q0, r0)], '#ffffff', [N[0], 0, N[1]], { iki: true, uv: [[u(i / n), 0.005], [u((i + 1) / n), 0.005], [u((i + 1) / n), 0.495], [u(i / n), 0.495]] }); } }

  // ===== malzemeler =====
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshLambertMaterial(o), puruz = puruzDoku(), telT = telDoku();
  const zm = mal({ vertexColors: true, map: puruz, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 }), cm = mal({ vertexColors: true, map: puruz, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 }), sm = mal({ vertexColors: true, map: puruz });
  const tm = new THREE.MeshLambertMaterial({ vertexColors: true, map: telT, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 }), im = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#fff0cf', emissiveIntensity: 0.05, roughness: 0.4, side: THREE.DoubleSide });
  const ym = new THREE.MeshStandardMaterial({ vertexColors: true, map: yaziDoku(), roughness: 0.65, emissive: '#ffffff', emissiveIntensity: 0 }); ym.emissiveMap = ym.map;
  const mz = Z.ag(zm, 'stadyum_zemin'), mc = CZ.ag(cm, 'stadyum_cizgi'), ms = S.ag(sm, 'stadyum_yapi'), mt = T.ag(tm, 'stadyum_tel'), mi = I.ag(im, 'stadyum_isik'), mb = B.ag(ym, 'stadyum_yazi');
  for (const m of [mz, mc, ms, mt, mi, mb]) { m.receiveShadow = true; m.castShadow = m === ms; m.material.userData.outlineParameters = { visible: false }; grup.add(m); } mt.receiveShadow = false; mt.renderOrder = 2;
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // araç ve yaya tel çitten geçmez
  const H = 8, kova = new Map(); for (const [ax, az, bx, bz] of tel) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; for (const ox of [-0.5, 0.5]) for (const oz of [-0.5, 0.5]) { const k = Math.floor((x + ox) / H) * 65536 + Math.floor((z + oz) / H); let l = kova.get(k); if (!l) kova.set(k, (l = new Set())); l.add([ax, az, bx, bz].join()); } } } for (const [k, l] of kova) kova.set(k, [...l].flatMap((s) => s.split(',').map(Number)));
  const eskiE = zemin.engelMi; zemin.engelMi = (x, z) => { if (Math.abs(x - M[0]) < 140 && Math.abs(z - M[1]) < 150) { const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l) for (let i = 0; i < l.length; i += 4) { const dx = l[i + 2] - l[i], dz2 = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz2) / (dx * dx + dz2 * dz2 || 1))); if (Math.hypot(x - l[i] - t * dx, z - l[i + 1] - t * dz2) < 0.22) return true; } } return eskiE ? eskiE(x, z) : false; };
  let sonG = -1; const guncelle = (gece = 0) => { const g = Math.round(gece * 20) / 20; if (g === sonG) return; sonG = g; im.emissiveIntensity = 0.05 + g * 2.6; ym.emissiveIntensity = g * 0.5; };
  return { grup, guncelle, tel, sayi: { cizim: 6, ucgen: Math.round([Z, CZ, S, T, I, B].reduce((t, g) => t + g.i.length / 3, 0)) } };
}
