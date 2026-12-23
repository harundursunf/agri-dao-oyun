// Mahallelerin sokak boyundaki bahçe duvarları (veri/mahalle/*.json "duvarlar"): yeri uydudan ölçülmüş çizgiler (araclar/mahalle-duvar-olc.py).
// Briket, sıva ya da badana duvar, üstünde harpuşta; aralıklarla sac bahçe kapısı. Araç ve yaya duvarı geçemez (zemin.engelMi).
// Ağ KARO metrelik karolara bölünür ve yalnız kameranın yakınında üretilir, uzaklaşınca silinir: 14 mahallenin duvarı tek ağken her karede
// ~380 bin üçgen çiziliyor, bellekte 37 MB duruyordu. Açılışta yalnız parça listesi (karo başına sayılar) ve engel dizini kurulur.
import * as THREE from './lib/three.module.js';
const TUR = [ // [duvar, harpuşta, yükseklik, payı]
  ['#a7a197', '#bdb7ab', 1.75, 0.46], ['#cdbd9c', '#b3a88f', 1.7, 0.72], ['#d6d1c4', '#aaa498', 1.8, 0.86], ['#a8926f', '#97835f', 1.55, 1]];
const KAPI = ['#46695a', '#4a6079', '#7a4038', '#6d7073', '#85683f', '#3f4a45'], KAPI_EN = 3.1, KAPI_BOY = 2.05;
const KARO = 256, SAYI = 12; // karo boyu (m); parça başına sayı: tür, ax, az, bx, bz, e0, yükseklik, düz mü, uçlar, renk sırası, renk çarpanı, kalınlık
const hash = (x, z, t) => { const s = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return s - Math.floor(s); };

