// Bölünmüş yolun iki kolu arasında kalan dar şerit (adı bulvar olmayan yollar): yol arazi kotundan yüksek çizildiği için arası çukur
// toprak kalıyordu; bordürlü dar refüjle dolar. Genişliği iki kolun haritadaki aralığıdır; bordürün biçimi ve ortasının toprak oluşu tahmin.
//   darRefujVeri(sehir, bos): bütün yapıların veri adımından sonra, dunyaKur'dan önce. Şeritleri bulur, içlerinde kalan ağacı ve duvarı kaldırır.
//     bos(x, z): başka modülün çizdiği yer (kendi refüjü olan bulvar, meydan); orada şerit kesilir.
//   darRefujKur(zemin, { mobil }) → { grup, sayi }. darRefujBos(x, z): ot, kaya konmaz.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { cizilendeYuru } from './taslicay-yuru.js';

const ADIM = 3, EN_AZ = 0.5, EN_COK = 8, YUK = 0.16, B = 0.18, H = 24;
let SERITLER = [], kova = new Map();
const no = (a, c) => a * 65536 + c, r2 = (v) => Math.round(v * 100) / 100;

function parcalar(yollar) { // yol parçalarının ızgarası
  const k = new Map();
  yollar.forEach((y, yi) => { for (let i = 2; i < y.p.length; i += 2) { const s = { ax: y.p[i - 2], az: y.p[i - 1], bx: y.p[i], bz: y.p[i + 1], g: y.g / 2, yi }, L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L < 0.05) continue; s.tx = (s.bx - s.ax) / L; s.tz = (s.bz - s.az) / L; s.x0 = Math.min(s.ax, s.bx) - s.g - 0.01; s.x1 = Math.max(s.ax, s.bx) + s.g + 0.01; s.z0 = Math.min(s.az, s.bz) - s.g - 0.01; s.z1 = Math.max(s.az, s.bz) + s.g + 0.01;
    for (let a = Math.floor((Math.min(s.ax, s.bx) - 12) / H); a <= Math.floor((Math.max(s.ax, s.bx) + 12) / H); a++) for (let c = Math.floor((Math.min(s.az, s.bz) - 12) / H); c <= Math.floor((Math.max(s.az, s.bz) + 12) / H); c++) { const n = no(a, c); (k.get(n) ?? k.set(n, []).get(n)).push(s); } } });
  // kenardan öbür kola ışın: (x, z)'den (nx, nz) yönünde 10 cm adımlarla ilk hangi yolun içine giriliyor. Aday parçalar göz değişince bir kez süzülür
  const isin = (x, z, nx, nz, uygun) => {
    const X0 = Math.min(x, x + nx * EN_COK), X1 = Math.max(x, x + nx * EN_COK), Z0 = Math.min(z, z + nz * EN_COK), Z1 = Math.max(z, z + nz * EN_COK), son = [NaN, null];
    for (let r = 0.1; r <= EN_COK; r += 0.1) {
      const px = x + nx * r, pz = z + nz * r, n = no(Math.floor(px / H), Math.floor(pz / H));
      if (n !== son[0]) { son[0] = n; son[1] = (k.get(n) ?? []).filter((s) => s.x1 >= X0 && s.x0 <= X1 && s.z1 >= Z0 && s.z0 <= Z1 && uygun(s)); }
      let en = Infinity, kim = null; for (const s of son[1]) { if (px < s.x0 || px > s.x1 || pz < s.z0 || pz > s.z1) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(s.ax + dx * t - px, s.az + dz * t - pz) - s.g; if (d < en) { en = d; kim = s; } }
      if (en < 0) return [r, kim];
    }
    return [0, null];
  };
  // icte: yalnız "nokta yolun içinde mi" (d < 0) sorulur; kutusu noktayı içermeyen parça atlanır
  return Object.assign((x, z, uygun, icte = false) => { let en = Infinity, kim = null; for (const s of k.get(no(Math.floor(x / H), Math.floor(z / H))) ?? []) { if ((icte && (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1)) || !uygun(s)) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) - s.g; if (d < en) { en = d; kim = s; } } return { d: en, s: kim }; }, { isin });
}
const icinde = (x, z, pay = 0) => (kova.get(no(Math.floor(x / H), Math.floor(z / H))) ?? []).some(([ax, az, bx, bz, g]) => { const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); return t > -0.05 && t < 1.05 && Math.hypot(ax + dx * t - x, az + dz * t - z) < g + pay; });
export const darRefujBos = (x, z) => icinde(x, z, 0.3);

