// Kasaba mezarlığı (veri/mahalle/*.json "mezarliklar"): sınırı, kapıları, iç yolları ve taşların sırası uydudan; taşlar kodla çizilir.
// Uzakta tek çizimde sade taşlar (uzaklaştıkça seyrelir), yakında ayrıntılı mezarlar (eski: kaba baş ve ayak taşı, toprak; yeni: mermer çerçeve).
// Mezarın boyu doğu-batı, başı batıda: ölü kıbleye (burada güneyin 14° batısı) bakar. Duvarı bahce-duvar.js çizer.
import * as THREE from './lib/three.module.js';
import { icindeMi } from './mahalle.js';
const EX = Math.sin((104 * Math.PI) / 180), EZ = -Math.cos((104 * Math.PI) / 180); // mezarın ayak yönü (x doğu, z güney)
const hash = (x, z, t) => { const s = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return s - Math.floor(s); };
const ESKI = ['#a89f8e', '#938a79', '#b8b0a0', '#8a857a', '#a3937a', '#c6c0b2'], YENI = ['#dcd9d0', '#cbc8bf', '#e6e3da', '#bdbab2', '#d2cbbb', '#6a6a6c'];

// düz yüzlü küçük geometri: dortgen ve ucgen köşeleri dışarıdan bakınca saat yönünün tersine
function geoYap(kur) {
  const P = [], N = [], C = [], a = new THREE.Vector3(), b = new THREE.Vector3(), r = new THREE.Color();
  const yuz = (renk, ...k) => { r.set(renk); a.set(k[1][0] - k[0][0], k[1][1] - k[0][1], k[1][2] - k[0][2]); b.set(k[2][0] - k[0][0], k[2][1] - k[0][1], k[2][2] - k[0][2]); a.cross(b).normalize();
    for (let i = 1; i + 1 < k.length; i++) for (const q of [k[0], k[i], k[i + 1]]) { P.push(...q); N.push(a.x, a.y, a.z); C.push(r.r, r.g, r.b); } };
  const kutu = (renk, x0, x1, y0, y1, z0, z1, ust = renk, s = 0) => { // s: üstte daralma
    const A = [x0, y0, z1], B = [x1, y0, z1], D = [x1, y0, z0], E = [x0, y0, z0], a1 = [x0 + s, y1, z1 - s], b1 = [x1 - s, y1, z1 - s], d1 = [x1 - s, y1, z0 + s], e1 = [x0 + s, y1, z0 + s];
    yuz(renk, A, B, b1, a1); yuz(renk, D, E, e1, d1); yuz(renk, B, D, d1, b1); yuz(renk, E, A, a1, e1); yuz(ust, a1, b1, d1, e1); };
  kur(yuz, kutu);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const eskiGeo = () => geoYap((yuz, kutu) => {
  kutu('#ffffff', -0.98, -0.86, -0.3, 0.74, -0.2, 0.22, '#ffffff', 0.045); kutu('#e6e2d8', 0.84, 0.95, -0.3, 0.4, -0.15, 0.14, '#f2eee4', 0.04);
  const K = [[-0.92, -0.12, 0.5], [-0.8, 0.11, 0.33], [-0.68, 0.19, 0.12]], c = ['#cdbf9f', '#dccfb0']; // yayvan toprak yığını: [baş ucu x, yükseklik, yarı en]
  for (let i = 0; i < 2; i++) { const [x, y, z] = K[i], [X, Y, Z] = K[i + 1]; yuz(c[i], [x, y, z], [-x, y, z], [-X, Y, Z], [X, Y, Z]); yuz(c[i], [-x, y, -z], [x, y, -z], [X, Y, -Z], [-X, Y, -Z]); yuz(c[i], [-x, y, z], [-x, y, -z], [-X, Y, -Z], [-X, Y, Z]); yuz(c[i], [x, y, -z], [x, y, z], [X, Y, Z], [X, Y, -Z]); }
  { const [x, y, z] = K[2]; yuz('#e2d6b9', [x, y, z], [-x, y, z], [-x, y, -z], [x, y, -z]); }
});
const yeniGeo = () => geoYap((yuz, kutu) => {
  kutu('#f1eee6', -0.95, 0.95, -0.3, 0.3, -0.42, 0.42, '#ffffff'); yuz('#8a7a5e', [-0.72, 0.305, 0.27], [0.8, 0.305, 0.27], [0.8, 0.305, -0.27], [-0.72, 0.305, -0.27]); // çerçevenin içi toprak
  const x0 = -0.93, x1 = -0.84, h = 0.95, o = (x) => [[x, 0.28, 0.3], [x, h, 0.3], [x, h + 0.17, 0.13], [x, h + 0.17, -0.13], [x, h, -0.3], [x, 0.28, -0.3]], a = o(x1), b = o(x0); // baş taşı: üstü kırık kemer
  yuz('#ffffff', a[0], a[5], a[4], a[3], a[2], a[1]); yuz('#f4f1ea', ...b); for (let i = 0; i < 5; i++) yuz('#ffffff', a[i], a[i + 1], b[i + 1], b[i]);
});
const uzakGeo = () => geoYap((yuz) => {
  yuz('#d2c8b4', [-0.85, 0.15, 0.32], [0.85, 0.15, 0.32], [0.85, 0.15, -0.32], [-0.85, 0.15, -0.32]); yuz('#b4ab98', [-0.85, -0.15, 0.32], [0.85, -0.15, 0.32], [0.85, 0.15, 0.32], [-0.85, 0.15, 0.32]);
  yuz('#ffffff', [-0.87, 0.1, 0.17], [-0.87, 0.1, -0.17], [-0.87, 0.68, -0.17], [-0.87, 0.68, 0.17]); yuz('#f0ece2', [-0.95, 0.1, -0.17], [-0.95, 0.1, 0.17], [-0.95, 0.68, 0.17], [-0.95, 0.68, -0.17]);
});

// kemerli kapılar: iki ayak ve yarım daire kemer (yeri ve yaklaşık boyu uydudaki gölgesinden), tek ağ
function kapiGeo(kapilar, yapilar, zemin) {
  return geoYap((yuz, kutu) => {
    for (const [x, z, r] of yapilar) { // altıgen gölgelik: beton taban, altı direk, sivri çatı
      const y = zemin.y(x, z), k = (i, q, h) => [x + Math.cos((i / 6) * 2 * Math.PI) * q, y + h, z - Math.sin((i / 6) * 2 * Math.PI) * q];
      for (let i = 0; i < 6; i++) { yuz('#bdb7aa', k(i, r, -0.6), k(i + 1, r, -0.6), k(i + 1, r, 0.2), k(i, r, 0.2)); yuz('#cbc5b8', k(i, r, 0.2), k(i + 1, r, 0.2), [x, y + 0.2, z]); yuz('#d8d4ca', k(i, r + 0.35, 2.7), k(i + 1, r + 0.35, 2.7), k(i + 1, r + 0.35, 2.95), k(i, r + 0.35, 2.95)); yuz('#a9b0ae', k(i, r + 0.35, 2.95), k(i + 1, r + 0.35, 2.95), [x, y + 3.9, z]); yuz('#8f8a80', k(i + 1, r + 0.35, 2.7), k(i, r + 0.35, 2.7), [x, y + 2.75, z]);
        const [px, , pz] = k(i, r - 0.25, 0); kutu('#d2ccbe', px - 0.13, px + 0.13, y + 0.1, y + 2.75, pz - 0.13, pz + 0.13); }
    }
    for (const [x, z, dx, dz] of kapilar) {
    const L = Math.hypot(dx, dz) || 1, tx = dx / L, tz = dz / L, y = Math.min(zemin.y(x + tx * 2, z + tz * 2), zemin.y(x - tx * 2, z - tz * 2)), n = (a, h, d) => [x + tx * a - tz * d, y + h, z + tz * a + tx * d], D = 0.5, S = 2.3, R = 2.45, r = 1.65, R1 = '#cdc5b3', R2 = '#b9b09c', K = 12;
    for (const s of [-1, 1]) { const a = s < 0 ? -R : r, b = s < 0 ? -r : R; yuz(R1, n(a, -0.6, D), n(b, -0.6, D), n(b, S, D), n(a, S, D)); yuz(R1, n(b, -0.6, -D), n(a, -0.6, -D), n(a, S, -D), n(b, S, -D)); yuz(R2, n(b, -0.6, D), n(b, -0.6, -D), n(b, S, -D), n(b, S, D)); yuz(R2, n(a, -0.6, -D), n(a, -0.6, D), n(a, S, D), n(a, S, -D)); }
    for (let i = 0; i < K; i++) { const u = (i / K) * Math.PI, v = ((i + 1) / K) * Math.PI, q = (o, w, d) => n(Math.cos(w) * o, S + Math.sin(w) * o, d);
      yuz(R1, q(r, u, D), q(R, u, D), q(R, v, D), q(r, v, D)); yuz(R1, q(R, u, -D), q(r, u, -D), q(r, v, -D), q(R, v, -D)); yuz('#ddd6c6', q(R, u, D), q(R, u, -D), q(R, v, -D), q(R, v, D)); yuz(R2, q(r, u, -D), q(r, u, D), q(r, v, D), q(r, v, -D)); }
  } });
}

// mezarliklar: [{ kapi: [[x, z, dx, dz]], yapi: [[x, z, yarıçap]], yol: [{ g, p }], bos: [halka], bolum: [{ tur, p }] }] (dünya). Döner: { grup, engelMi(x, z), sayi } ya da null
export function mezarlikKur(mezarliklar, zemin, { mobil = false, malzeme, binaIcinde = () => false } = {}) {
  if (!mezarliklar?.length) return null;
  const M = [], kova = new Map(), H = 4, anahtar = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H);
  for (const m of mezarliklar) for (const b of m.bolum) {
    const eski = b.tur === 'eski', boy = eski ? 2.75 : 3.4, en = eski ? 1.6 : 1.5; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < b.p.length; i += 2) { const u = b.p[i] * EX + b.p[i + 1] * EZ, v = -b.p[i] * EZ + b.p[i + 1] * EX; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const yolda = (x, z) => m.yol.some(({ g, p }) => { for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < g / 2 + 1.1) return true; } return false; });
    for (let i = 0, u = u0 + 1.4; u < u1; u += boy, i++) for (let v = v0 + (i % 2) * 0.7; v < v1; v += en) {
      const h = hash(u, v, 1), du = eski ? (hash(u, v, 2) - 0.5) * 0.7 : 0, dv = eski ? (hash(u, v, 3) - 0.5) * 0.5 : 0, x = (u + du) * EX - (v + dv) * EZ, z = (u + du) * EZ + (v + dv) * EX;
      if (h > (eski ? 0.8 : 0.9) || !icindeMi(x, z, b.p)) continue; // yer yer boş
      if ([1.3, -1.3].some((d) => !icindeMi(x + EX * d, z + EZ * d, b.p)) || m.bos?.some((q) => icindeMi(x, z, q)) || yolda(x, z) || binaIcinde(x, z)) continue;
      M.push({ x, z, eski: eski && hash(u, v, 4) > 0.34 || !eski && hash(u, v, 4) < 0.05, yasli: eski, h: hash(u, v, 5) }); // eski bölümde üçte biri beton çerçeveli
      const a = anahtar(x, z); let l = kova.get(a); if (!l) kova.set(a, (l = [])); l.push(M.length - 1);
    }
  }
  if (!M.length) return null;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), mat = new THREE.Matrix4(), renk = new THREE.Color(), n = M.length, dizi = new Float32Array(n * 16), renkler = new Float32Array(n * 3);
  M.sort((a, b) => a.h - b.h); kova.clear(); // karışık sıra: uzakta ilk k tanesi çizilince her yerden eşit seyrelir
  M.forEach((m, i) => {
    const s = (m.eski ? 0.22 : 0.02) * (hash(m.x, m.z, 6) - 0.5), ex = EX * Math.cos(s) - EZ * Math.sin(s), ez = EZ * Math.cos(s) + EX * Math.sin(s), y0 = zemin.y(m.x - ex * 0.9, m.z - ez * 0.9), y1 = zemin.y(m.x + ex * 0.9, m.z + ez * 0.9), k = m.eski ? 0.8 + hash(m.x, m.z, 7) * 0.35 : 0.95 + hash(m.x, m.z, 7) * 0.1;
    X.set(ex * 1.8, Math.max(-0.8, Math.min(0.8, y1 - y0)), ez * 1.8).normalize(); Z.set(-ez, 0, ex); Y.crossVectors(Z, X);
    mat.makeBasis(X.multiplyScalar(k), Y.multiplyScalar(m.eski ? 0.6 + hash(m.x, m.z, 8) * 0.75 : k), Z.multiplyScalar(k)).setPosition(m.x, (y0 + y1) / 2, m.z).toArray(dizi, i * 16);
    const L = m.yasli ? ESKI : YENI, r = hash(m.x, m.z, 9); renk.set(L[Math.floor((m.eski ? r : r * r * 0.4 + r * 0.6) * L.length)]).multiplyScalar(0.92 + hash(m.x, m.z, 10) * 0.16).toArray(renkler, i * 3);
    const a = anahtar(m.x, m.z); let l = kova.get(a); if (!l) kova.set(a, (l = [])); l.push(i);
  });
  const grup = new THREE.Group(); grup.name = 'mezarlik'; const mal = malzeme('bina', { vertexColors: true }); mal.userData.outlineParameters = { visible: false };
  const orn = (geo, ad, enCok) => { const g = new THREE.InstancedMesh(geo, mal, enCok); g.name = ad; g.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(enCok * 3), 3); g.receiveShadow = true; grup.add(g); return g; };
  const uzak = orn(uzakGeo(), 'mezar_uzak', n); uzak.instanceMatrix.array.set(dizi); uzak.instanceColor.array.set(renkler); uzak.computeBoundingSphere();
  const KURE = uzak.boundingSphere, YARI = mobil ? 30 : 62, COK = mobil ? 220 : 900, yakin = [['mezar_eski', eskiGeo()], ['mezar_yeni', yeniGeo()]].map(([ad, g]) => { const o = orn(g, ad, COK); o.count = 0; o.boundingSphere = KURE.clone(); o.castShadow = !mobil; for (const q of [o.instanceMatrix, o.instanceColor]) q.setUsage(THREE.DynamicDrawUsage); return o; });
  let sx = Infinity, sz = Infinity;
  const yakinKur = (cx, cz) => { // yakındaki mezarların ayrıntılısı
    sx = cx; sz = cz; yakin[0].count = yakin[1].count = 0; const l = [], r = Math.ceil(YARI / H), ci = Math.floor(cx / H), cj = Math.floor(cz / H);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const k of kova.get((ci + i) * 65536 + cj + j) ?? []) { const d = Math.hypot(dizi[k * 16 + 12] - cx, dizi[k * 16 + 14] - cz); if (d < YARI) l.push([d, k]); }
    l.sort((a, b) => a[0] - b[0]);
    for (const [, k] of l) { const o = yakin[M[k].eski ? 0 : 1], c = o.count; if (c >= COK) continue; o.instanceMatrix.array.set(dizi.subarray(k * 16, k * 16 + 16), c * 16); o.instanceColor.array.set(renkler.subarray(k * 3, k * 3 + 3), c * 3); o.count = c + 1; }
    for (const o of yakin) { o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
  };
  uzak.onBeforeRender = (_r, _s, kamera) => {
    const e = kamera.matrixWorld.elements, d = Math.max(0, Math.hypot(e[12] - KURE.center.x, e[14] - KURE.center.z) - KURE.radius);
    uzak.count = Math.round(n * (mobil ? 0.6 * Math.max(0, 1 - Math.max(0, d - 40) / 160) : Math.max(0.2, 1 - Math.max(0, d - 120) / 500)));
    if (Math.hypot(e[12] - sx, e[14] - sz) > 5) yakinKur(e[12], e[14]);
  };
  const kapilar = mezarliklar.flatMap((m) => m.kapi ?? []), yapilar = mezarliklar.flatMap((m) => m.yapi ?? []); if (kapilar.length) { const k = new THREE.Mesh(kapiGeo(kapilar, yapilar, zemin), mal); k.name = 'mezarlik_kapi'; k.castShadow = k.receiveShadow = true; grup.add(k); }
  const engelMi = (x, z) => {
    for (const [kx, kz, dx, dz] of kapilar) { const a = (x - kx) * dx + (z - kz) * dz, b = -(x - kx) * dz + (z - kz) * dx; if (Math.abs(b) < 0.5 && Math.abs(a) > 1.65 && Math.abs(a) < 2.45) return true; }
    const i = Math.floor(x / H), j = Math.floor(z / H); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const k of kova.get((i + p) * 65536 + j + q) ?? []) { const dx = x - M[k].x, dz = z - M[k].z; if (Math.abs(dx * EX + dz * EZ) < 0.95 && Math.abs(-dx * EZ + dz * EX) < 0.36) return true; }
    return false;
  };
  return { grup, engelMi, sayi: { mezar: n, eski: M.filter((m) => m.eski).length, kapi: kapilar.length } };
}