// briket dokusu (kodla): derzler ve hafif leke; duvar rengi köşe renginden gelir. 1,6 × 0,8 m yinelenir; alt şerit (v < 0,06) düz renk
function doku() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64);
  for (let s = 0; s < 4; s++) for (let k = -1; k < 4; k++) { const x = k * 32 + (s % 2) * 16, v = 226 + Math.floor(hash(s, k & 3, 3) * 26); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 0.8, s * 16 + 0.8, 30.6, 14.6); }
  g.fillStyle = 'rgba(120,116,108,0.55)'; for (let s = 0; s < 4; s++) { g.fillRect(0, s * 16, 128, 0.9); for (let k = 0; k < 4; k++) g.fillRect(k * 32 + (s % 2) * 16, s * 16, 0.9, 16); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,84,74,${0.04 + hash(i, 1, 1) * 0.08})`; g.fillRect(hash(i, 2, 2) * 128, hash(i, 3, 3) * 64, 2 + hash(i, 4, 4) * 5, 1 + hash(i, 5, 5) * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// duvarlar: [[x, z, x, z, …] ya da { p: [x, z, …], tur: [duvar, harpuşta, yükseklik] } (kapısız, tek tür: mezarlık), …]. Döner: { ag, engelMi(x, z), sayi } ya da null
export function bahceDuvarKur(duvarlar, zemin, { mobil = false, malzemeYap, binaIcinde = () => false } = {}) {
  if (!duvarlar?.length || typeof document === 'undefined') return null;
  let P = [], N = [], C = [], U = [], I = []; const kova = new Map(), H = 8, ADIM = mobil ? 14 : 8; let kapi = 0, boy = 0, ucgen = 0;
  const SG = [], karolar = new Map(), RENK = [], renkNo = new Map(); // SG: engel parçaları (ax, az, bx, bz); kovalar yalnız sıra numarası tutar
  const renkAl = (a, b) => { const k = a + b; let n = renkNo.get(k); if (n === undefined) { renkNo.set(k, (n = RENK.length)); RENK.push([new THREE.Color(a), new THREE.Color(b)]); } return n; };
  const ekle = (...q) => { const k = Math.floor((q[1] + q[3]) / 2 / KARO) + ',' + Math.floor((q[2] + q[4]) / 2 / KARO); let l = karolar.get(k); if (!l) karolar.set(k, (l = [])); l.push(...q); ucgen += 6 + ((q[8] & 1) + (q[8] >> 1)) * 2; };
  const dort = (a, b, c, d, n, r, uv) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...n); C.push(r.r, r.g, r.b); } U.push(...uv); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // düşey levha: iki yüz + üst; y0/y1 uçlarda ayrı (yokuşta eğimli)
  const levha = (ax, az, bx, bz, kal, ya, yb, h, r, ru, s0, duz) => {
    const L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, k = kal / 2, D = 0.35, u0 = s0 / 1.6, u1 = (s0 + L) / 1.6, v = duz ? [0.5, 0.52] : [0, (h + D) / 0.8];
    const uv = duz ? [0.02, 0.51, 0.03, 0.51, 0.03, 0.52, 0.02, 0.52] : [u0, v[0], u1, v[0], u1, v[1], u0, v[1]];
    dort([ax + nx * k, ya - D, az + nz * k], [bx + nx * k, yb - D, bz + nz * k], [bx + nx * k, yb + h, bz + nz * k], [ax + nx * k, ya + h, az + nz * k], [nx, 0, nz], r, uv);
    dort([bx - nx * k, yb - D, bz - nz * k], [ax - nx * k, ya - D, az - nz * k], [ax - nx * k, ya + h, az - nz * k], [bx - nx * k, yb + h, bz - nz * k], [-nx, 0, -nz], r, uv);
    const e = k + (duz ? 0 : 0.05); dort([ax + nx * e, ya + h, az + nz * e], [bx + nx * e, yb + h, bz + nz * e], [bx - nx * e, yb + h, bz - nz * e], [ax - nx * e, ya + h, az - nz * e], [0, 1, 0], ru, [0.02, 0.51, 0.03, 0.51, 0.03, 0.52, 0.02, 0.52]);
  };
  const uc = (x, z, tx, tz, kal, y, h, r) => { const k = kal / 2; dort([x + tz * k, y - 0.35, z - tx * k], [x - tz * k, y - 0.35, z + tx * k], [x - tz * k, y + h, z + tx * k], [x + tz * k, y + h, z - tx * k], [-tx, 0, -tz], r, [0.02, 0.51, 0.03, 0.51, 0.03, 0.52, 0.02, 0.52]); };
  const engel = (ax, az, bx, bz) => { const no = SG.length / 4; SG.push(ax, az, bx, bz); for (let i = Math.floor((Math.min(ax, bx) - 0.5) / H); i <= Math.floor((Math.max(ax, bx) + 0.5) / H); i++) for (let j = Math.floor((Math.min(az, bz) - 0.5) / H); j <= Math.floor((Math.max(az, bz) + 0.5) / H); j++) { const a = i * 65536 + j; let l = kova.get(a); if (!l) kova.set(a, (l = [])); l.push(no); } };
  for (const q of duvarlar) { const p = q.p ?? q, ozel = q.p ? q.tur : null, KAL = ozel ? 0.32 : 0.2;
    const S = [0]; for (let i = 2; i < p.length; i += 2) S.push(S.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const top = S.at(-1), yer = (s) => { let k = 1; while (k < S.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / (S[k] - S[k - 1] || 1); return [p[k * 2 - 2] + (p[k * 2] - p[k * 2 - 2]) * t, p[k * 2 - 1] + (p[k * 2 + 1] - p[k * 2 - 1]) * t]; };
    // kapılar: ~28 m'de bir; araları duvar. Duvar türü parsel gibi kapıdan kapıya değişir
    const kes = [0], kp = []; if (top > 9 && !ozel) for (let s = 4 + hash(p[0], p[1], 2) * Math.min(14, top - 9); s < top - KAPI_EN - 1.5; s += 20 + hash(p[0] + s, p[1], 4) * 18) { kp.push(s); kes.push(s, s + KAPI_EN); } kes.push(top);
    for (let q = 0; q + 1 < kes.length; q++) {
      const s0 = kes[q], s1 = kes[q + 1], k = q % 2 === 1, [hx, hz] = yer((s0 + s1) / 2); if (s1 - s0 < 0.3) continue;
      if (k) { const [ax, az] = yer(s0), [bx, bz] = yer(s1), r = KAPI[Math.floor(hash(hx, hz, 6) * KAPI.length)]; ekle(1, ax, az, bx, bz, 0, KAPI_BOY, 1, 0, renkAl(r, r), 1, 0.07); engel(ax, az, bx, bz); kapi++; continue; }
      const h0 = hash(hx, hz, 7), T = ozel ?? TUR.find((t) => h0 < t[3]), rn = renkAl(T[0], T[1]), rk = ozel ? 1 : 0.9 + hash(hx, hz, 8) * 0.18, h = T[2] + (ozel ? 0 : (hash(hx, hz, 9) - 0.5) * 0.3), duz = !ozel && h0 > 0.72; // badana ve kerpiç derzsiz
      const nok = [s0, ...S.filter((s) => s > s0 + 0.4 && s < s1 - 0.4), s1]; boy += s1 - s0;
      for (let a = 1; a < nok.length; a++) { const n = Math.max(1, Math.ceil((nok[a] - nok[a - 1]) / ADIM)); for (let b = 0; b < n; b++) {
        const e0 = nok[a - 1] + ((nok[a] - nok[a - 1]) * b) / n, e1 = nok[a - 1] + ((nok[a] - nok[a - 1]) * (b + 1)) / n, [ax, az] = yer(e0), [bx, bz] = yer(e1); if (binaIcinde((ax + bx) / 2, (az + bz) / 2)) continue;
        ekle(0, ax, az, bx, bz, e0, h, duz ? 1 : 0, (e0 === s0 ? 1 : 0) + (e1 === s1 ? 2 : 0), rn, rk, KAL); engel(ax, az, bx, bz); } }
    }
  }
  const mat = malzemeYap(doku()), ag = new THREE.Group(); ag.name = 'mahalle_duvar';
  const r = new THREE.Color(), uret = (q) => { // karonun ağı; dünya koordinatında
    for (let a = 0; a < q.length; a += SAYI) {
      const ax = q[a + 1], az = q[a + 2], bx = q[a + 3], bz = q[a + 4], h = q[a + 6], u = q[a + 8], [r0, ru] = RENK[q[a + 9]], kal = q[a + 11]; let ya = zemin.y(ax, az), yb = zemin.y(bx, bz);
      if (q[a]) ya = yb = Math.min(ya, yb); r.copy(r0).multiplyScalar(q[a + 10]); levha(ax, az, bx, bz, kal, ya, yb, h, r, ru, q[a + 5], !!q[a + 7]);
      if (u) { const L = Math.hypot(bx - ax, bz - az) || 1; if (u & 1) uc(ax, az, (bx - ax) / L, (bz - az) / L, kal, ya, h, r); if (u & 2) uc(bx, bz, (ax - bx) / L, (az - bz) / L, kal, yb, h, r); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
    P = []; N = []; C = []; U = []; I = []; return g;
  };
  const ayar = { mobil, uret, mat }; for (const [k, q] of karolar) { const [i, j] = k.split(',').map(Number); ag.add(new DuvarKarosu(i, j, Float32Array.from(q), ayar)); } karolar.clear();
  const S4 = Float32Array.from(SG); SG.length = 0; for (const [k, l] of kova) kova.set(k, l.length === 1 ? l[0] : l.slice());
  const engelMi = (x, z) => { const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l === undefined) return false; const tek = typeof l === 'number', n = tek ? 1 : l.length;
    for (let a = 0; a < n; a++) { const i = (tek ? l : l[a]) * 4, ax = S4[i], az = S4[i + 1], dx = S4[i + 2] - ax, dz = S4[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 0.16) return true; } return false; };
  return { ag, engelMi, sayi: { parca: duvarlar.length, metre: Math.round(boy), kapi, ucgen } };
}

// Bir karonun duvarları: LOD gibi davranır (çizici her karede update çağırır). Kamera R'ye girince ağ üretilir (karede en çok bir karo), 1,3 R'de silinir.
let _son = 0;
class DuvarKarosu extends THREE.LOD {
  constructor(i, j, q, ayar) { super(); Object.assign(this, { q, ayar, cx: (i + 0.5) * KARO, cz: (j + 0.5) * KARO, ag: null, name: 'mahalle_duvar_karo' }); }
  update(kamera) {
    const e = kamera.matrixWorld.elements, dx = Math.max(0, Math.abs(e[12] - this.cx) - KARO / 2), dz = Math.max(0, Math.abs(e[14] - this.cz) - KARO / 2), d = Math.hypot(dx, dz), R = this.ayar.mobil ? 420 : 1300;
    if (d > R) { if (this.ag) { this.ag.visible = false; if (d > R * 1.3) { this.remove(this.ag); this.ag.geometry.dispose(); this.ag = null; } } return; }
    if (!this.ag) { const t = performance.now(); if (d > 60 && t - _son < (this.ayar.mobil ? 50 : 12)) return; _son = t;
      this.ag = new THREE.Mesh(this.ayar.uret(this.q), this.ayar.mat); this.ag.name = 'mahalle_duvar_ag'; this.ag.castShadow = !this.ayar.mobil; this.ag.receiveShadow = true; this.add(this.ag); this.ag.updateMatrixWorld(true); this.ag.matrixAutoUpdate = false; }
    this.ag.visible = true;
  }
}
