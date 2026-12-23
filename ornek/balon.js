// Sıcak hava balonu (kodla, gerçek ölçek: ~18 m çap, ~25 m yükseklik) ve kalkış alanı.
//   Zarf: 24 dilim, dilimler dikiş bantları arasında şişkin; desenler dokuda (Ağrı Dağı silueti, kilim, sarmal, zikzak); kumaş ışığı geçirir, brülör yanınca içten aydınlanır.
//   Sepet: örme hasır, deri kenarlık, dört tüp, kılıflı direkler, bobinli çift brülör, taşıyıcı halatlar. Alev: üç katlı, saydam, titrek; ek ışık kaynağı yok.
//   Alan: kireçle çizilmiş kalkış daireleri, yatırılıp şişirilen ikinci balon ve pervanesi, karşılama çadırı, tüy bayraklar, tüp sehpası, römork, rüzgâr tulumu.
// Bütçe: oyuncu balonu 3 çizim (+1 alev), süs balonu 2 (+1), alan 7.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Parca, GOZ, smo, rastgele } from './gezi-parca.js';

export const BALON_ALANI = { x: -2400, z: -2200, ad: 'Balon Kalkış Alanı' };
// [ana, açık, vurgu, koyu, desen]
const PALETLER = [
  ['#c42a20', '#f6eedd', '#f0b02c', '#17324f', 'dag'], ['#12727a', '#f4ede0', '#f08a2c', '#1d2f4b', 'zikzak'], ['#a81f3c', '#ffd24a', '#f4ecdc', '#24563a', 'kilim'],
  ['#1f5f9e', '#f8f1e2', '#e2492c', '#f3bb3a', 'sarmal'], ['#7b2a5c', '#f2a52f', '#f6ecdd', '#23566a', 'gunes'],
];
const PROFIL = [[1.62, 4.35], [1.95, 4.9], [2.62, 5.9], [3.62, 7.25], [4.85, 8.9], [6.15, 10.8], [7.35, 12.8], [8.3, 14.8], [8.86, 16.7], [9.0, 18.3], [8.72, 20.0], [7.98, 21.6], [6.8, 23.0], [5.2, 24.15], [3.35, 24.95], [1.6, 25.35], [0.02, 25.45]];
const DILIM = 24;

