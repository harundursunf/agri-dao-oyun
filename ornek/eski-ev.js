// Eski köy evinin odası: sıvalı duvar, kavak mertekli tavan, derin pencere, tahta kapı, emaye kuzine soba (ateşi, borusu, çamaşır teli, çaydanlığı, güğümleri),
// yer minderi, geyikli duvar halısı, sini ve ince belli bardaklar, tel araba, bilye, kara lastik.
// Oyuna bağlı değil: şimdilik yalnız tanıtım videosu kullanır (araclar/eski-ev-cek.mjs).
//   const ev = await eskiEvKur(); sahne.add(ev.grup);
//   ev.durum(b)   b = 0: şimdi (kış, akşamüstü, tek bardak) · b = 1: çocukluk (bahar, güneş, dolu sini, eşikte ayakkabılar)
//   ev.guncelle(t, kamera)   ateş, buhar, kar; aynı t hep aynı kareyi verir (video kare kare çekilir)
//   ev.kapi(aci)   kapıyı açar (radyan)
// Oda: +y yukarı, arka duvar z = -1,9 (pencere, minder, soba), kapı ön duvarda z = +1,9. Ölçüler metre.
import * as THREE from './lib/three.module.js';
import { mergeVertices } from './lib/jsm/utils/BufferGeometryUtils.js';

export const ODA = { x: 2.2, z: 1.9, h: 2.3, pencere: { x: -0.5, w: 0.66, y0: 1.2, y1: 1.98 }, kapi: { x: -0.2, w: 0.88, h: 1.84 }, soba: [0.53, -1.6], minderUst: 0.15, adam: [-0.5, -1.43] };

// ---- gürültü ve doku yardımcıları ----
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const yum = (t) => t * t * (3 - 2 * t), sat = (x) => Math.max(0, Math.min(1, x)), ara = (a, b, x) => yum(sat((x - a) / (b - a))), kar2 = (a, b, t) => a + (b - a) * t;
export function gur(x, y) { const X = Math.floor(x), Y = Math.floor(y), u = yum(x - X), v = yum(y - Y), a = h2(X, Y), b = h2(X + 1, Y), c = h2(X, Y + 1), d = h2(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, n = 4) { let t = 0, g = 0.5, s = 0; for (let i = 0; i < n; i++) { t += gur(x, y) * g; s += g; g *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return t / s; }
const hex = (s) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const karis = (a, b, t) => [kar2(a[0], b[0], t), kar2(a[1], b[1], t), kar2(a[2], b[2], t)];
const carp = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function tuval(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function dokuYap(c, tekrar = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// fn(u, v, i, j) → [r, g, b, a?] (0–255); v aşağıdan yukarı
function piksel(w, h, fn, tekrar) {
  const [c, q] = tuval(w, h), R = q.createImageData(w, h), D = R.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = fn((i + 0.5) / w, 1 - (j + 0.5) / h, i, j), k = (j * w + i) * 4; D[k] = r[0]; D[k + 1] = r[1]; D[k + 2] = r[2]; D[k + 3] = r[3] ?? 255; }
  q.putImageData(R, 0, 0); return dokuYap(c, tekrar);
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
function ag(g, m, x = 0, y = 0, z = 0, ust = null, golge = true) { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.castShadow = golge; a.receiveShadow = true; ust?.add(a); return a; }
const donel = (P, n = 32) => new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), n);
const boru = (P, r, n = 24, m = 8, kapali = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), kapali), n, r, m, kapali);
const silindir = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);