export function darRefujVeri(sehir, bos = null) {
  SERITLER = []; kova = new Map(); if (!Array.isArray(sehir?.yollar)) return { serit: 0 };
  const tasit = sehir.yollar.filter((y) => y.p?.length >= 4 && !y.k && y.s !== 'yaya'), kol = tasit.map((y) => !!y.ty && !y.tunel && !y.cadde && !y.ortaRefuj), en = parcalar(tasit); let boy = 0;
  tasit.forEach((y, yi) => {
    if (!kol[yi]) return;
    for (const w of [1, -1]) {
      let S = []; const bitir = () => { if (S.length >= 4) { SERITLER.push(S); boy += (S.length - 1) * ADIM; } S = []; };
      let artik = 0;
      for (let i = 2; i < y.p.length; i += 2) {
        const ax = y.p[i - 2], az = y.p[i - 1], L = Math.hypot(y.p[i] - ax, y.p[i + 1] - az); if (L < 0.05) continue; const tx = (y.p[i] - ax) / L, tz = (y.p[i + 1] - az) / L, nx = -tz * w, nz = tx * w; let u = artik;
        for (; u < L; u += ADIM) {
          const x = ax + tx * u + nx * y.g / 2, z = az + tz * u + nz * y.g / 2; const [G, o] = en.isin(x, z, nx, nz, (s) => s.yi !== yi && kol[s.yi]); // kenardan öbür kola
          const mx = x + nx * G / 2, mz = z + nz * G / 2;
          if (!o || G < EN_AZ || o.yi < yi || Math.abs(o.tx * tx + o.tz * tz) < 0.94 || [[0.5, 0.4], [0.1, 0.1], [0.9, 0.1]].some(([t, pay]) => en(x + nx * G * t, z + nz * G * t, (s) => s.yi !== yi && s.yi !== o.yi).d < pay) || en(x + nx * 0.2, z + nz * 0.2, (s) => s.yi === yi, true).d < 0 || bos?.(mx, mz)) { bitir(); continue; }
          S.push({ a: [r2(x), r2(z)], b: [r2(x + nx * G), r2(z + nz * G)] });
        }
        artik = u - L;
      }
      bitir();
    }
  });
  for (const S of SERITLER) for (let i = 1; i < S.length; i++) { const p = S[i - 1], q = S[i], e = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, Math.max(Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1]), Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1])) / 2]; for (let a = Math.floor((Math.min(e[0], e[2]) - 5) / H); a <= Math.floor((Math.max(e[0], e[2]) + 5) / H); a++) for (let c = Math.floor((Math.min(e[1], e[3]) - 5) / H); c <= Math.floor((Math.max(e[1], e[3]) + 5) / H); c++) { const n = no(a, c); (kova.get(n) ?? kova.set(n, []).get(n)).push(e); } }
  const dar = (x, z) => (kova.get(no(Math.floor(x / H), Math.floor(z / H))) ?? []).some((e) => e[4] < 1.1) && icinde(x, z, 0.3);
  const n0 = sehir.mahalleAgac?.length ?? 0, d0 = sehir.mahalleDuvar?.length ?? 0;
  if (n0) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !dar(x, z)); // geniş refüjün ağacı yerinde kalır
  if (d0) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = (w.p ?? w).flat(); for (let i = 0; i < p.length; i += 2) { if (icinde(p[i], p[i + 1], 0.3)) return false; if (i && icinde((p[i] + p[i - 2]) / 2, (p[i + 1] + p[i - 1]) / 2)) return false; } return true; });
  // kavşakta kesilen yer: karşılıklı iki şerit ucunun arası asfaltla dolar (yoksa ince toprak bant kalıyor)
  const uc = SERITLER.flatMap((S, i) => [[S[0], S[1]], [S.at(-1), S.at(-2)]].map(([p, q]) => { const m = (t) => [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2], [x, z] = m(p), [x1, z1] = m(q), L = Math.hypot(x - x1, z - z1) || 1; return { i, x, z, dx: (x - x1) / L, dz: (z - z1) / L, G: Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1]) }; })); let dolgu = 0;
  for (let a = 0; a < uc.length; a++) { const p = uc[a]; let en = 26, k = null; for (let b = 0; b < uc.length; b++) { const q = uc[b], L = Math.hypot(q.x - p.x, q.z - p.z); if (b === a || q.i === p.i || L > en || L < 0.5 || ((q.x - p.x) * p.dx + (q.z - p.z) * p.dz) / L < 0.94 || ((p.x - q.x) * q.dx + (p.z - q.z) * q.dz) / L < 0.94) continue; en = L; k = b; }
    if (k === null || k < a || bos?.((p.x + uc[k].x) / 2, (p.z + uc[k].z) / 2)) continue; const q = uc[k]; (sehir.yolDolgu ??= []).push({ s: 'ana', g: r2(Math.max(p.G, q.G) + 0.5), p: [r2(p.x - p.dx * 1.6), r2(p.z - p.dz * 1.6), r2(q.x - q.dx * 1.6), r2(q.z - q.dz * 1.6)], ty: 1, dolgu: 1 }); dolgu++; for (const w of [a, k]) (SERITLER[uc[w].i].dolu ??= [0, 0])[w % 2] = 1; }
  if (SERITLER.length) sehir.darRefujBos = darRefujBos; // sokak.js: refüjün üstüne kaldırım, direk, konteyner, park eden araba konmaz
  return { serit: SERITLER.length, dolgu, boy: Math.round(boy), agacSilinen: n0 - (sehir.mahalleAgac?.length ?? 0), duvarSilinen: d0 - (sehir.mahalleDuvar?.length ?? 0) };
}
export const seritler = () => SERITLER; // denetim