function profilAl(n) { // eşit yay aralıklı, yumuşatılmış profil: [yarıçap, y, yay oranı]
  const e = new THREE.CatmullRomCurve3(PROFIL.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal'), P = e.getSpacedPoints(n - 1); return P.map((p, i) => [Math.max(0.02, p.x), p.y, i / (n - 1)]);
}

// ---- zarf dokusu: yatay = çevre (24 dilim), dikey = ağızdan tepeye ----
const zarfDokulari = new Map();
function zarfDoku(idx) {
  if (zarfDokulari.has(idx)) return zarfDokulari.get(idx);
  const [ana, acik, vurgu, koyu, desen] = PALETLER[idx], W = AYAR.mobil ? 768 : 1536, H = AYAR.mobil ? 512 : 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const q = cv.getContext('2d'), k = W / 1536; q.scale(k, k);
  const G = 1536, Y = 1024, D = G / DILIM, kut = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); }, yol = (c, P) => { q.fillStyle = c; q.beginPath(); P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); }, vy = (v) => Y * (1 - v); // v: 0 ağız, 1 tepe
  if (desen === 'dag') { // kırmızı gök, sarı güneş, karlı Büyük ve Küçük Ağrı kuşağı, dilimli tepe
    kut(ana, 0, 0, G, Y); for (let i = 0; i < DILIM; i += 2) kut(vurgu, i * D, 0, D, vy(0.8)); for (let i = 0; i < DILIM; i++) kut(i % 2 ? koyu : acik, i * D, vy(0.17), D, Y); kut(acik, 0, vy(0.83), G, 12); kut(acik, 0, vy(0.785), G, 7);
    for (const o of [0, G / 2]) {
      const kx = (t) => o + t * (G / 2), c = kx(0.4); q.fillStyle = vurgu; q.beginPath(); q.arc(kx(0.79), vy(0.665), 58, 0, 7); q.fill();
      yol(koyu, [[kx(0), vy(0.3)], [kx(0), vy(0.42)], [kx(0.1), vy(0.46)], [kx(0.22), vy(0.56)], [kx(0.31), vy(0.645)], [kx(0.36), vy(0.7)], [c, vy(0.712)], [kx(0.44), vy(0.69)], [kx(0.5), vy(0.62)], [kx(0.6), vy(0.53)], [kx(0.68), vy(0.485)], [kx(0.75), vy(0.55)], [kx(0.775), vy(0.572)], [kx(0.8), vy(0.555)], [kx(0.88), vy(0.47)], [kx(1), vy(0.42)], [kx(1), vy(0.3)]]);
      yol(acik, [[kx(0.262), vy(0.6)], [kx(0.31), vy(0.645)], [kx(0.36), vy(0.7)], [c, vy(0.712)], [kx(0.44), vy(0.69)], [kx(0.512), vy(0.61)], [kx(0.487), vy(0.592)], [kx(0.47), vy(0.622)], [kx(0.446), vy(0.575)], [kx(0.42), vy(0.628)], [kx(0.395), vy(0.56)], [kx(0.366), vy(0.625)], [kx(0.335), vy(0.58)], [kx(0.31), vy(0.612)], [kx(0.288), vy(0.588)]]);
      yol(acik, [[kx(0.757), vy(0.556)], [kx(0.775), vy(0.572)], [kx(0.8), vy(0.555)], [kx(0.79), vy(0.54)], [kx(0.777), vy(0.553)], [kx(0.766), vy(0.538)]]);
      kut(acik, kx(0), vy(0.365), G / 2, 66); kut(ana, kx(0), vy(0.355), G / 2, 46); q.fillStyle = acik; q.font = `800 62px "Barlow C", "Arial Narrow", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; [...'AĞRI DAĞI'].forEach((h, i) => q.fillText(h, o + (i + 0.5) * D, vy(0.33) + 3)); // her harf bir dilimin ortasında: dikişe gelip bozulmaz
    }
  } else if (desen === 'zikzak') { kut(ana, 0, 0, G, Y); for (let s = 0; s < 9; s++) { const v = 0.2 + s * 0.073, P = [], h = 0.046, c = [acik, vurgu, koyu][s % 3]; for (let i = 0; i <= DILIM; i++) P.push([i * D, vy(v + (i % 2 ? 0.05 : 0))]); for (let i = DILIM; i >= 0; i--) P.push([i * D, vy(v - h + (i % 2 ? 0.05 : 0))]); yol(c, P); } for (let i = 0; i < DILIM; i++) kut(i % 2 ? koyu : vurgu, i * D, vy(0.12), D, Y); }
  else if (desen === 'kilim') { kut(ana, 0, 0, G, Y); const bak = (x, y, R, L) => L.forEach((c, i) => { const n = R - i * 13; q.fillStyle = c; for (let t = -n; t <= n; t += 13) q.fillRect(x - (n - Math.abs(t)) * 0.62 - 6, y + t, (n - Math.abs(t)) * 1.24 + 12, 13); }); for (const v of [0.19, 0.8]) { kut(koyu, 0, vy(v) - 26, G, 52); for (let i = 0; i < DILIM * 2; i++) yol(acik, [[i * D / 2, vy(v) + 18], [i * D / 2 + D / 4, vy(v) - 18], [i * D / 2 + D / 2, vy(v) + 18]]); } for (let i = 0; i < DILIM / 2; i++) { bak((i + 0.5) * D * 2, vy(0.5), 91, [acik, koyu, vurgu, ana, acik]); bak(i * D * 2, vy(0.67), 52, [vurgu, koyu, acik]); bak(i * D * 2, vy(0.33), 52, [acik, koyu, vurgu]); } bak(G, vy(0.67), 52, [vurgu, koyu, acik]); bak(G, vy(0.33), 52, [acik, koyu, vurgu]); for (let i = 0; i < DILIM; i++) kut(i % 2 ? vurgu : koyu, i * D, 0, D, vy(0.86)); }
  else if (desen === 'sarmal') { const R = [ana, acik, vurgu, koyu]; for (let i = 0; i < DILIM; i++) for (let y = 0; y < 32; y++) kut(R[((i + Math.floor(y / 2.7)) % 4 + 4) % 4], i * D, y * 32, D + 1, 33); }
  else { kut(koyu, 0, 0, G, Y); for (let i = 0; i < DILIM; i++) { const x = i * D, c = [ana, vurgu, acik][i % 3]; yol(c, [[x, vy(0.05)], [x + D, vy(0.05)], [x + D, vy(0.62 + (i % 2) * 0.12)], [x + D / 2, vy(0.72 + (i % 2) * 0.12)], [x, vy(0.62 + (i % 2) * 0.12)]]); } kut(vurgu, 0, 0, G, vy(0.9)); }
  kut('#2a2624', 0, vy(0.022), G, Y); // ağızdaki yanmaz kumaş kuşak
  // kumaş: yatay panel dikişi, dilim bandı, hafif solma
  for (let y = 0; y < Y; y += 42) kut('rgba(10,10,20,0.16)', 0, y, G, 1.6); for (let i = 0; i <= DILIM; i++) { kut('rgba(12,10,16,0.34)', i * D - 2, 0, 4, Y); kut('rgba(255,255,255,0.12)', i * D + 2, 0, 1.6, Y); } const r = rastgele(idx + 3); for (let i = 0; i < 260; i++) { const x = r() * G, w = 6 + r() * 26, y = r() * Y, h = 40 + r() * 220; kut(`rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.035})`, x, y, w, h); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; if (desen === 'dag') t.offset.x = 2 / DILIM - 0.25; /* tam dilim: harfler ve şeritler kumaş dikişine gelmesin */ t.anisotropy = AYAR.mobil ? 2 : 8; zarfDokulari.set(idx, t); return t;
}
function zarfMalzemesi(idx) { // kumaş: iki yüzlü, güneşi biraz geçirir (kendi renginden yayım); brülörle artar
  const d = zarfDoku(idx), oz = { map: d, side: THREE.DoubleSide, vertexColors: true }, m = AYAR.malzeme?.('araba', oz, THREE) ?? new THREE.MeshLambertMaterial(oz); if (m.isMeshStandardMaterial) { m.roughness = 0.58; m.metalness = 0; } m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = d; m.emissiveIntensity = 0.1; return m;
}

// ---- zarf geometrisi: dilimler bantlar arasında şişer; köşe rengi alttan gölge ve dikiş çukuru taşır ----
export function zarfGeometrisi(kalite, egri = null) { // kalite 2 yakın, 1 telefon, 0 uzak; egri(p, u, v): şişerken yatan zarf için biçim
  const halka = [12, 18, 34][kalite], ara = [1, 2, 5][kalite], n = DILIM * ara, P = profilAl(halka), K = [], N = [], C = [], U = [], I = [], sis = (v) => 0.035 + 0.06 * Math.sin(Math.PI * Math.min(1, v * 1.02));
  const nokta = (u, v, i) => { const [r, y] = P[i], a = u * Math.PI * 2, f = (u * DILIM) % 1, s = r * (1 + sis(v) * (Math.pow(Math.sin(Math.PI * f), 0.8) - 0.45) * (ara > 1 ? 1 : 0)), p = [Math.sin(a) * s, y, Math.cos(a) * s]; return egri ? egri(p, u, v) : p; };
  for (let i = 0; i < halka; i++) for (let j = 0; j <= n; j++) { const u = j / n, v = P[i][2], p = nokta(u, v, i), f = (u * DILIM) % 1, dik = ara > 1 ? 0.84 + 0.16 * Math.pow(Math.sin(Math.PI * f), 0.5) : 1, g = dik * (0.82 + 0.18 * smo(0, 0.45, v)); K.push(...p); C.push(g, g, g); U.push(u, v); N.push(0, 0, 0); }
  const id = (i, j) => i * (n + 1) + j; for (let i = 0; i < halka - 1; i++) for (let j = 0; j < n; j++) I.push(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i + 1, j));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const nn = g.attributes.normal; for (let i = 0; i < halka; i++) { const a = id(i, 0), b = id(i, n), x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); } // dikiş izi olmasın
  g.computeBoundingSphere(); return g;
}

// ---- sepet, brülör, halatlar ----
const kose = (t, w, d, r) => { // yuvarlak köşeli dikdörtgen çevresi (t 0..1) → [x, z]
  const a = w / 2 - r, b = d / 2 - r, L = [2 * b, (Math.PI * r) / 2, 2 * a, (Math.PI * r) / 2, 2 * b, (Math.PI * r) / 2, 2 * a, (Math.PI * r) / 2], T = L.reduce((x, y) => x + y, 0); let s = ((t % 1) + 1) % 1 * T, i = 0; while (s > L[i] && i < 7) { s -= L[i]; i++; } const f = s / L[i], q = (cx, cz, a0) => [cx + Math.cos(a0 + (f * Math.PI) / 2) * r, cz + Math.sin(a0 + (f * Math.PI) / 2) * r];
  return i === 0 ? [w / 2, -b + 2 * b * f] : i === 1 ? q(a, b, 0) : i === 2 ? [a - 2 * a * f, d / 2] : i === 3 ? q(-a, b, Math.PI / 2) : i === 4 ? [-w / 2, b - 2 * b * f] : i === 5 ? q(-a, -b, Math.PI) : i === 6 ? [-a + 2 * a * f, -d / 2] : q(a, -b, Math.PI * 1.5);
};
export function sepetParcalari(p, { sade = false, renk = '#c42a20' } = {}) {
  const W = 1.95, D = 1.6, H = 1.14, n = sade ? 12 : 40, cev = (y, ek, s = n) => Array.from({ length: s + 1 }, (_, i) => { const [x, z] = kose(i / s, W + ek, D + ek, 0.2); return [x, y, z]; }), sis = (v) => 0.07 * Math.sin(Math.PI * v) + 0.05 * v;
  p.yuzey(sade ? 2 : 7, n + 1, (i, j, u, v) => { const [x, z] = kose(u, W + sis(v), D + sis(v), 0.2); return { p: [x, 0.05 + H * v, z], u, v, c: v < 0.12 ? '#6d4a26' : '#b98a52' }; }, { g: GOZ.hasir, kapali: true, ters: true, kat: [10, 2] });
  if (!sade) p.yuzey(3, n + 1, (i, j, u, v) => { const [x, z] = kose(u, W - 0.11, D - 0.11, 0.17); return { p: [x, 0.09 + (H - 0.06) * v, z], u, v, c: '#8f6a3e' }; }, { g: GOZ.hasir, kapali: true, kat: [10, 2] });
  p.kutu(0, 0.075, 0, W - 0.1, 0.05, D - 0.1, '#6b4a28', GOZ.tahta); for (const x of [-0.6, 0, 0.6]) p.kutu(x, 0.02, 0, 0.09, 0.06, D * 0.96, '#3d2a18');
  p.boru(cev(0.05 + H, 0.045), sade ? 0.06 : 0.056, '#5a2d18', { seg: sade ? 4 : 9, g: GOZ.deri, kapak: false }); if (sade) return p;
  p.boru(cev(0.1, 0.03), 0.045, '#4a2614', { seg: 6, g: GOZ.deri, kapak: false });
  for (const s of [1, -1]) for (const y of [0.36, 0.72]) { p.kutu(s * 0.4, y, D / 2 + 0.055, 0.25, 0.12, 0.05, '#1d130b', GOZ.duz, { pah: 0.02 }); p.boru([[s * 0.4 - 0.15, y + 0.075, D / 2 + 0.075], [s * 0.4, y + 0.08, D / 2 + 0.085], [s * 0.4 + 0.15, y + 0.075, D / 2 + 0.075]], 0.018, '#5a2d18', { seg: 5, g: GOZ.deri }); } // basamak delikleri
  for (const [x, z, a] of [[-1, 0.35, 0], [-1, -0.35, 0], [1, 0.35, 0], [1, -0.35, 0]]) p.boru([0, 1, 2, 3, 4, 5, 6].map((i) => { const f = (i / 6) * Math.PI; return [x * (W / 2 + 0.05 + 0.05 * Math.sin(f)), 0.78 - 0.07 * Math.sin(f), z + 0.1 * Math.cos(f)]; }), 0.012, '#d8c69a', { seg: 5, g: GOZ.ip }); // ip kulplar
  for (const [x, z] of [[-0.72, -0.55], [0.72, -0.55], [-0.72, 0.55], [0.72, 0.55]]) { // gaz tüpleri
    p.boru([[x, 0.1, z], [x, 0.14, z], [x, 0.78, z], [x, 0.86, z], [x, 0.9, z]], (t) => [0.12, 0.135, 0.135, 0.1, 0.05][Math.round(t * 4)], '#c9ced3', { seg: 14, g: GOZ.maden }); p.boru([[x, 0.9, z], [x, 0.98, z]], 0.024, '#b08a3a', { seg: 7 }); for (const y of [0.32, 0.66]) p.boru(Array.from({ length: 13 }, (_, i) => [x + Math.cos((i / 12) * 6.283) * 0.138, y, z + Math.sin((i / 12) * 6.283) * 0.138]), 0.014, renk, { seg: 4, g: GOZ.branda, kapak: false, bas: [0.5, 1.6] });
  }
  p.kutu(0.3, 1.02, D / 2 - 0.17, 0.26, 0.2, 0.08, '#17191c', GOZ.duz, { pah: 0.015 }); for (const x of [0.24, 0.36]) p.boru([[x, 1.04, D / 2 - 0.212], [x, 1.04, D / 2 - 0.216]], 0.042, '#eef0ea', { seg: 14 }); // gösterge kutusu
  p.boru([[-0.32, 0.3, -D / 2 + 0.17], [-0.32, 0.62, -D / 2 + 0.17], [-0.32, 0.68, -D / 2 + 0.17]], (t) => (t > 0.9 ? 0.02 : 0.055), '#c4161c', { seg: 10 }); return p;
}
function donatiParcalari(p, renk, sade) { // direkler, brülör çerçevesi, halatlar
  const BY = 2.62, HB = 1.19, ds = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [x, z] of ds) p.boru([[x * 0.86, HB, z * 0.69], [x * 0.8, 1.6, z * 0.64], [x * 0.56, BY, z * 0.46]], sade ? 0.03 : (t) => (t < 0.93 ? 0.045 : 0.024), sade ? '#3a3f45' : renk, { seg: sade ? 4 : 9, g: GOZ.deri });
  const cer = Array.from({ length: (sade ? 8 : 24) + 1 }, (_, i) => { const [x, z] = kose(i / (sade ? 8 : 24), 1.16, 0.96, 0.12); return [x, BY, z]; }); p.boru(cer, 0.026, '#2b2f34', { seg: sade ? 4 : 7, g: GOZ.maden, kapak: false });
  const hal = sade ? 6 : 24; for (let i = 0; i < hal; i++) { const a = ((i + 0.5) / hal) * Math.PI * 2, s = Math.sign(Math.sin(a)) || 1, c = Math.sign(Math.cos(a)) || 1, x = Math.sin(a) * 1.62, z = Math.cos(a) * 1.62; p.boru([[s * 0.57, BY + 0.02, c * 0.47], [x, 4.4, z]], sade ? 0.014 : 0.0075, '#c9c6bd', { seg: 3, kapak: false }); }
  if (sade) { p.kutu(0, BY + 0.16, 0, 0.5, 0.32, 0.26, '#8d9298', GOZ.maden); return p; }
  for (const x of [-0.24, 0.24]) { // çift brülör: gövde, bobin, vana, hortum
    p.boru([[x, BY - 0.08, 0], [x, BY + 0.04, 0], [x, BY + 0.05, 0]], (t) => (t > 0.9 ? 0.13 : 0.075), '#30343a', { seg: 12, g: GOZ.maden }); for (let k = 0; k < 6; k++) p.boru(Array.from({ length: 15 }, (_, i) => [x + Math.cos((i / 14) * 6.283) * (0.15 - k * 0.004), BY + 0.08 + k * 0.05, Math.sin((i / 14) * 6.283) * (0.15 - k * 0.004)]), 0.017, k > 3 ? '#8a6a52' : '#c7cbd0', { seg: 5, g: GOZ.maden, kapak: false });
    p.boru([[x, BY - 0.05, 0], [x + Math.sign(x) * 0.12, BY - 0.12, 0.12]], 0.018, '#c4161c', { seg: 6 }); p.boru([[x, BY - 0.06, 0], [x * 1.6, BY - 0.24, -0.16], [x * 2.05, BY - 0.62, -0.42], [x * 2.75, 1.5, -0.6], [x * 3, 0.99, -0.56]], 0.012, '#17181a', { seg: 5 });
  }
  p.kutu(0, BY, 0, 0.92, 0.035, 0.05, '#2b2f34', GOZ.maden); p.kutu(0, BY, 0, 0.05, 0.035, 0.92, '#2b2f34', GOZ.maden); return p;
}

// ---- alev: döner yüzey, kenarda ve uçta sönen, akan gölgelendirme ----
let alevM = null;
function alevMalzemesi() {
  return (alevM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uG: { value: 1 } },
    vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uG; void main() { vU = uv; vec3 p = position; float s = uv.y * uv.y; p.x += sin(uT * 23.0 + uv.y * 7.0) * 0.09 * s; p.z += cos(uT * 19.0 + uv.y * 6.0) * 0.09 * s; p.y *= mix(0.55, 1.0, uG) * (1.0 + 0.06 * sin(uT * 41.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uG;
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float k = pow(abs(dot(normalize(vN), normalize(vV))), 1.6), y = vU.y, a = k * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.35, 1.0, y + 0.25 * (n(vec2(vU.x * 9.0, y * 5.0 - uT * 6.0)) - 0.5)));
        vec3 c = mix(vec3(0.12, 0.28, 1.0), vec3(1.25, 0.62, 0.13), smoothstep(0.02, 0.2, y)); c = mix(c, vec3(1.05, 0.22, 0.03), smoothstep(0.4, 1.0, y)); gl_FragColor = vec4(c, a * uG * 0.52); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('0.52); #include', '0.52);\n#include') }));
}
let alevG = null;
const alevGeo = () => (alevG ??= new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return new THREE.Vector2(0.09 + 0.24 * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - t * 0.35) - 0.088 * t, t * 2.5); }), 18));

const ortakGeo = new Map();
export function balonOlustur({ paletIdx = 0, sade = false, olcek = 1 } = {}) {
  const idx = paletIdx % PALETLER.length, kalite = sade ? 0 : AYAR.mobil ? 1 : 2, grup = new THREE.Group(); grup.name = 'sicak_hava_balonu';
  const kok = new THREE.Group(); kok.scale.setScalar(olcek); grup.add(kok);
  if (!ortakGeo.has('z' + kalite)) ortakGeo.set('z' + kalite, zarfGeometrisi(kalite));
  const zarfM = zarfMalzemesi(idx), zarf = new THREE.Mesh(ortakGeo.get('z' + kalite), zarfM); zarf.name = 'balon_zarf'; zarf.castShadow = !sade; kok.add(zarf);
  const p = new Parca(), renk = PALETLER[idx][0]; sepetParcalari(p, { sade: sade || AYAR.mobil && false, renk }); donatiParcalari(p, renk, sade);
  if (!sade) { const s = Array.from({ length: 33 }, (_, i) => [Math.sin((i / 32) * 6.283) * 1.63, 4.36, Math.cos((i / 32) * 6.283) * 1.63]); p.boru(s, 0.03, '#1f1c1b', { seg: 5, g: GOZ.branda, kapak: false }); p.boru([[0.35, 25.3, 0], [0.3, 14, 0.1], [0.42, 4.2, 0.1], [0.62, 2.4, 0.3], [0.7, 1.35, 0.35]], 0.008, '#c4161c', { seg: 3, kapak: false }); } // ağız kasnağı, tepe kapağı ipi
  const sepet = p.ag('balon_sepet_donati', { golge: !sade }); kok.add(sepet);
  const alev = new THREE.Group(); alev.position.y = 2.95; alev.visible = false; for (const x of sade ? [0] : [-0.24, 0.24]) { const m = new THREE.Mesh(alevGeo(), alevMalzemesi()); m.position.x = x; m.renderOrder = 5; if (sade) m.scale.setScalar(1.35); alev.add(m); } kok.add(alev);
  let zam = Math.random() * 10, isik = 0;
  function alevGuncelle(yanma, dt = 0.016) {
    zam += dt; const guc = Math.max(0, Math.min(1, yanma)); isik += (guc - isik) * Math.min(1, dt * 10); zarfM.emissiveIntensity = 0.1 + isik * (0.34 + 0.05 * Math.sin(zam * 31)); alev.visible = guc >= 0.02; if (!alev.visible) return;
    const u = alevMalzemesi().uniforms; u.uT.value = zam; u.uG.value = 0.35 + 0.65 * guc; alev.scale.set(0.85 + guc * 0.3, 0.6 + guc * 0.55, 0.85 + guc * 0.3);
  }
  return { grup, alevGuncelle };
}

// ---- kalkış alanı ----
function yaziDokusu() { // karşılama çadırı pankartı + fiyat/hava tahtası
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const q = cv.getContext('2d'), kut = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); }, yaz = (t, x, y, p, c, h = 'center') => { q.fillStyle = c; q.font = `800 ${p}px "Barlow C", "Arial Narrow", sans-serif`; q.textAlign = h; q.textBaseline = 'middle'; q.fillText(t, x, y); };
  kut('#c42a20', 0, 0, 1024, 170); kut('#f0b02c', 0, 150, 1024, 20); q.fillStyle = '#17324f'; q.beginPath(); q.moveTo(20, 150); q.lineTo(120, 70); q.lineTo(152, 40); q.lineTo(182, 48); q.lineTo(250, 110); q.lineTo(300, 150); q.fill(); q.fillStyle = '#f6eedd'; q.beginPath(); q.moveTo(108, 80); q.lineTo(152, 40); q.lineTo(182, 48); q.lineTo(212, 76); q.lineTo(188, 72); q.lineTo(168, 88); q.lineTo(146, 70); q.lineTo(128, 88); q.fill(); yaz('BALON KALKIŞ ALANI', 660, 80, 92, '#fff6e4');
  kut('#20302a', 0, 180, 500, 332); kut('#8a6238', 0, 180, 500, 14); kut('#8a6238', 0, 498, 500, 14); kut('#8a6238', 0, 180, 14, 332); kut('#8a6238', 486, 180, 14, 332); yaz('GÜN DOĞUMU UÇUŞU', 250, 232, 48, '#f6eedd'); ['Uçuştan önce hava kontrolü', 'Kalkışta sepette otur', 'İnişte tutamağı bırakma', 'Brülöre dokunma'].forEach((t, i) => { yaz('•', 48, 296 + i * 50, 40, '#f0b02c'); yaz(t, 76, 296 + i * 50, 36, '#e6e2d4', 'left'); });
  kut('#f6eedd', 512, 180, 512, 332); for (let i = 0; i < 8; i++) kut(i % 2 ? '#c42a20' : '#f6eedd', 512 + i * 64, 180, 64, 332); // çadır eteği şeritleri
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function balonAlaniKur(zemin, malzeme) {
  const grup = new THREE.Group(); grup.name = 'balon_alani'; const { x: cx, z: cz } = BALON_ALANI, Y = (x, z) => zemin.y(cx + x, cz + z), mob = !!AYAR.mobil, r = rastgele(21), p = new Parca(), y0 = Y(0, 0);
  const don = (m) => { m.updateMatrix(); m.matrixAutoUpdate = false; grup.add(m); return m; };
  // 1) kireçle çizilmiş kalkış daireleri: bizim balon, yatan balon, boş yer
  const D = new Parca(), daire = (x, z, R) => { const n = mob ? 40 : 72; for (let i = 0; i < n; i++) { if (r() < 0.07) continue; const a0 = (i / n) * 6.283, a1 = ((i + 0.93) / n) * 6.283, w = 0.09 + r() * 0.05, q = (a, s) => { const X = x + Math.cos(a) * (R + s), Z = z + Math.sin(a) * (R + s); return [cx + X, Y(X, Z) + 0.035, cz + Z]; }, c = new THREE.Color('#e9e7de').multiplyScalar(0.8 + r() * 0.2); D.dortgen(q(a0, -w), q(a1, -w), q(a1, w), q(a0, w), c, GOZ.toprak, [r() * 0.5, 0, 0.5 + r() * 0.5, 1]); } }; daire(0, 0, 7.5); daire(27, -13, 7.5); daire(5, -30, 7.5);
  for (const a of [0, 1.57, 3.14, 4.71]) { const c = Math.cos(a), s = Math.sin(a), q = (l, w) => { const X = c * l - s * w, Z = s * l + c * w; return [cx + X, Y(X, Z) + 0.035, cz + Z]; }; D.dortgen(q(2.4, 0.09), q(3.6, 0.09), q(3.6, -0.09), q(2.4, -0.09), '#e4e2d8', GOZ.toprak); }
  const dm = D.ag('balon_daire', { golge: false }); dm.material = malzeme('bina', { vertexColors: true, map: dm.material.map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); don(dm);
  // 2) yatırılıp şişirilen balon: ağzı pervaneye dönük, altı yere oturur, üstü dalgalı
  const YB = { x: 27, z: -13, yon: 0.5 }, by = Y(YB.x, YB.z), zemB = (x, z) => { const c = Math.cos(YB.yon), s = Math.sin(YB.yon); return Y(YB.x + x * c + z * s, YB.z - x * s + z * c) - by; };
  const yat = zarfGeometrisi(mob ? 0 : 1, (q, u, v) => { const boy = q[1] - 4.35, R = 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)), sal = 0.28 * Math.sin(v * 21 + u * 9) + 0.2 * Math.sin(u * 40 + v * 8), x = q[0] * 0.98, z = boy - 9.5; let y = q[2] * 0.62 * R + sal * smo(0.05, 0.3, v) + 9 * 0.52 * smo(0, 0.4, v) * R + (1 - smo(0, 0.3, v)) * 0.95; const yer = zemB(x, z) + 0.06; if (y < yer + 0.14) y = yer + 0.14 * Math.exp((y - yer - 0.14) * 1.2); return [x, y, z]; });
  const yb = new THREE.Mesh(yat, zarfMalzemesi(3)); yb.name = 'balon_yatan'; yb.position.set(cx + YB.x, by, cz + YB.z); yb.rotation.y = YB.yon; yb.castShadow = yb.receiveShadow = true; don(yb);
  p.yer(cx + YB.x, by, cz + YB.z, YB.yon); const zz = -12.6; // yan yatmış sepet ve iki pervane
  { const q = new Parca(); sepetParcalari(q, { sade: mob, renk: '#1f5f9e' }); donatiParcalari(q, '#1f5f9e', true); p.ekle(q.geometri(), '#ffffff', new THREE.Matrix4().makeTranslation(0, 0, 0), GOZ.duz); p.P.length -= q.P.length; p.N.length -= q.N.length; p.C.length -= q.C.length; p.U.length -= q.U.length; const M = p.dn.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, zemB(0, zz) + 0.84, zz - 0.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1))), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < q.P.length; i += 3) { v.set(q.P[i], q.P[i + 1], q.P[i + 2]); if (v.y > 3.2) v.y = 3.2; v.applyMatrix4(M); p.P.push(v.x, v.y, v.z); v.set(q.N[i], q.N[i + 1], q.N[i + 2]).applyMatrix3(nm).normalize(); p.N.push(v.x, v.y, v.z); p.C.push(q.C[i], q.C[i + 1], q.C[i + 2]); } for (const u of q.U) p.U.push(u); }
  for (const s of [1, -1]) { const X = s * 1.9, Z = zz + 1.6, yy = zemB(X, Z), a = -s * 0.42; const eski = p.dn; p.dn = eski.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(X, yy, Z)); p.boru(Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * 6.283) * 0.55, 0.72 + Math.sin((i / 20) * 6.283) * 0.55, 0]), 0.035, '#e0a020', { seg: 6, kapak: false }); for (let k = 1; k < 5; k++) p.boru(Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * 6.283) * 0.11 * k, 0.72 + Math.sin((i / 16) * 6.283) * 0.11 * k, 0.06]), 0.006, '#2b2f34', { seg: 3, kapak: false }); for (let k = 0; k < 4; k++) { const f = k * 1.571 + 0.4; p.kutu(Math.cos(f) * 0.27, 0.72 + Math.sin(f) * 0.27, 0, 0.46, 0.13, 0.02, '#3a3f45', GOZ.maden, { rz: f, rx: 0.4 }); } p.kutu(0, 0.5, -0.32, 0.42, 0.4, 0.4, '#b3261e', GOZ.maden, { pah: 0.03 }); p.kutu(0, 0.1, -0.1, 0.9, 0.06, 0.06, '#2b2f34', GOZ.maden); for (const w of [0.42, -0.42]) p.boru([[w - 0.04, 0.14, -0.35], [w + 0.04, 0.14, -0.35]], 0.14, '#1b1b1d', { seg: 12 }); p.dn = eski; }
  p.yer();
  // 3) karşılama çadırı: dört ayak, şeritli etek, masa, sandalye, termos; pankart ve tahta ayrı dokulu ağda
  const CX = -15, CZ = -9, cy = Y(CX, CZ), cyon = 0.75, T = new Parca(); p.yer(cx + CX, cy, cz + CZ, cyon); T.yer(cx + CX, cy, cz + CZ, cyon);
  for (const [x, z] of [[1.9, 1.5], [1.9, -1.5], [-1.9, -1.5], [-1.9, 1.5]]) { p.boru([[x, -0.2, z], [x, 2.35, z]], 0.032, '#d9dcdf', { seg: 8, g: GOZ.maden }); p.kutu(x, 0.02, z, 0.3, 0.05, 0.3, '#5b5f64', GOZ.maden); }
  { const n = mob ? 6 : 12; for (let k = 0; k < 4; k++) { const kosele = [[2.05, 1.65], [-2.05, 1.65], [-2.05, -1.65], [2.05, -1.65]], A = kosele[k], B = kosele[(k + 1) % 4]; p.yuzey(n, n, (i, j, u, v) => { const x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u, s = 1 - v; return { p: [x * s, 2.35 + 1.05 * v - 0.22 * Math.sin(Math.PI * v) * (1 - 0.4 * Math.abs(u - 0.5)), z * s], c: k % 2 ? '#c42a20' : '#f1e8d6' }; }, { g: GOZ.branda, cift: true, ters: true }); const a = Math.atan2(B[0] - A[0], B[1] - A[1]) - Math.PI / 2; T.yuzey(2, 2, (i, j, u, v) => { const x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u; return { p: [x, 2.36 - 0.3 * v, z], u: 1 - u, v }; }, { cift: true, ters: true, g: k === 0 ? 100 : 102 }); } p.boru([[0, 3.36, 0], [0, 3.62, 0]], 0.02, '#d9dcdf', { seg: 6 }); p.kure(0, 3.64, 0, 0.05, '#f0b02c', { seg: 8 }); }
  p.kutu(0, 0.74, 0.7, 2.3, 0.05, 0.75, '#efe9dd', GOZ.branda, { pah: 0.01 }); T.yuzey(2, 2, (i, j, u, v) => ({ p: [-1.15 + 2.3 * u, 0.74 - 0.66 * v, 1.085], u: u * 0.5, v }), { ters: true, g: 102, cift: true }); for (const x of [-1, 1]) p.kutu(x, 0.36, 0.7, 0.05, 0.74, 0.6, '#5b5f64', GOZ.maden);
  p.boru([[0.75, 0.77, 0.65], [0.75, 1.02, 0.65], [0.75, 1.06, 0.65]], (t) => (t > 0.9 ? 0.04 : 0.065), '#b3261e', { seg: 12, g: GOZ.maden }); for (let i = 0; i < 5; i++) p.boru([[0.3 + i * 0.075, 0.77, 0.6 + (i % 2) * 0.08], [0.3 + i * 0.075, 0.84, 0.6 + (i % 2) * 0.08]], 0.028, '#f4f1ea', { seg: 9 }); p.kutu(-0.55, 0.785, 0.68, 0.32, 0.03, 0.24, '#e8e4da', GOZ.branda, { ry: 0.2 }); p.kutu(-0.2, 0.79, 0.72, 0.16, 0.035, 0.22, '#23262b', GOZ.duz, { ry: -0.15 });
  for (const [x, z, a] of [[-0.7, -0.15, 0.1], [0.6, -0.2, -0.2]]) { const e = p.dn; p.dn = e.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)); p.kutu(0, 0.44, 0, 0.44, 0.04, 0.42, '#c42a20', GOZ.branda, { pah: 0.012 }); p.kutu(0, 0.74, -0.21, 0.44, 0.36, 0.03, '#c42a20', GOZ.branda, { rx: -0.12, pah: 0.01 }); for (const u of [-0.2, 0.2]) for (const w of [-0.19, 0.19]) p.boru([[u, 0, w * 1.12], [u, 0.44, w]], 0.011, '#2b2f34', { seg: 5 }); p.dn = e; }
  { const e = T.dn.clone(), q = p.dn.clone(), M = new THREE.Matrix4().makeRotationY(0.35).setPosition(2.75, 0, 1.5); T.dn = e.clone().multiply(M); p.dn = q.clone().multiply(M); T.yuzey(2, 2, (i, j, u, v) => ({ p: [-0.62 + 1.24 * u, 1.42 - 0.84 * v, 0.03 - 0.17 * (1 - v)], u, v }), { ters: true, g: 101 }); p.kutu(0, 1.0, -0.085, 1.26, 0.86, 0.03, '#6b4a28', GOZ.tahta, { rx: -0.2 }); for (const s of [1, -1]) { p.kutu(s * 0.56, 0.74, -0.05, 0.05, 1.5, 0.04, '#6b4a28', GOZ.ahsap, { rx: -0.2 }); p.kutu(s * 0.5, 0.68, -0.42, 0.045, 1.42, 0.035, '#5a3d20', GOZ.ahsap, { rx: 0.3 }); } T.dn = e; p.dn = q; }
  p.yer();
  const uv = T.U, kal = { 100: [0.002, 0.002, 0.998, 0.33], 101: [0.002, 0.355, 0.486, 0.998], 102: [0.502, 0.36, 0.998, 0.99] }; // Parca'nın göz adresini pankart dokusunun yerine çevir
  for (let i = 0; i < uv.length; i += 2) { const g = uv[i] >= 0.25 * (102 % 4) ? 102 : uv[i] >= 0.25 ? 101 : 100, k = kal[g], pay = 0.014, w = 0.25 - 2 * pay, a = (uv[i] - (g % 4) * 0.25 - pay) / w, b = (uv[i + 1] - ((g >> 2) & 3) * 0.25 - pay) / w; uv[i] = k[0] + (k[2] - k[0]) * a; uv[i + 1] = k[1] + (k[3] - k[1]) * b; }
  const tm = new THREE.Mesh(T.geometri(), malzeme('bina', { map: yaziDokusu(), vertexColors: true })); tm.name = 'balon_alani_yazi'; tm.castShadow = tm.receiveShadow = true; don(tm);
  // 4) tüy bayraklar, flama ipi, tüp sehpası, kum torbaları, römork
  const TR = ['#c42a20', '#f0b02c', '#12727a', '#1f5f9e', '#7b2a5c']; [[-19, 2], [-18.4, 7], [-16, 11.5], [12.5, 13.5], [17, 11.5]].forEach(([x, z], i5) => { const y = Y(x, z), a = 0.4 + r() * 0.3; p.yer(cx + x, y, cz + z, a); p.boru([[0, -0.1, 0], [0, 2.6, 0], [0.12, 3.5, 0], [0.42, 3.92, 0], [0.7, 3.98, 0]], (t) => 0.02 - 0.012 * t, '#e6e8ea', { seg: 5 }); p.yuzey(mob ? 7 : 14, 4, (k, j, u, v) => { const t = v * 0.999, L = [[0, 1.0], [0, 2.6], [0.12, 3.5], [0.42, 3.92], [0.7, 3.98]], T = [0, 0.5, 0.78, 0.92, 1]; let i = 0; while (t > T[i + 1]) i++; const f = (t - T[i]) / (T[i + 1] - T[i]), bx = L[i][0] + (L[i + 1][0] - L[i][0]) * f, by = L[i][1] + (L[i + 1][1] - L[i][1]) * f; return { p: [bx + 0.015 + (0.7 - bx) * u, by - 0.05 - 0.26 * u * smo(0.7, 1, v), 0.07 * Math.sin(u * 3 + v * 9) * u], c: v > 0.36 && v < 0.5 ? '#f6eedd' : TR[i5] }; }, { g: GOZ.branda, cift: true }); p.kutu(0, 0.03, 0, 0.5, 0.05, 0.5, '#3a3f45', GOZ.maden, { ry: 0.78 }); });
  p.yer(); const ipU = [[-19.5, -12], [-19.5, -4], [-20, 4], [-19, 12], [-12, 17], [-3, 18.5], [6, 18.5], [14, 16.5]]; ipU.forEach(([x, z], i) => { const y = Y(x, z); p.boru([[cx + x, y - 0.3, cz + z], [cx + x, y + 1.05, cz + z]], 0.035, '#8a6238', { seg: 7, g: GOZ.ahsap }); p.kure(cx + x, y + 1.07, cz + z, 0.05, '#c42a20', { seg: 7 }); const s = ipU[i + 1]; if (!s || i === 4) return; const L = 9, q = []; for (let k = 0; k <= L; k++) { const t = k / L, X = x + (s[0] - x) * t, Z = z + (s[1] - z) * t; q.push([cx + X, y + (Y(...s) - y) * t + 0.98 - 0.28 * Math.sin(Math.PI * t), cz + Z]); } p.boru(q, 0.009, '#e9e2cf', { seg: 4, g: GOZ.ip, kapak: false }); for (let k = 0; k < L; k++) { const a = q[k], b = q[k + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.24, (a[2] + b[2]) / 2 + 0.03], c = TR[(k + i) % 5]; const e = [a[0] + (b[0] - a[0]) * 0.8, a[1] + (b[1] - a[1]) * 0.8, a[2] + (b[2] - a[2]) * 0.8]; p.dortgen(a, e, m, a, c, GOZ.branda); p.dortgen(e, a, m, e, c, GOZ.branda); } });
  p.yer(cx - 11, Y(-11, -15), cz - 15, 0.4); p.kutu(0, 0.12, 0, 1.9, 0.06, 0.7, '#6b4a28', GOZ.tahta); for (const z of [0.36, -0.36]) p.boru([[-0.95, 0.75, z], [0.95, 0.75, z]], 0.02, '#3a3f45', { seg: 6 }); for (const x of [-0.95, 0.95]) for (const z of [0.36, -0.36]) p.boru([[x, 0, z], [x, 0.78, z]], 0.02, '#3a3f45', { seg: 6 }); for (let i = 0; i < 6; i++) for (const z of [0.17, -0.17]) { const x = -0.75 + i * 0.3; p.boru([[x, 0.15, z], [x, 0.2, z], [x, 0.95, z], [x, 1.05, z], [x, 1.09, z]], (t) => [0.12, 0.13, 0.13, 0.09, 0.04][Math.round(t * 4)], (i + (z > 0)) % 3 ? '#cfd3d7' : '#d98a1c', { seg: mob ? 7 : 12, g: GOZ.maden }); p.boru([[x, 1.09, z], [x, 1.16, z]], 0.022, '#b08a3a', { seg: 6 }); }
  p.yer(cx + 14, Y(14, -21), cz - 21, -0.9); // römork: tekne, dingil, ok, brandaya sarılı zarf, yedek sepet
  p.kutu(0, 0.68, 0, 1.75, 0.08, 3.1, '#4a4f55', GOZ.maden); for (const s of [1, -1]) { p.kutu(s * 0.87, 0.93, 0, 0.05, 0.42, 3.1, '#17324f', GOZ.maden, { pah: 0.01 }); p.boru([[s * 0.9 - 0.09, 0.36, -0.2], [s * 0.9 + 0.09, 0.36, -0.2]], 0.35, '#1b1b1d', { seg: mob ? 10 : 20 }); p.boru([[s * 0.9 + 0.08 * s, 0.36, -0.2], [s * 0.9 + 0.1 * s, 0.36, -0.2]], 0.19, '#c7cbd0', { seg: 14, g: GOZ.maden }); p.kutu(s * 0.93, 0.78, -0.2, 0.24, 0.04, 0.95, '#17324f', GOZ.maden); p.kutu(s * 0.7, 0.72, -1.57, 0.2, 0.1, 0.03, '#b3161a', GOZ.duz); } p.kutu(0, 0.93, 1.55, 1.75, 0.42, 0.05, '#17324f', GOZ.maden); p.boru([[0, 0.62, 1.5], [0, 0.6, 2.9]], 0.05, '#4a4f55', { seg: 6, g: GOZ.maden }); p.boru([[0, 0.02, 2.55], [0, 0.6, 2.55]], 0.03, '#8d9298', { seg: 6 }); p.kure(0, 1.1, 0.65, 0.62, '#c9b88f', { seg: mob ? 10 : 18, g: GOZ.branda, olcek: [1.25, 0.72, 1.05] });
  { const e = p.dn; p.dn = e.clone().multiply(new THREE.Matrix4().makeScale(0.86, 0.86, 0.8).setPosition(0, 0.72, -0.85)); sepetParcalari(p, { sade: true }); p.dn = e; }
  p.yer(); for (const [x, z] of [[2.1, 1.0], [2.3, 0.6], [-2.2, -0.9]]) { const X = cx + x * 1.05, Z = cz + z, yy = Y(x, z), a = x * 2.1 + z; p.kutu(X, yy + 0.1, Z, 0.5, 0.2, 0.3, '#b59c6c', GOZ.branda, { ry: a, pah: 0.075 }); p.boru([[X + Math.cos(a) * 0.23, yy + 0.12, Z - Math.sin(a) * 0.23], [X + Math.cos(a) * 0.29, yy + 0.13, Z - Math.sin(a) * 0.29], [X + Math.cos(a) * 0.37, yy + 0.16, Z - Math.sin(a) * 0.37]], (t) => 0.05 + 0.05 * Math.abs(t - 0.4), '#a58b5c', { seg: 7, g: GOZ.branda }); p.boru([[X + Math.cos(a) * 0.28, yy + 0.128, Z - Math.sin(a) * 0.28], [X + Math.cos(a) * 0.31, yy + 0.138, Z - Math.sin(a) * 0.31]], 0.062, '#7a2d22', { seg: 7, g: GOZ.duz }); } // ağzı bağlı kum torbası
  // 5) rüzgâr tulumu direği
  const rx = 16, rz = -4, ry = Y(rx, rz); p.boru([[cx + rx, ry - 0.3, cz + rz], [cx + rx, ry + 3, cz + rz], [cx + rx, ry + 6.1, cz + rz]], (t) => 0.075 - 0.035 * t, '#e6e8ea', { seg: 9, g: GOZ.maden }); for (let i = 0; i < 4; i++) p.boru([[cx + rx, ry + 0.4 + i * 1.1, cz + rz], [cx + rx, ry + 0.95 + i * 1.1, cz + rz]], (t) => 0.079 - 0.006 * i, '#c42a20', { seg: 9, kapak: false }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; p.boru([[cx + rx, ry + 3.6, cz + rz], [cx + rx + Math.cos(a) * 1.9, Y(rx + Math.cos(a) * 1.9, rz + Math.sin(a) * 1.9), cz + rz + Math.sin(a) * 1.9]], 0.006, '#8d9298', { seg: 3, kapak: false }); }
  don(p.ag('balon_alani_sabit'));
  const tulum = new THREE.Group(); tulum.position.set(cx + rx, ry + 6.0, cz + rz); const t = new Parca(); t.boru(Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * 6.283) * 0.0 + 0.12, Math.sin((i / 14) * 6.283) * 0.33, Math.cos((i / 14) * 6.283) * 0.33]), 0.015, '#8d9298', { seg: 4, kapak: false }); t.yuzey(mob ? 9 : 21, 13, (i, j, u, v) => { const a = u * 6.283, R = 0.33 - 0.17 * v, sark = -0.28 * v * v, dal = 0.05 * Math.sin(v * 9) * v; return { p: [0.12 + 2.3 * v, sark + Math.sin(a) * R + dal, Math.cos(a) * R + dal], c: Math.floor(v * 4.999) % 2 ? '#f6f2ea' : '#d9381f' }; }, { g: GOZ.branda, kapali: true, cift: true }); tulum.add(t.ag('ruzgar_tulumu')); grup.add(tulum);
  return { grup, tulum };
}