// ---- duvar: delikli, hafif dalgalı sıva; deliğin içine derin pervaz ----
const YUKSELTI = (x, y, s) => (fbm(x * 1.5 + s, y * 1.5 + s * 0.7, 3) - 0.5) * 0.055 + (fbm(x * 6 + s, y * 6, 2) - 0.5) * 0.009;
function duvarGeo(en, boy, delik, s, derin = 0.45, dar = 0.84) {
  const cizgi = (a, b, ek) => { const n = Math.round((b - a) / 0.045), L = []; for (let i = 0; i <= n; i++) L.push(a + ((b - a) * i) / n); for (const e of ek) { let k = 0; L.forEach((v, i) => { if (Math.abs(v - e) < Math.abs(L[k] - e)) k = i; }); if (k > 0 && k < L.length - 1) L[k] = e; } return L; };
  const X = cizgi(-en / 2, en / 2, delik ? [delik.x - delik.w / 2, delik.x + delik.w / 2] : []), Y = cizgi(0, boy, delik ? [delik.y0, delik.y1].filter((y) => y > 0) : []);
  const P = [], U = [], I = [], n = X.length, d = (x, y) => YUKSELTI(x, y, s), kose = (x, y, z, u = x, v = y) => { P.push(x, y, z); U.push(u / en + 0.5, v / boy); return P.length / 3 - 1; };
  for (const y of Y) for (const x of X) kose(x, y, d(x, y));
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (delik && Math.abs(cx - delik.x) < delik.w / 2 && cy > delik.y0 && cy < delik.y1) continue;
    const a = j * n + i; I.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
  }
  if (delik) { // pervaz: önden arkaya daralan dört yüz
    const { x, w, y0, y1 } = delik, my = (y0 + y1) / 2, kenar = [];
    const xs = X.filter((v) => v >= x - w / 2 - 1e-6 && v <= x + w / 2 + 1e-6), ys = Y.filter((v) => v >= y0 - 1e-6 && v <= y1 + 1e-6);
    kenar.push(xs.map((v) => [v, y1]), [...ys].reverse().map((v) => [x + w / 2, v]), ys.map((v) => [x - w / 2, v])); if (y0 > 0) kenar.push([...xs].reverse().map((v) => [v, y0]));
    for (const [no, K] of kenar.entries()) { const du = [0, 1, -1, 0][no] * derin, dv = [1, 0, 0, -1][no] * derin * (y0 > 0 ? 1 : 0.4), S = 7, bas = P.length / 3; for (let k = 0; k <= S; k++) { const t = k / S, o = kar2(1, dar, t); for (const [a, b] of K) kose(x + (a - x) * o, y0 > 0 ? my + (b - my) * o : b * kar2(1, 0.97, t), kar2(d(a, b), -derin, t) + (k && k < S ? (gur(a * 9 + t * 5, b * 9) - 0.5) * 0.012 : 0), a + du * t, b + dv * t); }
      const m = K.length; for (let k = 0; k < S; k++) for (let i = 0; i < m - 1; i++) { const a = bas + k * m + i; I.push(a, a + 1, a + m + 1, a, a + m + 1, a + m); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// badana, altta yağlı boya kuşak, dökülen yerlerde kerpiç, is ve köşe kararması
function duvarDoku(en, boy, s, { is = null, delik = null } = {}) {
  const badana = [158, 192, 194], kerpic = [150, 124, 98], eskiKat = [206, 202, 186];
  return piksel(Math.round(en * 300), Math.round(boy * 300), (u, v) => {
    const x = (u - 0.5) * en, y = v * boy, n1 = fbm(x * 2.2 + s, y * 2.2, 4), n2 = fbm(x * 11 + s, y * 11, 3), n3 = gur(x * 90, y * 90); let c = badana;
    c = carp(c, 0.86 + n1 * 0.22 + (n2 - 0.5) * 0.12 + (n3 - 0.5) * 0.05);
    c = karis(c, [196, 206, 198], sat((fbm(x * 0.9 + s, y * 0.7 + 8, 3) - 0.45) * 2.2) * 0.6); c = karis(c, [124, 122, 100], ara(0.5, 0.78, fbm(x * 3.2 + s * 2, y * 0.9 + 3, 4)) * 0.75); // açılmış boya, yukarıdan akan su lekesi
    const dok = fbm(x * 4.5 + s * 3, y * 4.5 + 5, 4) + (y < 0.4 ? (0.4 - y) * 0.28 : 0) - (y > 1.1 ? 0.03 : 0) + (fbm(x * 34, y * 34, 3) - 0.5) * 0.07 - 0.012; // dökülen sıva
    const k = ara(0.665, 0.685, dok); if (k > 0) c = karis(c, karis(eskiKat, carp(kerpic, 0.75 + n2 * 0.5), ara(0.69, 0.71, dok)), k); c = carp(c, 1 - 0.14 * ara(0.645, 0.664, dok) * (1 - k));
    const cat = Math.abs(fbm(x * 1.6 + s * 5, y * 1.6 + 11, 4) - 0.5); if (cat < 0.0035 && n1 > 0.42) c = carp(c, 0.62); // çatlak
    if (is) { const dx = x - is[0], dy = y - is[1]; c = karis(c, [34, 28, 24], 0.75 * Math.exp(-(dx * dx * 9 + (dy > 0 ? dy * dy * 3 : dy * dy * 30)) * 3) * (0.6 + n1 * 0.7)); }
    if (delik) { const ax = Math.abs(x - delik.x) - delik.w / 2; if (ax < 0.05 && y < delik.y0 && y > delik.y0 - 0.6) c = carp(c, 1 - 0.2 * sat((n2 - 0.35) * 2) * (1 - (delik.y0 - y) / 0.6)); } // pencere altı akıntı
    const ao = Math.min(en / 2 - Math.abs(x), y, boy - y); return carp(c, 1 - 0.42 * Math.exp(-ao / 0.13) - 0.12 * Math.exp(-(boy - y) / 0.5));
  }, false);
}

// ---- dokuma: halı, kilim, minder kumaşı ----
const PALET = {
  hali: { ana: '#7d1f1e', koyu: '#1d2036', krem: '#d9c8a2', sari: '#b9822f', mavi: '#2d4a63', yesil: '#3d5138' },
  minder: { ana: '#7a2230', koyu: '#33131c', krem: '#d8c39b', sari: '#b8862f', mavi: '#29465c', yesil: '#3c5a3b' },
  yastik1: { ana: '#a2451f', koyu: '#271c1a', krem: '#dccaa6', sari: '#c4923a', mavi: '#35566d', yesil: '#4a5f3c' },
  yastik2: { ana: '#24465c', koyu: '#17202c', krem: '#dccfae', sari: '#c08d35', mavi: '#8a2723', yesil: '#5a6a40' },
};
// i, j düğüm sırası → renk: kenar suyu, baklava göbekler, küçük yıldızlar. Düğüm başına 4 piksel, dokuma gölgesi ve solma
function dokuma(G, Y, palet, { gobek = 3, kenar = true, s = 0, asinma = 0.35 } = {}) {
  const p = Object.fromEntries(Object.entries(PALET[palet]).map(([k, v]) => [k, hex(v)])), kb = kenar ? 18 : 0, boy = (Y - 2 * kb) / gobek;
  const sec = (i, j) => {
    const k = Math.min(i, G - 1 - i, j, Y - 1 - j);
    if (kenar) {
      if (k < 2) return p.koyu; if (k < 3 || k === 14) return p.krem; if (k === 15 || k === 16) return p.koyu; if (k === 17) return p.sari;
      if (k < 14) { const t = Math.min(i, G - 1 - i) === k ? j : i, m = Math.abs((t % 16) - 8) + Math.abs(k - 8.5); return m < 1.6 ? p.sari : m < 3.6 ? p.ana : m < 5.6 ? p.krem : m > 10.4 ? p.yesil : p.mavi; }
    }
    const yj = j - kb, no = Math.floor(yj / boy), x = Math.abs(i - (G - 1) / 2), y = Math.abs(yj - (no + 0.5) * boy), R = Math.min(boy, (G - 2 * kb) * 0.9) / 2 - 1, m = (Math.floor(x / 2) * 2 * 0.82 + Math.floor(y / 2) * 2) / R;
    if (m < 0.12) return p.sari; if (m < 0.24) return p.koyu; if (m < 0.38) return p.krem; if (m < 0.6) return ((x + y) % 8 < 2 ? p.sari : no % 2 ? p.yesil : p.mavi); if (m < 0.7) return p.krem; if (m < 0.8) return p.koyu; if (m < 0.86) return p.sari;
    const a = Math.abs((i % 14) - 7), b = Math.abs((j % 14) - 7); if (a + b < 2) return p.krem; if ((a < 1 || b < 1) && a + b < 4) return p.sari; return p.ana;
  };
  return piksel(G * 4, Y * 4, (u, v, i, j) => {
    const a = i >> 2, b = j >> 2, x = (i & 3) / 3 - 0.5, y = (j & 3) / 3 - 0.5, n = fbm(a * 0.05 + s, b * 0.05, 4), n2 = h2(a + s * 7, b);
    let c = sec(a, b); const gri = (c[0] + c[1] + c[2]) / 3; c = karis(c, [gri * 0.9 + 26, gri * 0.86 + 20, gri * 0.76 + 12], asinma * (0.35 + n * 0.8)); // solma
    return carp(c, (1.06 - (x * x + y * y) * 0.75) * (0.84 + n2 * 0.18) * (0.8 + n * 0.36));
  });
}
// geyikli duvar halısı: küçük tuvale çizilir, az renge indirilir, düğüm düğüm büyütülür
function geyikliHali() {
  const G = 200, Y = 108, [c, q] = tuval(G, Y), R = ['#c79a4b', '#a9702c', '#6d7f86', '#33474a', '#1f2e26', '#43552f', '#7a3f1e', '#4a2412', '#e2cf9f', '#5c1518', '#b98a34', '#2a1012', '#8fa4a5'], P = R.map(hex);
  const boya = (r, f) => { q.fillStyle = q.strokeStyle = r; q.beginPath(); f(); };
  const gr = q.createLinearGradient(0, 12, 0, 60); gr.addColorStop(0, '#a9702c'); gr.addColorStop(0.55, '#c79a4b'); gr.addColorStop(1, '#e2cf9f'); q.fillStyle = gr; q.fillRect(0, 0, G, Y);
  boya('#6d7f86', () => { q.moveTo(0, 62); for (const [x, y] of [[22, 40], [40, 52], [72, 27], [92, 46], [112, 36], [140, 54], [168, 38], [200, 58], [200, 70], [0, 70]]) q.lineTo(x, y); q.fill(); });
  boya('#e2cf9f', () => { q.moveTo(64, 34); q.lineTo(72, 27); q.lineTo(81, 36); q.lineTo(75, 34); q.lineTo(70, 38); q.fill(); });
  const cam = (x, y, b) => { boya('#1f2e26', () => { for (let k = 0; k < 4; k++) { const w = b * (0.12 + k * 0.075), t = y - b + k * b * 0.23; q.moveTo(x, t); q.lineTo(x + w, t + b * 0.33); q.lineTo(x - w, t + b * 0.33); } q.fill(); }); boya('#4a2412', () => { q.rect(x - 1, y - 3, 2, 5); q.fill(); }); };
  boya('#43552f', () => { q.rect(0, 64, G, 50); q.fill(); }); boya('#33474a', () => { q.ellipse(100, 78, 52, 8, 0, 0, 7); q.fill(); }); boya('#8fa4a5', () => { q.ellipse(98, 76, 40, 4, 0, 0, 7); q.fill(); });
  for (const [x, y, b] of [[18, 70, 40], [32, 68, 32], [184, 70, 42], [170, 68, 30], [60, 66, 22], [136, 66, 24], [88, 65, 18], [114, 65, 17]]) cam(x, y, b);
  boya('#1f2e26', () => { for (let i = 0; i < 90; i++) q.rect(h2(i, 3) * G, 84 + h2(i, 9) * 20, 1, 3); q.fill(); });
  const geyik = (x, y, s, yon, erkek) => { // yan duruş: gövde, boyun, baş, bacaklar, çatallı boynuz
    q.save(); q.translate(x, y); q.scale(yon * s, s); q.lineCap = 'round';
    boya('#4a2412', () => { for (const [a, b] of [[-10, -14], [8, -14]]) q.rect(a, b, 2.4, 15); q.fill(); });
    boya('#7a3f1e', () => { for (const a of [-13, 11]) q.rect(a, -16, 2.6, 17); q.fill(); });
    boya('#7a3f1e', () => { q.ellipse(0, -20, 15, 7.4, -0.05, 0, 7); q.fill(); }); boya('#7a3f1e', () => { q.moveTo(6, -24); q.lineTo(15, -40); q.lineTo(21, -37); q.lineTo(15, -15); q.fill(); });
    boya('#7a3f1e', () => { q.ellipse(20.5, -39.5, 6.2, 3.2, 0.25, 0, 7); q.fill(); }); boya('#e2cf9f', () => { q.ellipse(-1, -14.6, 9, 1.6, 0, 0, 7); q.ellipse(-15, -22, 2, 2.6, 0, 0, 7); q.fill(); }); boya('#2a1012', () => { q.rect(20, -41, 1.6, 1.6); q.rect(25.5, -39, 1.6, 1.6); q.fill(); });
    if (erkek) { q.lineWidth = 1.7; boya('#2a1012', () => { for (const k of [0, 1]) { const o = k * 3.4; q.moveTo(16.5 + o, -42); q.quadraticCurveTo(8 + o, -48, 10 + o, -60); q.moveTo(12.4 + o, -47); q.lineTo(18 + o, -53); q.moveTo(10.4 + o, -52); q.lineTo(5 + o, -57); q.moveTo(10 + o, -56); q.lineTo(15 + o, -62); } q.stroke(); }); }
    q.restore();
  };
  geyik(38, 94, 0.98, 1, true); geyik(163, 95, 0.9, -1, true); geyik(64, 90, 0.52, 1, false);
  const D = q.getImageData(0, 0, G, Y).data, zig = (t) => Math.abs((t % 12) - 6);
  return piksel(G * 4, Y * 4, (u, v, i, j) => {
    const a = i >> 2, b = j >> 2, k = Math.min(a, G - 1 - a, b, Y - 1 - b), x = (i & 3) / 3 - 0.5, y = (j & 3) / 3 - 0.5; let r;
    if (k < 9) { const t = Math.min(a, G - 1 - a) === k ? b : a; r = k < 1 || k === 8 ? P[10] : Math.abs(k - 1.5 - zig(t) * 0.8) < 1.1 ? P[10] : P[9]; }
    else { const o = (b * G + a) * 4; let en = 1e9; for (const c of P) { const d = (c[0] - D[o]) ** 2 + (c[1] - D[o + 1]) ** 2 + (c[2] - D[o + 2]) ** 2; if (d < en) { en = d; r = c; } } }
    const n = fbm(a * 0.06, b * 0.06, 3); return carp(karis(r, [120, 104, 80], 0.1 + n * 0.12), (1.05 - (x * x + y * y) * 0.6) * (0.88 + h2(a, b) * 0.14) * (0.84 + n * 0.28));
  }, false);
}

// ---- yumuşak eşya: şişkin kutu (minder, yastık, yorgan) ----
function yastikGeo(w, h, d, { n = 26, sis = 1, coku = null, s = 1 } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, n, 10, Math.max(8, Math.round((n * d) / w))); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, U = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = (2 * x) / w, b = (2 * y) / h, c = (2 * z) / d; U[i * 2] = x; U[i * 2 + 1] = -z + y;
    const f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 5)), 0.42) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), 5)), 0.42);
    y *= kar2(1, 0.3 + 0.7 * f, sis); const e = 1 - 0.05 * sis * b * b; x *= e; z *= e;
    y += (fbm(x * 5 + s, z * 5 + s, 3) - 0.5) * 0.028 * f; x += (gur(z * 8 + s, y * 8) - 0.5) * 0.012; z += (gur(x * 8 + s, y * 8 + 4) - 0.5) * 0.012;
    if (coku && b > 0) { const dx = (x - coku[0]) / coku[2], dz = (z - coku[1]) / coku[2], r = Math.exp(-(dx * dx + dz * dz)); y -= coku[3] * r * b; y += Math.sin(Math.atan2(dz, dx) * 9) * 0.004 * r * (1 - r) * 4; }
    p.setXYZ(i, x, y, z);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}

// ---- pencereden görünen: Ağrı Dağı güneyden (Küçük Ağrı sağda), kışın ya da baharda ----
function manzara(bahar) {
  const W = 720, H = 830, ufuk = 0.4;
  // omuzları geniş, tepesi basık iki koni; sırtta küçük girinti çıkıntı
  const koni = (u, m, w, y) => { const s = Math.sqrt(((u - m) / w) ** 2 + 0.006) - 0.077; return s >= 1 ? 0 : y * Math.pow(1 - s, 1.55); };
  const sirt = (u) => ufuk + 0.012 + Math.max(koni(u, 0.4, 0.46, 0.3), koni(u, 0.75, 0.2, 0.135), 0.016 + 0.012 * fbm(u * 5, 1, 3)) + (fbm(u * 22, 2, 4) - 0.5) * 0.014;
  return piksel(W, H, (u, v) => {
    const n = fbm(u * 7, v * 7, 4), n2 = fbm(u * 40, v * 40, 3), yy = sirt(u); let c;
    if (v > yy) { c = bahar ? karis([176, 206, 230], [70, 128, 200], sat((v - 0.42) * 2.1)) : karis([128, 138, 168], [58, 70, 106], sat((v - 0.42) * 1.9)); const b2 = ara(0.54, 0.74, fbm(u * 3.2 + 1.5, v * 7 + 3, 5)); c = bahar ? karis(c, [250, 250, 248], b2 * 0.8) : karis(c, [142, 150, 176], b2 * 0.7); }
    else if (v > ufuk) { // yamaç: tepeden eteğe inen sırtlar; kar çizgisi vadilerde aşağı iner
      const h = (v - ufuk) / 0.3, m = u < 0.63 ? 0.4 : 0.75, a = (u - m) / (0.06 + (yy + 0.05 - v) * 1.6), sirtlar = fbm(a * 5 + 7, v * 7, 4), kaya = fbm(u * 60, v * 60, 3), isik = 0.78 + 0.34 * sat(0.5 - (fbm(a * 5 + 7.35, v * 7, 3) - sirtlar) * 3.2);
      const krk = bahar ? ara(0.42, 0.56, h + (sirtlar - 0.5) * 0.75 + (kaya - 0.5) * 0.16) : ara(0.02, 0.2, h + (sirtlar - 0.42) * 0.6 + (kaya - 0.5) * 0.25);
      c = karis(bahar ? karis([104, 122, 88], [104, 106, 112], sat(h * 2.4)) : [88, 98, 126], bahar ? [248, 250, 255] : [188, 200, 226], krk); c = carp(c, isik); c = karis(c, bahar ? [160, 188, 214] : [122, 134, 166], 0.36 - h * 0.3);
    } else { const y = v / ufuk; if (bahar) { c = karis([112, 150, 52], [150, 174, 104], y * y); c = carp(c, 0.7 + n * 0.34 + n2 * 0.3); const g = h2(Math.floor(u * 520), Math.floor(v * 600)); if (g > 0.978 - (1 - y) * 0.012 && y < 0.9) c = g > 0.992 ? [238, 214, 84] : [206, 44, 34]; } else c = carp(karis([176, 188, 216], [136, 148, 180], y), 0.84 + n * 0.24 + (n2 - 0.5) * 0.06); }
    return c;
  }, false);
}