export function darRefujKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'dar_refuj'; if (!SERITLER.length) return { grup, sayi: { cizim: 0, ucgen: 0 } };
  const yolY = (x, z) => zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + 0.5, renk = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BORDUR = renk('#cdc7ba'), YAN = renk('#aaa498'), TOPRAK = renk('#9a8d70'), OT = renk('#8b895e'), BETON = renk('#b3ada0'), parca = new Map(), ust = [];
  const doku = () => { // ince taneli toprak/ot dokusu (gri; rengi köşeden gelir), 2,4 m'de bir yinelenir
    if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 128, 128); let t = 7; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
    for (let i = 0; i < 900; i++) { const v = Math.round(170 + r() * 85), e = 1 + r() * 3; g.fillStyle = `rgba(${v},${v},${v - 6},0.55)`; g.fillRect(r() * 128, r() * 128, e, e * (0.6 + r())); } for (let i = 0; i < 26; i++) { const v = 150 + r() * 50; g.fillStyle = `rgba(${v},${v},${v},0.16)`; g.beginPath(); g.arc(r() * 128, r() * 128, 6 + r() * 12, 0, 7); g.fill(); }
    const m = new THREE.CanvasTexture(c); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = mobil ? 1 : 4; return m;
  };
  const KARE = mobil ? 2600 : 1300, kap = (x, z) => { const k = Math.floor(x / KARE) + ',' + Math.floor(z / KARE); let q = parca.get(k); if (!q) parca.set(k, (q = { P: [], N: [], R: [], U: [], I: [], o: [x, zemin.y(x, z), z] })); return q; };
  const dort = (A, a, b, c, d, n, r) => { // a→b→c→d; n yönüne bakan yüz
    const k = A.P.length / 3; for (const q of [a, b, c, d]) { A.P.push(q[0] - A.o[0], q[1] - A.o[1], q[2] - A.o[2]); A.N.push(...n); A.R.push(...r); A.U.push((q[0] - A.o[0]) / 2.4, (q[2] - A.o[2] + (n[1] ? 0 : q[1] - A.o[1])) / 2.4); }
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], y = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; A.I.push(...(y >= 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
  };
  for (const S0 of SERITLER) {
    const at = mobil ? 4 : 2, S = S0.filter((_, i) => i % at === 0 || i === S0.length - 1), dolu = S0.dolu ?? [0, 0];
    // burun yalnız altı asfaltla dolan uçta ve son 1,2 m'de daralır; uzun daralınca yanında yarım metrelik çukur kalıyordu
    const ara = (p, q) => { const t = Math.min(0.5, 1.2 / (Math.hypot(q.a[0] - p.a[0], q.a[1] - p.a[1]) || 1)), k = (u, v) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; return { a: k(p.a, q.a), b: k(p.b, q.b) }; };
    if (dolu[1]) S.splice(S.length - 1, 0, ara(S.at(-1), S.at(-2))); if (dolu[0]) S.splice(1, 0, ara(S[0], S[1]));
    const K = S.map(({ a, b }, i) => { const G = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[0] - a[0]) / G, nz = (b[1] - a[1]) / G, uc = (i === 0 && dolu[0]) || (i === S.length - 1 && dolu[1]) ? 0.22 * G : 0, ya = yolY(a[0] - nx * 0.25, a[1] - nz * 0.25), yb = yolY(b[0] + nx * 0.25, b[1] + nz * 0.25), n = (e, y) => [a[0] + nx * e, y, a[1] + nz * e], bo = Math.min(B, G * 0.25), sol = uc, sag = G - uc;
      return { G, nx, nz, a0: n(sol, ya - 0.12), a1: n(sol, ya + YUK), a2: n(sol + bo, ya + YUK), b0: n(sag, yb - 0.12), b1: n(sag, yb + YUK), b2: n(sag - bo, yb + YUK) }; });
    for (let i = 1; i < K.length; i++) {
      const p = K[i - 1], q = K[i], A = kap(p.a1[0], p.a1[2]), top = [0, 1, 0];
      dort(A, p.a0, q.a0, q.a1, p.a1, [-p.nx, 0, -p.nz], YAN); dort(A, p.b0, q.b0, q.b1, p.b1, [p.nx, 0, p.nz], YAN);
      dort(A, p.a1, q.a1, q.a2, p.a2, top, BORDUR); dort(A, p.b1, q.b1, q.b2, p.b2, top, BORDUR);
      dort(A, p.a2, q.a2, q.b2, p.b2, top, Math.min(p.G, q.G) > 3 ? OT : Math.min(p.G, q.G) > 1.3 ? TOPRAK : BETON);
      const X = [p.a1[0], p.b1[0], q.a1[0], q.b1[0]], Z = [p.a1[2], p.b1[2], q.a1[2], q.b1[2]]; ust.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]);
    }
    for (const [k, o] of [[K[0], K[1]], [K.at(-1), K.at(-2)]]) { const L = Math.hypot(k.a1[0] - o.a1[0], k.a1[2] - o.a1[2]) || 1, n = [(k.a1[0] - o.a1[0]) / L, 0, (k.a1[2] - o.a1[2]) / L]; dort(kap(k.a1[0], k.a1[2]), [k.a0[0], k.a0[1] - 0.6, k.a0[2]], [k.b0[0], k.b0[1] - 0.6, k.b0[2]], k.b1, k.a1, n, YAN); }
  }
  const D = doku(), m = AYAR.malzeme?.('bina', { vertexColors: true, map: D }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true, map: D, roughness: 0.9, metalness: 0 }); m.userData.outlineParameters = { visible: false }; let ucgen = 0;
  for (const A of parca.values()) { if (!A.I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.R, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.U, 2)); g.setIndex(A.I); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.name = 'dar_refuj'; o.position.set(...A.o); o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; grup.add(o); ucgen += A.I.length / 3; }
  grup.updateMatrixWorld(true); cizilendeYuru(zemin, grup, ust);
  return { grup, sayi: { cizim: grup.children.length, ucgen, serit: SERITLER.length } };
}