// ---- gölgelendiriciler: ateş ve buhar (ışık vermez, görüntüdür) ----
const GUR_GLSL = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gr(p)*.5+gr(p*2.03+7.)*.27+gr(p*4.1+3.)*.15+gr(p*8.3)*.08;}`;
const UV_VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const atesM = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: UV_VS, fragmentShader: `varying vec2 vU;uniform float t,k;${GUR_GLSL}
void main(){vec2 p=vec2(vU.x*5.,vU.y*2.2);float d=fb(vec2(p.x*1.1,p.y-t*1.7));float a=fb(vec2(p.x*2.+d*1.4,p.y*1.2-t*2.6));float al=smoothstep(.18,.75,a+d*.35-vU.y*.72+.12);float koz=smoothstep(.35,.0,vU.y)*(.55+.45*fb(vec2(vU.x*22.,vU.y*9.+t*.12)));
vec3 c=mix(vec3(.07,.008,.001),vec3(1.7,.36,.035),al);c=mix(c,vec3(3.2,1.15,.2),smoothstep(.62,1.,al)*smoothstep(.75,.1,vU.y));c+=vec3(1.5,.24,.02)*koz;c*=.1+1.35*smoothstep(.34,.68,fb(vec2(vU.x*11.+2.,vU.y*6.-t*1.3)));gl_FragColor=vec4(c*k,1.);}` });
const buharM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0.5 }, s: { value: 0 }, renk: { value: new THREE.Color('#cdd6e6') } }, vertexShader: UV_VS, fragmentShader: `varying vec2 vU;uniform float t,k,s;uniform vec3 renk;${GUR_GLSL}
void main(){float y=vU.y;float e=(fb(vec2(y*2.2-t*.42+s,s*3.))-.5)*.75*y+(fb(vec2(y*6.-t*.9,s+9.))-.5)*.16*y;float x=vU.x-.5-e;float g=mix(.05,.24,pow(y,.8));float a=exp(-x*x/(g*g));a*=smoothstep(.0,.09,y)*pow(1.-y,1.5);a*=.35+.95*fb(vec2(x*9.+s,y*5.-t*1.05));a*=smoothstep(.5,.34,abs(vU.x-.5));gl_FragColor=vec4(renk,a*k);}` });

export { h2, sat, ara, kar2, karis, carp, piksel, std, ag, silindir, boru, UV_VS, GUR_GLSL }; // eski-ev-dis.js kullanır
export async function eskiEvKur() {
  const grup = new THREE.Group(); grup.name = 'eski_ev';
  const simdi = new THREE.Group(), bahar = new THREE.Group(); grup.add(simdi, bahar);
  const yukle = new THREE.TextureLoader(), kok = new URL('./varlik/doku/', import.meta.url).href;
  const doku = async (ad, renk, rx = 1, ry = rx) => { const t = await yukle.loadAsync(kok + ad); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (renk) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const kopya = (t, rx, ry = rx) => { const k = t.clone(); k.repeat.set(rx, ry); k.needsUpdate = true; return k; };
  const [sivaN, ahsapR, ahsapN, haliN] = await Promise.all([doku('bina_siva_normal.jpg', false), doku('ic_ahsap_renk.jpg', true), doku('ic_ahsap_normal.jpg', false), doku('ic_hali_normal.jpg', false)]);
  const { x: OX, z: OZ, h: OH, pencere: PN, kapi: KP, soba: SB, minderUst: MU } = ODA;

  // ---- kabuk ----
  const duvar = (en, delik, s, x, z, ry, is) => { const m = std({ map: duvarDoku(en, OH, s, { is, delik }), normalMap: kopya(sivaN, en / 0.9, OH / 0.9), normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.93, side: THREE.DoubleSide }); const a = ag(duvarGeo(en, OH, delik, s), m, x, 0, z, grup); a.rotation.y = ry; return a; };
  duvar(2 * OX, PN, 3.1, 0, -OZ, 0, [SB[0] + 0.17, 1.98]); duvar(2 * OX, { x: -KP.x, w: KP.w, y0: 0, y1: KP.h }, 7.7, 0, OZ, Math.PI); duvar(2 * OZ, null, 12.3, -OX, 0, Math.PI / 2); duvar(2 * OZ, null, 19.9, OX, 0, -Math.PI / 2);
  const toprak = ag(new THREE.PlaneGeometry(2 * OX, 2 * OZ + 3, 60, 60).rotateX(-Math.PI / 2), std({ map: piksel(900, 900, (u, v) => { const n = fbm(u * 6, v * 6, 5), k = fbm(u * 60, v * 60, 3); return carp([112, 88, 64], 0.62 + n * 0.45 + k * 0.28); }), normalMap: kopya(sivaN, 5, 5) }), 0, 0, 1.5, grup, false);
  { const p = toprak.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (fbm(p.getX(i) * 2, p.getZ(i) * 2, 3) - 0.6) * 0.02); toprak.geometry.computeVertexNormals(); }
  // tavan: hasır üstünde, altında yamuk kavak mertekler
  ag(new THREE.BoxGeometry(2 * OX + 0.8, 0.12, 2 * OZ + 0.7).translate(0, 0.03, 0), std({ map: piksel(880, 760, (u, v, i, j) => { const a = i % 22, b = Math.floor(i / 22) + Math.floor(j / 11), n = fbm(u * 8, v * 8, 4); return carp(b % 2 ? [104, 80, 48] : [84, 62, 38], (0.55 + 0.5 * Math.sin((a / 22) * Math.PI)) * (0.6 + n * 0.6) * (0.85 + h2(i, j >> 3) * 0.2)); }) }), 0, OH, 0, grup).material.shadowSide = THREE.DoubleSide;
  const mertekM = std({ map: kopya(ahsapR, 1.5, 3), color: '#7a5a3e', normalMap: kopya(ahsapN, 1.5, 3), roughness: 0.85 });
  for (let i = 0; i < 7; i++) { const g = silindir(0.062, 0.075, 2 * OZ + 0.2, 14); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k); p.setX(k, p.getX(k) + (gur(z * 1.4 + i * 9, i) - 0.5) * 0.07); p.setY(k, p.getY(k) + (gur(z * 1.7 + i * 5, i + 40) - 0.5) * 0.035); } g.computeVertexNormals(); ag(g, mertekM, -1.92 + i * 0.64, OH - 0.05, 0, grup); }

  // ---- pencere: boyası dökülmüş ahşap doğrama, buğulu cam, dantel perde, denizlik ----
  const pen = new THREE.Group(); pen.position.set(PN.x, (PN.y0 + PN.y1) / 2, -OZ - 0.4); grup.add(pen);
  const pw = PN.w * 0.86, ph = (PN.y1 - PN.y0) * 0.86, dograM = std({ map: piksel(256, 512, (u, v) => { const n = fbm(u * 8, v * 16, 4), l = gur(u * 60, v * 5); return n > 0.6 ? carp([112, 84, 58], 0.7 + l * 0.4) : carp([112, 146, 156], 0.8 + n * 0.3 + l * 0.08); }), roughness: 0.6 });
  for (const [w, h, x, y] of [[0.05, ph, -pw / 2 + 0.025, 0], [0.05, ph, pw / 2 - 0.025, 0], [pw, 0.05, 0, ph / 2 - 0.025], [pw, 0.055, 0, -ph / 2 + 0.027], [0.034, ph, 0, 0], [pw, 0.026, 0, ph * 0.16]]) ag(new THREE.BoxGeometry(w, h, 0.045), dograM, x, y, 0, pen);
  const bugu = piksel(256, 320, (u, v) => { const k = Math.min(u, 1 - u, v * 0.7, 1 - v), n = fbm(u * 9, v * 9, 4); return [214, 226, 244, 215 * sat(1 - (k + (n - 0.5) * 0.22) / 0.11) + 16]; }, false);
  const cam = ag(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: bugu, color: '#66748f', transparent: true, depthWrite: false }), 0, 0, -0.005, pen, false); simdi.attach(cam); cam.userData.aoYok = true;
  // dış manzara
  const disariM = [manzara(false), manzara(true)].map((t) => new THREE.MeshBasicMaterial({ map: t })); disariM[0].color.setScalar(0.62); disariM[1].color.setScalar(0.95);
  const dis = [simdi, bahar].map((g, i) => ag(new THREE.PlaneGeometry(2.3, 2.67), disariM[i], -0.62, 2.02, -4.1, g, false));
  dis.forEach((d) => { d.receiveShadow = false; });
  { const m = std({ color: '#e8eef8', roughness: 0.8, emissive: '#5a6c94', emissiveIntensity: 0.25 }), g = yastikGeo(pw, 0.07, 0.16, { n: 20, s: 4 }); ag(g, m, PN.x, PN.y0 + 0.065, -OZ - 0.53, simdi); } // dışta biriken kar
  // perde: üst yarıda kısa, işlemeli
  const dantel = piksel(512, 256, (u, v) => { const t = (u * 22) % 1 - 0.5, alt = 0.05 + 0.045 * Math.cos(t * Math.PI * 2 + Math.PI); if (v < alt) return [232, 224, 206, 0]; const y = v - alt, ag2 = ((u * 150) % 1 < 0.45 || (v * 60) % 1 < 0.45) ? 1 : 0, bant2 = y < 0.03 || (y > 0.27 && y < 0.3), gul = Math.hypot(t * 0.9, (y - 0.15) * 7) < 0.36, dal = Math.hypot(((u * 11 + (Math.floor(v * 5) % 2) * 0.5) % 1) - 0.5, ((v * 5) % 1) - 0.5) < 0.17 && y > 0.32; return [...carp([236, 229, 212], 0.9 + 0.1 * gur(u * 200, v * 100)), bant2 || gul || dal ? 235 : y < 0.3 ? 60 + ag2 * 80 : 95 + ag2 * 70]; }, false);
  { const g = new THREE.PlaneGeometry(PN.w * 1.12, 0.22, 90, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 62 + Math.sin(p.getX(i) * 13)) * 0.013 * (1.15 - p.getY(i) * 1.5)); g.computeVertexNormals(); ag(g, std({ map: dantel, transparent: true, side: THREE.DoubleSide }), PN.x, PN.y1 - 0.09, -OZ + 0.045, grup); }
  { const a = ag(silindir(0.006, 0.006, PN.w * 1.24, 8), std({ color: '#8d8a80', metalness: 0.7, roughness: 0.4 }), PN.x, PN.y1 + 0.02, -OZ + 0.045, grup); a.rotation.z = Math.PI / 2; }
  // denizlikte teneke saksı: şimdi kuru dallar, çocukluğunda sardunya
  const teneke = piksel(256, 128, (u, v) => { const n = fbm(u * 10, v * 8, 4); let c = v > 0.72 || v < 0.16 ? [176, 132, 40] : Math.hypot((u * 3) % 1 - 0.5, (v - 0.44) * 1.2) < 0.2 ? [58, 84, 36] : [166, 44, 30]; if (n > 0.62) c = [112, 70, 44]; return carp(c, 0.7 + n * 0.45); });
  const saksi = [PN.x + 0.19, PN.y0 + 0.055, -OZ - 0.2]; ag(silindir(0.052, 0.05, 0.12, 24), std({ map: teneke, metalness: 0.35, roughness: 0.5 }), saksi[0], saksi[1] + 0.05, saksi[2], grup);
  const dalM = std({ color: '#5b4630' }), yesM = std({ color: '#4c7a34', side: THREE.DoubleSide, roughness: 0.7 }), kirM = std({ color: '#d2202a', side: THREE.DoubleSide, roughness: 0.6, emissive: '#5a0508', emissiveIntensity: 0.4 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + h2(i, 1) * 0.07, y = 0.1 + h2(i, 2) * 0.13, u = [Math.cos(a) * r, 0.1 + y, Math.sin(a) * r * 0.8]; for (const [g, m] of [[simdi, dalM], [bahar, yesM]]) { const d = ag(boru([[0, 0.09, 0], [u[0] * 0.3, 0.1 + y * 0.5, u[2] * 0.3], u], 0.0025, 10, 5), m, ...saksi, g); if (g === simdi) d.scale.y = 0.75; }
    for (let k = 0; k < 4; k++) { const y2 = ag(new THREE.CircleGeometry(0.021 + h2(i, k) * 0.012, 9), yesM, saksi[0] + u[0] * (0.4 + k * 0.2) + (h2(k, i) - 0.5) * 0.04, saksi[1] + 0.09 + y * (0.3 + k * 0.2), saksi[2] + u[2] * (0.4 + k * 0.2) + 0.012, bahar); y2.rotation.set(-0.9 + h2(i, k + 5), h2(i, k + 9) * 1.4 - 0.7, 0); }
    if (i % 2 === 0) for (let k = 0; k < 9; k++) { const c = ag(new THREE.CircleGeometry(0.011, 6), kirM, saksi[0] + u[0] + (h2(k, i + 20) - 0.5) * 0.045, saksi[1] + u[1] + (h2(k, i + 30) - 0.3) * 0.035, saksi[2] + u[2] + (h2(k, i + 40) - 0.5) * 0.035, bahar); c.rotation.set(h2(k, i) - 0.5, h2(i, k) * 2 - 1, 0); } }

  // ---- kapı: kalın tahta, demir mandal; arkasında karanlık aralık ve karlı dış kapı ----
  const tahta = (n, k = 1) => piksel(512, 1024, (u, v) => { const i = Math.floor(u * n), f = u * n - i, l = fbm(u * n * 9 + i * 13, v * 2.2 + i * 7, 4), l2 = gur(u * 220, v * 6 + i); return carp(karis([96, 68, 44], [128, 98, 66], l), k * (0.7 + l * 0.5 + l2 * 0.12) * (f < 0.025 || f > 0.975 ? 0.25 : 1) * (1 - 0.4 * Math.exp(-v / 0.06))); }, false);
  const kapiD = new THREE.Group(), kx = KP.x - KP.w / 2 + 0.05; kapiD.position.set(kx, 0.02, OZ + 0.06); grup.add(kapiD);
  // Dış yüz: kapı açılırken dışarının ışığı tahtada bembeyaz patlamasın; güçlü ışık tahtanın rengini koruyarak yumuşar, zayıf ışık aynı kalır
  const kapiDisM = std({ map: tahta(5), normalMap: kopya(ahsapN, 2, 2) }); kapiDisM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { float isik = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(material.diffuseColor, vec3(1.0)), 1e-4), as = max(isik - 0.06, 0.0), yum = min(isik, 0.06) + as / (1.0 + as / 0.07); reflectedLight.directDiffuse *= yum / max(isik, 1e-4); reflectedLight.directSpecular *= 0.06; }`); }; kapiDisM.customProgramCacheKey = () => 'kapi-dis-2';
  const kapiM = std({ map: tahta(5), normalMap: kopya(ahsapN, 2, 2) }), kw = KP.w - 0.1; ag(new THREE.BoxGeometry(kw, KP.h - 0.05, 0.045), [kapiM, kapiM, kapiM, kapiM, kapiDisM, kapiM], kw / 2, (KP.h - 0.05) / 2, 0, kapiD);
  for (const y of [0.32, 1.42]) ag(new THREE.BoxGeometry(kw * 0.94, 0.11, 0.03), kapiM, kw / 2, y, -0.036, kapiD); { const m = std({ color: '#2b2926', metalness: 0.7, roughness: 0.55 }); ag(new THREE.BoxGeometry(0.03, 0.16, 0.012), m, kw - 0.07, 0.95, -0.03, kapiD); const h = ag(boru([[0, -0.05, 0], [0, -0.035, -0.035], [0, 0.035, -0.035], [0, 0.05, 0]], 0.007, 14, 8), m, kw - 0.07, 0.95, -0.036, kapiD); h.castShadow = false; }
  const kasaM = std({ map: piksel(128, 768, (u, v) => { const n = fbm(u * 3 + 2, v * 22, 5), l = gur(u * 50, v * 9); return n > 0.56 ? carp([148, 92, 52], 0.65 + l * 0.5) : carp([214, 196, 164], 0.8 + n * 0.25 + l * 0.06); }, false), roughness: 0.95 }); for (const x of [KP.x - KP.w / 2 + 0.03, KP.x + KP.w / 2 - 0.03]) ag(new THREE.BoxGeometry(0.075, KP.h, 0.14), kasaM, x, KP.h / 2, OZ + 0.08, grup); ag(new THREE.BoxGeometry(KP.w, 0.08, 0.14), kasaM, KP.x, KP.h - 0.03, OZ + 0.08, grup); ag(new THREE.BoxGeometry(KP.w, 0.05, 0.2), kasaM, KP.x, 0.02, OZ + 0.08, grup);
  const aralikM = std({ map: duvarDoku(2.4, OH, 31), side: THREE.DoubleSide }); for (const [x, r] of [[KP.x - 0.75, Math.PI / 2], [KP.x + 0.75, -Math.PI / 2]]) { const a = ag(new THREE.PlaneGeometry(2.6, OH), aralikM, x, OH / 2, OZ + 1.7, grup); a.rotation.y = r; } ag(new THREE.PlaneGeometry(1.5, 2.6).rotateX(Math.PI / 2), aralikM, KP.x, OH - 0.1, OZ + 1.7, grup);
  { const g = new THREE.PlaneGeometry(2.2, 2.05, 160, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, (Math.sin(x * 44 + Math.sin(x * 9) * 1.4) * 0.03 + Math.sin(x * 17) * 0.02) * (1.1 - p.getY(i) * 0.35)); } g.computeVertexNormals(); const a = ag(g, std({ map: piksel(900, 840, (u, v) => { const n = fbm(u * 30, v * 30, 3), c2 = Math.hypot(((u * 14) % 1) - 0.5, ((v * 13) % 1) - 0.5) < 0.24 ? 1.08 : 0.94; return carp([214, 190, 146], c2 * (0.86 + n * 0.22)); }, false), side: THREE.DoubleSide, roughness: 0.95 }), KP.x + 0.6, 1.04, OZ + 1.35, grup); a.rotation.y = -Math.PI / 2; }
  const disKapi = [false, true].map((q) => new THREE.MeshBasicMaterial({ map: manzara(q) })); disKapi[0].color.setScalar(1.0); disKapi[1].color.setScalar(1.15);
  [simdi, bahar].forEach((g, i) => { const a = ag(new THREE.PlaneGeometry(4.6, 4.4), disKapi[i], KP.x - 0.1, 1.05, OZ + 5.2, g, false); a.rotation.y = Math.PI; a.receiveShadow = false; });

  [[simdi, '#a2b0d2', 0.95], [bahar, '#86ab3e', 0.95]].forEach(([g, r2, k]) => { const m = new THREE.MeshBasicMaterial({ color: r2 }); m.color.multiplyScalar(k); ag(new THREE.PlaneGeometry(4.6, 2.8).rotateX(-Math.PI / 2), m, KP.x, -0.02, OZ + 3.8, g, false).receiveShadow = false; }); toprak.scale.z = 0.88; toprak.position.z = 1.1;

  // ---- kuzine soba: alacalı kahverengi emaye, ateş gözü ızgaralı kapak, fırın, çekmece, döküm tabla, boru ve çamaşır teli ----
  const soba = new THREE.Group(); soba.position.set(SB[0], 0, SB[1]); grup.add(soba);
  const emayeM = (w, h, s2, koyu = 1) => new THREE.MeshPhysicalMaterial({ map: piksel(192, Math.max(48, Math.round((192 * h) / w)), (u, v) => { const k = Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h) / Math.min(w, h), n = fbm(u * 5 + s2, v * 5, 3); return carp(karis([58, 18, 8], [176, 82, 26], ara(0.02, 0.42, k + (n - 0.5) * 0.16)), koyu * (0.85 + n * 0.25)); }, false), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.09, metalness: 0.05 });
  const koyuEm = new THREE.MeshPhysicalMaterial({ color: '#2c0f08', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }), demir = std({ color: '#25221f', roughness: 0.55, metalness: 0.75 }), nikel = std({ color: '#c3bfb6', roughness: 0.2, metalness: 0.95 }), dokum = std({ color: '#3d4144', roughness: 0.62, metalness: 0.45, normalMap: kopya(sivaN, 1.6), normalScale: new THREE.Vector2(0.25, 0.25) });
  const yuvar = (w, h, q, S = new THREE.Shape()) => { const x = w / 2, y = h / 2; S.moveTo(-x + q, -y); S.lineTo(x - q, -y); S.quadraticCurveTo(x, -y, x, -y + q); S.lineTo(x, y - q); S.quadraticCurveTo(x, y, x - q, y); S.lineTo(-x + q, y); S.quadraticCurveTo(-x, y, -x, y - q); S.lineTo(-x, -y + q); S.quadraticCurveTo(-x, -y, -x + q, -y); return S; };
  // kabartmalı kapak: yuvarlak kenarlı levha (delikler: [x, y, w, h]), uv bütün levhaya yayılır
  const levha = (w, h, m, x, y, z, delik = [], kal = 0.014) => { const S = yuvar(w, h, 0.012); for (const [a2, b2, c2, d2] of delik) { const H = new THREE.Path(); H.absellipse(a2 - c2 / 2, b2, d2 / 2, d2 / 2, Math.PI / 2, Math.PI * 1.5, false); H.absellipse(a2 + c2 / 2, b2, d2 / 2, d2 / 2, -Math.PI / 2, Math.PI / 2, false); H.closePath(); S.holes.push(H); } const g = new THREE.ExtrudeGeometry(S, { depth: kal, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 10 }), p = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < p.count; i++) U.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return ag(g, m, x, y, z, soba); };
  const cerceve = (w, h, q, kal, m, x, y, z) => { const P = yuvar(w, h, q).getSpacedPoints(64); P.pop(); return ag(boru(P.map((p) => [p.x, p.y, 0]), kal, 160, 8, true), m, x, y, z, soba); };
  const SG = 0.7, ON = 0.2; // en, ön yüz (z)
  ag(new THREE.BoxGeometry(SG, 0.5, 0.39), koyuEm, 0, 0.36, 0, soba).name = 'govde'; ag(new THREE.BoxGeometry(SG - 0.02, 0.05, 0.37), koyuEm, 0, 0.095, 0, soba); for (const x of [-1, 1]) for (const z of [-1, 1]) ag(new THREE.BoxGeometry(0.07, 0.09, 0.05), koyuEm, x * (SG / 2 - 0.05), 0.05, z * 0.15, soba);
  // sol: ateş kapağı, beş panjurlu; panjurların altından ateş görünür
  const ates = atesM(), PX = -0.215, dl = [-0.17, -0.085, 0, 0.085, 0.17].map((y) => [0, y - 0.014, 0.165, 0.021]); { const p = ag(new THREE.PlaneGeometry(0.24, 0.42), ates, PX, 0.365, ON + 0.001, soba, false); p.receiveShadow = false; } levha(0.255, 0.475, emayeM(0.255, 0.475, 1), PX, 0.365, ON + 0.006, dl);
  for (const y of [-0.17, -0.085, 0, 0.085, 0.17]) { const c = cerceve(0.2, 0.052, 0.014, 0.0045, emayeM(0.2, 0.05, 3, 1.15), PX, 0.365 + y, ON + 0.024); c.castShadow = false; const k = ag(boru([[-0.094, 0.009, 0], [-0.05, 0.007, 0.012], [0.05, 0.007, 0.012], [0.094, 0.009, 0]], 0.0062, 24, 8), emayeM(0.2, 0.03, 5, 1.2), PX, 0.365 + y, ON + 0.022, soba); k.scale.y = 1.3; }
  // sağ: üst şerit, camlı fırın, çekmece
  const FX = 0.135, em2 = emayeM(0.42, 0.21, 7), kabart = (P, k = 0.0032, m = em2) => { const c = ag(boru(P, k, P.length * 8, 7), m, 0, 0, ON + 0.026, soba); c.castShadow = false; return c; };
  levha(0.415, 0.05, emayeM(0.415, 0.05, 9), FX, 0.577, ON + 0.004); for (const s2 of [-1, 1]) cerceve(0.15, 0.02, 0.008, 0.0035, em2, FX + s2 * 0.1, 0.577, ON + 0.022);
  levha(0.41, 0.225, koyuEm, FX, 0.427, ON + 0.004); cerceve(0.4, 0.215, 0.014, 0.0058, nikel, FX, 0.427, ON + 0.026); levha(0.37, 0.185, em2, FX, 0.425, ON + 0.012); const camF = new THREE.MeshPhysicalMaterial({ color: '#0c0f10', roughness: 0.07, clearcoat: 1, emissive: '#7a2405', emissiveIntensity: 0.35 }); levha(0.21, 0.082, camF, FX, 0.42, ON + 0.024, [], 0.004); cerceve(0.216, 0.088, 0.012, 0.0045, em2, FX, 0.42, ON + 0.033); { const c = cerceve(0.13, 0.045, 0.022, 0.0011, nikel, FX, 0.42, ON + 0.034); c.castShadow = false; }
  for (const s2 of [-1, 1]) { for (const y of [0.375, 0.465]) ag(new THREE.TorusGeometry(0.0125, 0.0035, 8, 24), em2, FX + s2 * 0.152, y, ON + 0.03, soba); kabart([[FX + s2 * 0.152, 0.391, 0.004], [FX + s2 * 0.144, 0.42, 0.004], [FX + s2 * 0.152, 0.449, 0.004]], 0.004); } for (const x of [-0.09, 0, 0.09]) ag(new THREE.TorusGeometry(0.0095, 0.003, 8, 20), em2, FX + x, 0.349, ON + 0.03, soba); ag(boru([[-0.055, 0, 0], [-0.045, 0, 0.022], [0.045, 0, 0.022], [0.055, 0, 0]], 0.0055, 20, 8), nikel, FX, 0.497, ON + 0.026, soba);
  levha(0.415, 0.145, emayeM(0.415, 0.145, 13), FX, 0.217, ON + 0.004); cerceve(0.365, 0.1, 0.022, 0.0042, em2, FX, 0.217, ON + 0.024); kabart([[FX - 0.062, 0.217, 0], [FX, 0.234, 0], [FX + 0.062, 0.217, 0], [FX, 0.2, 0], [FX - 0.062, 0.217, 0]]); for (const s2 of [-1, 1]) kabart([[FX + s2 * 0.105, 0.236, 0], [FX + s2 * 0.14, 0.217, 0], [FX + s2 * 0.105, 0.198, 0]]);
  // döküm tabla, göz kapakları, arka siper
  { const S = yuvar(SG + 0.07, 0.47, 0.02), g = new THREE.ExtrudeGeometry(S, { depth: 0.018, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3 }).rotateX(-Math.PI / 2); ag(g, dokum, 0, 0.618, 0, soba); for (const [x, z, q] of [[-0.2, 0.0, 0.105], [-0.2, 0.0, 0.055], [0.1, 0.03, 0.09]]) { const c = ag(new THREE.TorusGeometry(q, 0.0028, 6, 44).rotateX(Math.PI / 2), demir, x, 0.642, z, soba); c.castShadow = false; } ag(new THREE.BoxGeometry(SG - 0.02, 0.05, 0.012), nikel, 0, 0.67, -0.215, soba); }
  soba.userData.kul = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.3, 0.03) }); ag(new THREE.BoxGeometry(0.2, 0.004, 0.004), soba.userData.kul, PX, 0.121, ON - 0.002, soba, false);
  // boru: parlak kahverengi emaye, ek yerlerinde alüminyum bant; üstte dirsekle duvara girer
  const boruM = new THREE.MeshPhysicalMaterial({ color: '#34110c', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }), bant = std({ color: '#d5d2cb', metalness: 0.75, roughness: 0.42, normalMap: kopya(sivaN, 3, 0.4), normalScale: new THREE.Vector2(0.5, 0.5) }), BX = SB[0] + 0.17, bz = SB[1] - 0.06, BR = 0.057, BY = 2.06;
  ag(silindir(BR, BR, BY - 0.12 - 0.64, 36), boruM, BX, (0.64 + BY - 0.12) / 2, bz, grup); { const q = ag(new THREE.TorusGeometry(0.12, BR, 22, 24, Math.PI / 2), boruM, BX, BY - 0.12, bz - 0.12, grup); q.rotation.y = -Math.PI / 2; } ag(silindir(BR, BR, 0.3, 30).rotateX(Math.PI / 2), boruM, BX, BY, bz - 0.12 - 0.15, grup);
  for (const [y, h] of [[1.14, 0.034], [1.44, 0.014], [1.58, 0.014], [1.86, 0.05]]) ag(silindir(BR + 0.0015, BR + 0.0015, h, 36), bant, BX, y, bz, grup); ag(donel([[BR, 0], [BR + 0.006, 0], [BR + 0.006, 0.05], [BR, 0.05]], 36), boruM, BX, 0.645, bz, grup); ag(donel([[BR, 0], [0.105, 0.004], [0.11, 0.012], [BR, 0.016]], 32).rotateX(Math.PI / 2), boruM, BX, BY, -OZ + 0.02, grup);
  { // boruya kelepçeli çamaşır teli: yelpaze çubuklar, turuncu uçlar; altında asılı maşa
    const T0 = new THREE.Group(); T0.position.set(BX - BR - 0.02, 1.53, bz + 0.05); grup.add(T0); const tel0 = std({ color: '#8b8d90', metalness: 0.9, roughness: 0.35 }), uc0 = std({ color: '#d98a1e', roughness: 0.5 }); ag(new THREE.BoxGeometry(0.03, 0.075, 0.03), std({ color: '#6b4a33', roughness: 0.6 }), 0, 0, 0, T0); ag(new THREE.TorusGeometry(BR + 0.004, 0.004, 8, 30).rotateX(Math.PI / 2), nikel, BR + 0.02, 0.0, -0.05, T0);
    for (const [ax, ay, L] of [[-0.75, 0.62, 0.17], [-0.97, 0.24, 0.27], [-0.99, 0.1, 0.33], [-1, -0.05, 0.33], [-0.96, -0.2, 0.26]]) { const q = new THREE.Vector3(ax, ay, 0.32 - Math.abs(ay) * 0.3).normalize().multiplyScalar(L); ag(boru([[0, ay * 0.03, 0], [q.x * 0.5, q.y * 0.5 + 0.004, q.z * 0.5], q.toArray()], 0.0024, 12, 6), tel0, 0, 0, 0, T0); const k = ag(new THREE.CapsuleGeometry(0.0045, 0.016, 4, 10), uc0, q.x, q.y, q.z, T0); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().normalize()); }
    ag(boru([[-0.03, -0.01, 0.01], [-0.05, -0.12, 0.012], [-0.036, -0.2, 0.012], [-0.044, -0.32, 0.012]], 0.0022, 24, 6), demir, 0, 0, 0, T0); ag(new THREE.CapsuleGeometry(0.009, 0.06, 4, 12), std({ color: '#a8763f', roughness: 0.6 }), -0.044, -0.36, 0.012, T0); ag(boru([[-0.01, -0.02, 0.012], [-0.03, -0.1, 0.02], [-0.018, -0.16, 0.02], [-0.006, -0.1, 0.02], [-0.008, -0.03, 0.014]], 0.002, 24, 6), demir, 0, 0, 0, T0);
  }
  // soba altı parlak sac, odun kovası
  ag(new THREE.BoxGeometry(0.98, 0.014, 0.74), koyuEm, SB[0] + 0.02, 0.012, SB[1] + 0.12, grup);
  { const kx2 = SB[0] + 0.6, kz = SB[1] + 0.12, odunM = std({ map: kopya(ahsapR, 1, 1), color: '#8a6a4a', normalMap: kopya(ahsapN, 1, 1) }), kesit = std({ color: '#b08a5c' }); ag(donel([[0, 0.01], [0.11, 0.01], [0.145, 0.25], [0.15, 0.255], [0.14, 0.255]], 30), std({ color: '#6d7073', metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }), kx2, 0, kz, grup); for (let i = 0; i < 6; i++) { const o = ag(silindir(0.028 + h2(i, 4) * 0.012, 0.032, 0.36, 9), [odunM, kesit, kesit], kx2 + (h2(i, 5) - 0.5) * 0.14, 0.24, kz + (h2(i, 6) - 0.5) * 0.14, grup); o.rotation.set((h2(i, 7) - 0.5) * 0.5, i, (h2(i, 8) - 0.5) * 0.5); } }

  // ---- çaydanlık ----
  const alu = std({ color: '#b9b8b2', roughness: 0.3, metalness: 0.92, side: THREE.DoubleSide }), siyahM = std({ color: '#191614', roughness: 0.5 });
  function demlik(r, h, kapak) { const g = new THREE.Group(); ag(donel([[0, 0], [r * 0.92, 0], [r, h * 0.12], [r * 1.02, h * 0.45], [r * 0.9, h * 0.82], [r * 0.74, h], [r * 0.78, h * 1.03]], 40), alu, 0, 0, 0, g); if (kapak) { ag(donel([[r * 0.76, h * 1.02], [r * 0.6, h * 1.12], [r * 0.2, h * 1.2], [0, h * 1.21]], 36), alu, 0, 0, 0, g); ag(new THREE.SphereGeometry(r * 0.17, 16, 12), std({ color: '#c0201c', roughness: 0.3 }), 0, h * 1.32, 0, g); }
    ag(boru([[-r * 0.9, h * 0.3, 0], [-r * 1.3, h * 0.45, 0], [-r * 1.42, h * 0.8, 0], [-r * 1.72, h * 0.98, 0]], r * 0.13, 20, 10), alu, 0, 0, 0, g); ag(boru([[r * 0.86, h * 0.88, 0], [r * 1.5, h * 0.92, 0], [r * 1.58, h * 0.5, 0], [r * 1.02, h * 0.28, 0]], r * 0.1, 22, 8), siyahM, 0, 0, 0, g); return g; }
  const cay = new THREE.Group(); cay.position.set(-0.2, 0.643, 0.02); cay.rotation.y = -0.5; soba.add(cay); cay.add(demlik(0.088, 0.115, false)); { const u = demlik(0.064, 0.088, true); u.position.y = 0.117; cay.add(u); }
  // iki güğüm: önde kalaylı, arkada kararmış bakır
  const gugum = (b, m, kap, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0.643, z); g.rotation.y = ry; g.scale.setScalar(b); soba.add(g); ag(donel([[0, 0], [0.078, 0], [0.082, 0.012], [0.079, 0.03], [0.074, 0.09], [0.062, 0.15], [0.046, 0.19], [0.041, 0.215], [0.043, 0.225], [0.041, 0.235], [0.044, 0.262], [0.05, 0.268]], 44), m, 0, 0, 0, g); ag(donel([[0.052, 0.266], [0.05, 0.274], [0.03, 0.3], [0.012, 0.316], [0, 0.318]], 40), kap, 0, 0, 0, g); ag(boru([[0.044, 0.25, 0], [0.085, 0.255, 0], [0.104, 0.215, 0], [0.098, 0.15, 0], [0.068, 0.12, 0]], 0.0055, 26, 8), kap, 0, 0, 0, g); ag(new THREE.SphereGeometry(0.009, 14, 10), kap, 0.05, 0.283, 0, g); };
  const bakirD = (k, a2, b2) => std({ map: piksel(128, 256, (u, v) => { const n = fbm(u * 8 + k, v * 9, 4), c2 = Math.abs(((v * 46) % 1) - 0.5); return carp(karis(a2, b2, sat(n * 1.6 - 0.4)), 0.78 + n * 0.3 + c2 * 0.08); }), metalness: 0.85, roughness: 0.38, side: THREE.DoubleSide }); { const k1 = bakirD(1, [142, 134, 126], [84, 72, 64]), k2 = bakirD(5, [92, 52, 40], [44, 26, 22]); gugum(0.86, k1, k1, -0.03, 0.035, -0.45); gugum(1.02, k2, k2, 0.03, -0.1, -0.3); }
  const buhar = []; const buharEkle = (g, x, y, z, w, h, k, s) => { const m = buharM(); m.uniforms.k.value = k; m.uniforms.s.value = s; const a = ag(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m, x, y, z, g, false); a.receiveShadow = false; a.renderOrder = 5; a.userData.aoYok = true; buhar.push(a); return a; };

  // ---- halı, minder, yastıklar, duvar halısı ----
  { const g = new THREE.PlaneGeometry(2.5, 1.75, 90, 64).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.012 + Math.max(0, fbm(x * 1.6 + 3, z * 2.4, 3) - 0.56) * 0.09); } g.computeVertexNormals(); const h = ag(g, std({ map: dokuma(170, 119, 'hali', { gobek: 1, s: 2, asinma: 0.45 }), normalMap: kopya(haliN, 9, 6), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 1 }), -0.35, 0, 0.12, grup); h.name = 'hali'; }
  { const kare2 = piksel(640, 960, (u, v, i, j) => { const e = (q) => { const m = ((q % 160) + 160) % 160; return m < 52 ? 0 : m < 80 ? 1 : m < 132 ? 2 : 1; }, R3 = [[34, 28, 26], [150, 112, 72], [206, 180, 136]], a2 = R3[e(i)], b2 = R3[e(j)], c2 = (i + j) & 3, n = fbm(u * 9, v * 13, 4); return carp(c2 < 2 ? a2 : b2, (0.82 + n * 0.32) * (0.9 + 0.1 * ((i + j) & 1)) * (0.94 + h2(i >> 1, j >> 1) * 0.1)); }, false);
    for (const [x, z, ry, w, l] of [[0.42, -0.55, 0.06, 0.74, 1.15], [KP.x + 0.05, 1.36, 1.5, 0.72, 1.12]]) { const g = new THREE.PlaneGeometry(w, l, 40, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.026 + Math.max(0, fbm(p.getX(i) * 2 + x * 7, p.getZ(i) * 3, 3) - 0.52) * 0.12); g.computeVertexNormals(); const q = ag(g, std({ map: kare2, normalMap: kopya(haliN, 4, 6), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 1, side: THREE.DoubleSide }), x, 0, z, grup); q.rotation.y = ry; } }
  const kumas = (t, k) => { t.repeat.set(k, k); return t; }, haliNN = kopya(haliN, 6), dokumaM = (p, k, o = {}) => std({ map: kumas(dokuma(72, 72, p, { gobek: 2, kenar: false, ...o }), k), normalMap: haliNN, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 1 });
  const minM = dokumaM('minder', 2.2), mx = -0.6, mz = -1.5; ag(yastikGeo(1.46, 0.155, 0.7, { n: 56, sis: 0.85, coku: [ODA.adam[0] - mx, ODA.adam[1] - mz, 0.3, 0.035], s: 2 }), minM, mx, MU - 0.07, mz, grup);
  const y1M = dokumaM('yastik1', 2.6, { s: 4 }), y2M = dokumaM('yastik2', 2.6, { s: 9 });
  for (const [x, m, r, w] of [[-1.08, y1M, 0.05, 0.48], [-0.57, y2M, -0.04, 0.5], [-0.08, y1M, 0.03, 0.42]]) { const a = ag(yastikGeo(w, 0.15, 0.4, { n: 26, s: x * 9 }), m, x, 0.335, -1.785, grup); a.rotation.set(Math.PI / 2 - 0.2, 0, r); }
  { const g = new THREE.PlaneGeometry(1.56, 0.84, 60, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.034 + Math.sin(p.getX(i) * 5.3) * 0.006 + (gur(p.getX(i) * 4, p.getY(i) * 3) - 0.5) * 0.012); g.computeVertexNormals(); ag(g, std({ map: geyikliHali(), normalMap: kopya(haliN, 6, 3), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 1 }), -0.63, 0.73, -OZ, grup);
    const sacak = std({ color: '#a9853e' }), n = 86, im = new THREE.InstancedMesh(silindir(0.0035, 0.0022, 0.05, 5), sacak, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) M.makeRotationZ((h2(i, 1) - 0.5) * 0.3).setPosition(-0.63 - 0.77 + (1.54 * i) / (n - 1), 0.29, -OZ + 0.04), im.setMatrixAt(i, M); grup.add(im); }

  // ---- duvarda: gaz lambası ve eski çerçeve (kişi değil, silik gölge) ----
  { const L = new THREE.Group(); L.position.set(-1.0, 1.42, -OZ + 0.1); grup.add(L); const pirinc = std({ color: '#8a6a30', metalness: 0.85, roughness: 0.38 }), sise = new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.22, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false }); ag(donel([[0, 0], [0.045, 0], [0.056, 0.02], [0.05, 0.05], [0.02, 0.062], [0.022, 0.08], [0, 0.08]], 32), pirinc, 0, 0, 0, L); ag(donel([[0.02, 0.08], [0.034, 0.115], [0.03, 0.15], [0.018, 0.185], [0.017, 0.25]], 28), sise, 0, 0, 0, L, false); ag(new THREE.CylinderGeometry(0.075, 0.075, 0.006, 32).rotateX(Math.PI / 2), nikel, 0, 0.12, -0.05, L); ag(new THREE.BoxGeometry(0.014, 0.2, 0.006), demir, 0, 0.09, -0.055, L); }
  { const foto = piksel(240, 300, (u, v) => { const n = fbm(u * 40, v * 40, 2), g = (x, y, a, b) => Math.exp(-(((u - x) / a) ** 2 + ((v - y) / b) ** 2)); let k = 0.62 + v * 0.16 + (n - 0.5) * 0.08; k -= 0.6 * sat(g(0.42, 0.72, 0.1, 0.1) * 1.5 + g(0.42, 0.3, 0.2, 0.33) * 1.6 + g(0.66, 0.5, 0.065, 0.065) * 1.5 + g(0.67, 0.2, 0.12, 0.22) * 1.5); k += 0.2 * (g(0.42, 0.71, 0.05, 0.06) + g(0.66, 0.49, 0.035, 0.04)); return carp([228, 200, 156], sat(k)); }, false); const F = new THREE.Group(); F.position.set(-1.36, 1.5, -OZ + 0.045); F.rotation.set(-0.06, 0, 0.025); grup.add(F); const cer = std({ map: tahta(1, 0.7) }); for (const [w, h, x, y] of [[0.26, 0.022, 0, 0.15], [0.26, 0.022, 0, -0.15], [0.022, 0.32, -0.12, 0], [0.022, 0.32, 0.12, 0]]) ag(new THREE.BoxGeometry(w, h, 0.022), cer, x, y, 0, F); ag(new THREE.PlaneGeometry(0.225, 0.285), std({ map: foto, roughness: 0.35 }), 0, 0, 0, F); }

  // ---- sini ve çay takımı ----
  const camM = new THREE.MeshPhysicalMaterial({ color: '#eef4f6', transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide, depthWrite: false }), cayM = new THREE.MeshPhysicalMaterial({ color: '#1c0401', roughness: 0.1, envMapIntensity: 0.5 }), cayK = { value: 0.2 };
  cayM.onBeforeCompile = (sh) => { sh.uniforms.uCay = cayK; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCay;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat cd = abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += mix(vec3(.62, .085, .006), vec3(.10, .006, .0006), smoothstep(.0, .62, cd)) * uCay;'); }; cayM.customProgramCacheKey = () => 'eski-ev-cay-1';
  const BP = [[0, 0.001], [0.0205, 0.001], [0.0225, 0.006], [0.0215, 0.02], [0.0172, 0.04], [0.0182, 0.055], [0.0238, 0.078], [0.0258, 0.09]], bardakG = donel(BP, 28), icG = donel([[0, 0.006], [0.019, 0.006], [0.0198, 0.02], [0.0157, 0.04], [0.0167, 0.055], [0.0212, 0.072], [0, 0.072]], 28), tabakG = donel([[0, 0.003], [0.026, 0.003], [0.045, 0.009], [0.055, 0.015], [0.056, 0.0165], [0.044, 0.011], [0, 0.006]], 36);
  const tabakM = std({ map: piksel(256, 32, (u, v) => ((u * 12) % 1 < 0.5 && v > 0.55 && v < 0.8 ? [172, 28, 30] : [236, 232, 222])), roughness: 0.25 });
  const bardak = (tabak = true) => { const g = new THREE.Group(); if (tabak) ag(tabakG, tabakM, 0, 0, 0, g); const y = tabak ? 0.006 : 0; ag(icG, cayM, 0, y, 0, g, false).renderOrder = 2; const c = ag(bardakG, camM, 0, y, 0, g, false); c.renderOrder = 3; c.userData.aoYok = true; return g; };
  const SN = [-0.36, -0.7], sini = new THREE.Group(); sini.position.set(SN[0], 0.022, SN[1]); grup.add(sini);
  ag(donel([[0, 0.006], [0.2, 0.006], [0.215, 0.012], [0.232, 0.03], [0.24, 0.031], [0.236, 0.026], [0.22, 0.004], [0, 0]], 64), std({ map: piksel(512, 128, (u, v) => { const n = fbm(u * 30, v * 10, 4), m = v < 0.5 && Math.abs(((u * 24) % 1) - 0.5) < 0.16 + 0.2 * Math.sin(v * 60) ? 0.8 : 1; return carp(karis([186, 108, 62], [120, 84, 58], sat(n * 1.5 - 0.4)), m * (0.78 + n * 0.35)); }), metalness: 0.88, roughness: 0.36, side: THREE.DoubleSide }), 0, 0, 0, sini);
  { const g = new THREE.Group(); g.position.set(0.1, 0.006, -0.04); sini.add(g); ag(donel([[0, 0], [0.032, 0], [0.043, 0.02], [0.046, 0.044]], 32), camM, 0, 0, 0, g, false); const sm = std({ color: '#f3f1ea', roughness: 0.55 }); for (let i = 0; i < 12; i++) { const k = ag(new THREE.BoxGeometry(0.014, 0.012, 0.014), sm, (h2(i, 1) - 0.5) * 0.045, 0.012 + (i >> 2) * 0.011, (h2(i, 2) - 0.5) * 0.045, g); k.rotation.set(h2(i, 3), i, h2(i, 4)); } }
  { const t = ag(tabakG, tabakM, -0.07, 0.006, 0.07, sini); t.name = 'bos_tabak'; const k = ag(new THREE.SphereGeometry(0.011, 14, 10).scale(1, 0.3, 1.5), nikel, -0.045, 0.021, 0.085, sini); k.castShadow = false; ag(boru([[-0.045, 0.022, 0.07], [-0.055, 0.023, 0.04], [-0.07, 0.024, 0.0]], 0.0016, 10, 6), nikel, 0, 0, 0, sini); simdi.attach(t); }
  // çocukluk: sinide altı bardak, tandır ekmeği, peynir tabağı
  const siniB = new THREE.Group(); siniB.position.copy(sini.position); bahar.add(siniB); [[-0.14, 0.06], [-0.05, 0.14], [0.07, 0.13], [0.16, 0.05], [-0.15, -0.06], [0.0, 0.03]].forEach(([x, z], i) => { const b = bardak(); b.position.set(x, 0.006, z); b.rotation.y = i; siniB.add(b); if (i % 2) buharEkle(b, 0, 0.078, 0, 0.09, 0.14, 0.16, i * 3.3); });
  { const em = std({ map: piksel(256, 256, (u, v) => { const n = fbm(u * 9, v * 9, 4), k = fbm(u * 26, v * 26, 3); return carp(karis([222, 184, 128], [122, 72, 34], sat((k - 0.55) * 4)), 0.8 + n * 0.35); }) }); for (let i = 0; i < 3; i++) { const e = ag(yastikGeo(0.2, 0.02, 0.13, { n: 18, s: i + 5 }), em, -0.03 + i * 0.012, 0.018 + i * 0.013, -0.12, siniB); e.rotation.y = i * 0.35 - 0.2; } }
  // adamın elindeki bardak (yerini çekim betiği verir)
  const elBardak = bardak(false); grup.add(elBardak); const elBuhar = buharEkle(elBardak, 0, 0.08, 0, 0.12, 0.13, 0.13, 1.7);
  buharEkle(cay, -0.105, 0.225, 0, 0.12, 0.34, 0.5, 5.1); buharEkle(cay, -0.15, 0.115, 0, 0.13, 0.42, 0.42, 8.2);

  // ---- çocukluktan kalan köşe: tel araba, bilyeler, topaç, küçük kara lastikler ----
  const OY = [-1.66, -1.02], tel = std({ color: '#7d7a74', metalness: 0.85, roughness: 0.42 }), kose = new THREE.Group(); kose.position.set(OY[0], 0, OY[1]); kose.rotation.y = 0.55; grup.add(kose);
  const yerY = (x, z) => (fbm(x * 2, ((z - 1.1) / 0.88) * 2, 3) - 0.6) * 0.02, yereKoy = (o) => { o.updateWorldMatrix(true, true); const k = new THREE.Box3().setFromObject(o, true), c = k.getCenter(new THREE.Vector3()); o.position.y += yerY(c.x, c.z) - k.min.y - 0.0004; return o; }; // toprak zeminin yüksekliği (yukarıdaki toprak ağıyla aynı formül)
  const T = (P, r = 0.0017, kap = false) => ag(boru(P, r, P.length * 7, 6, kap), tel, 0, 0, 0, kose), dik = (P) => { for (let i = 0; i < P.length - 1; i++) { const a = new THREE.Vector3(...P[i]), b = new THREE.Vector3(...P[i + 1]), g = silindir(0.0018, 0.0018, a.distanceTo(b), 6), m = ag(g, tel, 0, 0, 0, kose); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); } };
  for (const z of [-0.045, 0.045]) dik([[-0.12, 0.035, z], [0.12, 0.035, z], [0.12, 0.066, z], [0.055, 0.07, z], [0.03, 0.112, z], [-0.05, 0.112, z], [-0.075, 0.07, z], [-0.12, 0.068, z], [-0.12, 0.035, z]]); for (const [x, y] of [[-0.12, 0.035], [0.12, 0.035], [0.12, 0.066], [0.055, 0.07], [0.03, 0.112], [-0.05, 0.112], [-0.075, 0.07], [-0.12, 0.068]]) dik([[x, y, -0.045], [x, y, 0.045]]);
  const tekM = std({ color: '#1e1c1b', roughness: 0.75 }), kapakM = std({ color: '#b2332a', metalness: 0.5, roughness: 0.4 }); for (const x of [-0.078, 0.078]) { dik([[x, 0.026, -0.066], [x, 0.026, 0.066]]); for (const z of [-0.062, 0.062]) { ag(new THREE.TorusGeometry(0.02, 0.0065, 10, 26), tekM, x, 0.026, z, kose); ag(new THREE.CylinderGeometry(0.016, 0.0175, 0.006, 21).rotateX(Math.PI / 2), kapakM, x, 0.026, z, kose); } }
  T([[0.03, 0.112, 0], [-0.1, 0.24, 0.0], [-0.27, 0.38, 0.01], [-0.38, 0.44, 0.015]], 0.0022); { const a = ag(new THREE.TorusGeometry(0.052, 0.0024, 8, 40), tel, -0.415, 0.462, 0.016, kose); a.rotation.set(0, Math.PI / 2, 0); a.rotation.z = 0.7; } // uzun direksiyon teli, duvara dayalı
  [['#2f6fae', 0.13, 0.12], ['#3a8a4a', 0.17, 0.09], ['#c9862c', 0.1, 0.17], ['#b9c7cf', 0.2, 0.155]].forEach(([c, x, z]) => { yereKoy(ag(new THREE.SphereGeometry(0.0095, 28, 20), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, emissive: c, emissiveIntensity: 0.05 }), x, 0.0095, z, kose)); });
  { const t = ag(donel([[0, 0], [0.003, 0.004], [0.006, 0.012], [0.026, 0.04], [0.027, 0.052], [0.02, 0.06], [0.006, 0.063], [0.005, 0.076], [0, 0.077]], 28), std({ map: piksel(64, 128, (u, v) => ((v * 9) % 1 < 0.35 && v > 0.4 ? [168, 52, 36] : [170, 126, 78])), roughness: 0.55 }), -0.02, 0.026, 0.16, kose); t.rotation.set(1.16, 0, 0.5); t.scale.setScalar(0.72); yereKoy(t); }
  kose.traverse((o) => { if (o.isMesh) o.material.shadowSide = THREE.FrontSide; }); // yere değen küçük nesne: arka yüzden gölge, değme noktasında ışık sızdırıyordu
  const lastik = (boy, renk, icRenk, parlak = 0.45, yuk = 1) => { // topuktan (s=0) uca (s=1) kesitler; ağız s 0,05–0,56 arasında açık
    const G = new THREE.Group(), N = 44, M = 9, en = (q) => 0.158 * Math.pow(Math.sin(Math.PI * Math.pow(q * 0.955 + 0.03, 0.8)), 0.36) * kar2(0.8, 1.08, yum(sat(q * 1.35))) * (1 - 0.16 * ara(0.75, 1, q)), ey = (q) => yuk * 0.235 * kar2(1, 0.47, ara(0.32, 0.86, q)) * (1 - 0.72 * Math.pow(sat((q - 0.86) / 0.14), 2)), ac = (q) => (q > 0.07 && q < 0.56 ? 0.62 * Math.pow(Math.sin((Math.PI * (q - 0.07)) / 0.49), 0.4) : 0), orta = (q) => 0.03 * Math.sin(q * 3.1);
    const nk = (q, a2) => [(orta(q) + en(q) * Math.sign(Math.cos(a2)) * Math.pow(Math.abs(Math.cos(a2)), 0.75)) * boy, (0.055 + ey(q) * Math.pow(Math.sin(a2), 0.8)) * boy, (q - 0.5) * boy], P = [], I = [];
    for (const yan of [0, 1]) { const b0 = P.length / 3; for (let i = -1; i <= N + 1; i++) { const q = sat(i / N), g2 = ac(q), a0 = yan ? Math.PI : 0, a1 = Math.PI / 2 + (yan ? g2 : -g2); for (let j = 0; j <= M; j++) { const k = nk(q, kar2(a0, a1, j / M)); if (i < 0 || i > N) { k[0] = orta(q) * boy; k[2] += (i < 0 ? -0.012 : 0.012) * boy; } P.push(...k); } } for (let i = 0; i < N + 2; i++) for (let j = 0; j < M; j++) { const c2 = b0 + i * (M + 1) + j; I.push(c2, c2 + 1, c2 + M + 2, c2, c2 + M + 2, c2 + M + 1); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = mergeVertices(g, 1e-5); g.computeVertexNormals(); const m = std({ color: renk, roughness: parlak, side: THREE.DoubleSide }); ag(g, m, 0, 0, 0, G);
    const ag3 = []; for (let i = 0; i <= 18; i++) { const q = 0.07 + (0.49 * i) / 18; ag3.push(nk(q, Math.PI / 2 - ac(q))); } for (let i = 17; i > 0; i--) { const q = 0.07 + (0.49 * i) / 18; ag3.push(nk(q, Math.PI / 2 + ac(q))); } ag(boru(ag3, 0.011 * boy, 90, 7, true), m, 0, 0, 0, G);
    const S = new THREE.Shape(), T2 = []; for (let i = 0; i <= N; i++) T2.push([(orta(i / N) + en(i / N) * 1.05) * boy, (i / N - 0.5) * 1.02 * boy]); for (let i = N; i >= 0; i--) T2.push([(orta(i / N) - en(i / N) * 1.05) * boy, (i / N - 0.5) * 1.02 * boy]); T2.forEach(([x, z], i) => (i ? S.lineTo(x, -z) : S.moveTo(x, -z))); const tg = new THREE.ExtrudeGeometry(S, { depth: 0.05 * boy, bevelEnabled: true, bevelSize: 0.006 * boy, bevelThickness: 0.006 * boy, bevelSegments: 2 }).rotateX(-Math.PI / 2); ag(tg, m, 0, 0.006 * boy, 0, G);
    const ic2 = new THREE.ShapeGeometry(S).rotateX(-Math.PI / 2).scale(0.9, 1, 0.93); ag(ic2, std({ color: icRenk, roughness: 1, side: THREE.DoubleSide }), 0, 0.068 * boy, 0, G, false); return G; };
  const cift = (boy, renk, ic, x, z, r, ust, y = 0.028, par = 0.45, yuk = 1) => { for (const s of [-1, 1]) { const a = lastik(boy, renk, ic, par, yuk); a.scale.x = s; a.position.set(x + Math.cos(r) * s * 0.2 * boy, y, z - Math.sin(r) * s * 0.2 * boy + s * 0.012); a.rotation.y = r + s * 0.09; ust.add(a); if (y === 0) yereKoy(a); } }; // y = 0: kilim dışında, toprağın üstünde
  cift(0.155, '#161514', '#7a2320', -1.5, -1.36, 0.2, grup, 0);
  // eşikte: şimdi tek çift, çocukluğunda ev dolu
  const kendi = new THREE.Group(); grup.add(kendi); cift(0.3, '#4a3527', '#7a6650', KP.x + 0.02, OZ - 0.34, 0.1, kendi, 0.03, 0.7, 1.45); const kalabalik = [[0.25, '#161514', '#7a2320', -0.42, 0.33, 0.25], [0.17, '#8c2a2a', '#d8c8a8', 0.31, 0.27, -0.2], [0.15, '#161514', '#7a2320', 0.24, 0.52, 0.5], [0.28, '#3b2a1e', '#5a4634', -0.36, 0.62, -0.3], [0.23, '#5a2f52', '#cbb893', 0.02, 0.6, 0.05], [0.19, '#1d3a57', '#c9b78e', -0.72, 0.4, 0.6], [0.14, '#b08a2a', '#efe0bf', 0.52, 0.5, -0.5], [0.26, '#161514', '#7a2320', 0.72, 0.24, -0.15]]; for (const [b, r, i, x, z, d] of kalabalik) cift(b, r, i, KP.x + x, OZ - z, d, bahar, x > 0.65 || x < -0.65 ? 0 : 0.028);

  // ---- ışıklar: pencere (kış alacası / bahar güneşi), ateş, dolgu ----
  const spot = (renk, x, y, z, hx, hy, hz, aci, pen2, golge) => { const s = new THREE.SpotLight(renk, 0, 0, aci, pen2, 2); s.position.set(x, y, z); s.target.position.set(hx, hy, hz); grup.add(s, s.target); if (golge) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.012; s.shadow.camera.near = 0.5; s.shadow.camera.far = 14; } return s; };
  const gunes = spot('#ffd9a0', PN.x - 1.7, 5.85, -OZ - 4.1, PN.x + 0.12, 0.62, -0.5, 0.2, 0.25, true), ayaz = spot('#8fb0ee', PN.x + 0.02, 3.2, -OZ - 2.4, PN.x + 0.02, 0.3, 0.1, 0.34, 0.8, true), ic = spot('#8fb0ee', PN.x, (PN.y0 + PN.y1) / 2 + 0.05, -OZ - 0.3, PN.x, 0.2, 0.6, 1.15, 1, false), kapidan = spot('#a9c2f2', KP.x, 1.5, OZ + 2.8, KP.x, 0.5, 0, 0.55, 0.7, true);
  const atesI = spot('#ff7f33', SB[0] - 0.2, 0.36, SB[1] + 0.3, SB[0] - 0.95, 0.62, SB[1] + 0.86, 1.36, 0.75, true); atesI.shadow.bias = -0.002; atesI.shadow.normalBias = 0.02; atesI.shadow.radius = 5; atesI.shadow.camera.near = 0.04; atesI.shadow.camera.far = 6; atesI.shadow.mapSize.set(1536, 1536);
  const koseI = spot('#9db8ee', PN.x - 0.1, 1.75, -OZ + 0.25, OY[0] + 0.15, 0, OY[1] + 0.1, 0.62, 0.9, true); koseI.shadow.normalBias = 0.0015; koseI.shadow.bias = -0.00015; // bilye 9,5 mm: büyük kayma gölgeyi koparıyordu
  const ust = new THREE.PointLight('#ff6a20', 0, 0, 2); ust.position.set(SB[0] - 0.3, 0.42, SB[1] + 0.7); grup.add(ust); const gokI = new THREE.HemisphereLight('#7f97c8', '#3a2c22', 0); grup.add(gokI);
  // güneş hüzmesi ve toz
  const huzme = ag(new THREE.CylinderGeometry(0.24, 0.5, 2.7, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 vU;varying vec3 vN,vG;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vG=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 vU;varying vec3 vN,vG;uniform float k,t;${GUR_GLSL} void main(){float a=pow(abs(dot(vN,vG)),1.8);a*=smoothstep(0.,.45,vU.y)*smoothstep(1.,.62,vU.y);a*=.7+.5*fb(vec2(vU.x*14.,vU.y*2.-t*.05));gl_FragColor=vec4(vec3(1.,.8,.5)*a*k,1.);}` }), 0, 0, 0, grup, false);
  { const a = new THREE.Vector3(PN.x - 0.05, 1.66, -OZ - 0.1), b = new THREE.Vector3(PN.x + 0.5, 0.0, -0.28); huzme.position.copy(a).lerp(b, 0.5); huzme.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); huzme.scale.y = a.distanceTo(b) / 2.7; huzme.renderOrder = 6; huzme.receiveShadow = false; huzme.userData.aoYok = true; }
  const nokta = (() => { const [c, q] = tuval(32, 32), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 32, 32); return dokuYap(c, false); })();
  const tanecik = (n, boy, renk, g, alan) => { const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.PointsMaterial({ map: nokta, size: boy, color: renk, transparent: true, depthWrite: false, blending: THREE.NormalBlending })); p.frustumCulled = false; p.userData.alan = alan; g.add(p); return p; };
  const kar = [tanecik(420, 0.03, '#dfe8fb', simdi, [-2.2, 0.8, -3.9, 3.2, 2.4, 1.4]), tanecik(420, 0.028, '#eef4ff', simdi, [KP.x - 1.6, 0, OZ + 3.0, 3.2, 2.6, 1.8])], toz = tanecik(150, 0.0075, '#ffe2ae', bahar, [-1.0, 0.1, -1.5, 1.6, 1.6, 2.0]);

  let B = 0;
  const titre = (t) => 0.84 + 0.2 * (gur(t * 5.2, 1) - 0.5) * 2 * 0.6 + 0.16 * (gur(t * 13, 7) - 0.5) * 2;
  return {
    grup, soba, elBardak, elBuhar, kendi,
    get b() { return B; },
    durum(b) { B = b; simdi.visible = b < 0.5; bahar.visible = b >= 0.5; },
    kapi(a) { kapiD.rotation.y = a; }, // içeri (−z) açılır
    guncelle(t, kam, guc = 1) { // guc: ateşin gücü (sonda köze döner)
      const b = B >= 0.5, f = titre(t) * guc; ates.uniforms.t.value = t; ates.uniforms.k.value = (b ? 0.8 : 1) * (0.35 + 0.65 * guc); soba.userData.kul.color.setRGB(1.6 * f, 0.3 * f, 0.03 * f);
      atesI.intensity = (b ? 0.9 : 2.3) * f; ust.intensity = (b ? 0.03 : 0.07) * f; atesI.position.x = SB[0] - 0.2 + (gur(t * 4, 3) - 0.5) * 0.02; atesI.position.y = 0.36 + (gur(t * 4.4, 9) - 0.5) * 0.03;
      gunes.intensity = b ? 720 : 0; ayaz.intensity = b ? 0 : 52; koseI.color.set(b ? '#ffe6bd' : '#9db8ee'); koseI.intensity = b ? 9 : 11; ic.color.set(b ? '#ffe8c4' : '#8fb0ee'); ic.intensity = b ? 3.2 : 1.7; kapidan.color.set(b ? '#ffeccd' : '#a9c2f2'); kapidan.intensity = b ? 24 : 34;
      gokI.color.set(b ? '#ffeed2' : '#7d95c6'); gokI.groundColor.set(b ? '#8a6242' : '#4a3a30'); gokI.intensity = b ? 1.15 : 0.62; huzme.material.uniforms.k.value = b ? 0.06 : 0; huzme.visible = b; huzme.material.uniforms.t.value = t; cayK.value = b ? 0.62 : 0.17;
      for (const a of buhar) { a.material.uniforms.t.value = t; a.material.uniforms.renk.value.set(b ? '#fff0d8' : '#b9c0cc'); if (kam) { a.parent.updateWorldMatrix(true, false); const p = a.getWorldPosition(new THREE.Vector3()); const y = Math.atan2(kam.position.x - p.x, kam.position.z - p.z), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), y); a.quaternion.copy(a.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); } }
      for (const [k, p] of [...kar, toz].entries()) { const A = p.userData.alan, P = p.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const a = h2(i, k * 7 + 1), c = h2(i, k * 7 + 2), d = h2(i, k * 7 + 3), hz = k < 2 ? 0.42 + a * 0.35 : -0.012 - a * 0.02, y = (((c - (t * hz) / A[4]) % 1) + 1) % 1; P.setXYZ(i, A[0] + (((a + Math.sin(t * (0.5 + d) + i) * (k < 2 ? 0.02 : 0.012) + (k < 2 ? t * 0.03 : t * 0.004)) % 1 + 1) % 1) * A[3], A[1] + y * A[4], A[2] + d * A[5] + Math.cos(t * 0.6 + i) * 0.03); } P.needsUpdate = true; }
    },
  };
}
