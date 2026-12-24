// Tarayıcısız araç önizlemesi: modeli işlemcide çizer → PNG (görünüş başına birkaç saniye; tuval dokuları düz renk çıkar, ekran ve yazı görünmez).
//   node araclar/arac-ciz.mjs <dosya> <çıktı öneki> <görünüş,görünüş,…> [mobil|sade] [yük adedi]     dosya: ornek/ altındaki ad (arac-kamyon) ya da 'tur:kamyon' (araclar-modeller.js üzerinden)
//   Görünüş: on arka yan yansag ust onduz arkaduz onyakin (boyuta göre) · kabin kabinasagi kabin:<sağa°>:<aşağı°> · x;y;z;bx;by;bz;açı (kamera ; baktığı yer ; görüş açısı)
// Yük adedi verilirse yukKoy({ tur: 'saman', adet }) çağrılır; KAPI=1 kapıyı açar.
import fs from 'node:fs'; import zlib from 'node:zlib';
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {}; console.warn = () => {};
const T = await import(new URL('../ornek/lib/three.module.js', import.meta.url).href);
const [dosya, onek, adlar, tip = '', yuk] = process.argv.slice(2); if (!adlar) { console.error('kullanım: node araclar/arac-ciz.mjs <dosya> <çıktı öneki> <görünüşler> [mobil|sade] [yük]'); process.exit(2); }
const modul = await import(new URL(`../ornek/${dosya.startsWith('tur:') ? 'araclar-modeller' : dosya}.js`, import.meta.url).href), kur = dosya.startsWith('tur:') ? (s) => modul.aracModeliOlustur(dosya.slice(4), s) : modul[Object.keys(modul).find((k) => /Olustur$/.test(k))] ?? Object.values(modul).find((f) => typeof f === 'function');
const sec = tip === 'mobil' ? { mobil: true } : tip === 'sade' ? { ic: false } : {}, m = kur(sec); if (+yuk) m.yukKoy?.({ tur: 'saman', adet: +yuk }); if (process.env.KAPI) m.kapiAc?.(+process.env.KAPI); m.grup.updateMatrixWorld(true);
{ let c = 0, t = 0; m.grup.traverse((o) => { let v = true; for (let p = o; p; p = p.parent) v = v && p.visible; if (!o.isMesh || !v) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1); if (n) { c++; t += n; } }); console.log(`${dosya} ${tip}: ${c} çizim, ${Math.round(t)} üçgen`); }
const G = 1000, Y = 580, D = 2, W = G * D, H = Y * D;
const kt = new T.Box3().setFromObject(m.grup), Lz = kt.max.z - kt.min.z, Hy = kt.max.y, oz = (kt.max.z + kt.min.z) / 2, zO = kt.max.z, zA = kt.min.z;
const GOR = { on: [2.6 + Lz * 0.32, Hy * 0.85, zO + Lz * 0.55, 0, Hy * 0.42, oz + Lz * 0.12, 34], arka: [-2.6 - Lz * 0.32, Hy * 0.95, zA - Lz * 0.55, 0, Hy * 0.42, oz - Lz * 0.12, 34], yan: [Lz * 1.9, Hy * 0.6, oz, 0, Hy * 0.48, oz, 32], yansag: [-Lz * 1.9, Hy * 0.6, oz, 0, Hy * 0.48, oz, 32],
  ust: [Lz * 0.4, Hy + Lz * 0.75, oz + Lz * 0.35, 0, Hy * 0.4, oz, 44], onduz: [0, Hy * 0.5, zO + 7, 0, Hy * 0.5, 0, 34], arkaduz: [0, Hy * 0.5, zA - 7, 0, Hy * 0.5, 0, 34], onyakin: [2.4, Hy * 0.55, zO + 2.6, 0.2, Hy * 0.4, zO - 0.6, 40], kabin: 'kabin', kabinasagi: 'asagi' };
for (const ad of adlar.split(',')) { const cikti = onek + ad.replace(/[;:]/g, '_') + '.png';
const kam = new T.PerspectiveCamera(32, G / Y, 0.05, 200), kb = ad.match(/^kabin:(-?[\d.]+):(-?[\d.]+)$/), g = kb ? 'kabin' : ad.includes(';') ? ad.split(';').map(Number) : GOR[ad]; if (!g) { console.error('görünüş yok:', ad); continue; }
if (typeof g === 'string') { m.icGorunum?.(true); m.grup.updateMatrixWorld(true); const p = m.kabinGoz(new T.Vector3()); kam.fov = 66; kam.position.copy(p); kam.quaternion.setFromEuler(new T.Euler(kb ? kb[2] * Math.PI / 180 : g === 'asagi' ? 0.7 : 0.155, kb ? -kb[1] * Math.PI / 180 : 0, 0, 'YXZ')); kam.rotateY(Math.PI); }
else { kam.position.set(g[0], g[1], g[2]); kam.fov = g[6]; kam.lookAt(g[3], g[4], g[5]); }
kam.updateProjectionMatrix(); kam.updateMatrixWorld(true);
const VP = new T.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse).elements, E = kam.position;
const R = new Float32Array(W * H * 3), Z = new Float32Array(W * H).fill(1e9), gun = new T.Vector3(0.55, 0.62, 0.56).normalize();
const gok = (x, y, z) => { if (y < 0) { const t = Math.min(1, -y * 6); return [0.42 - 0.24 * t, 0.42 - 0.25 * t, 0.42 - 0.26 * t]; } const t = Math.pow(Math.min(1, y), 0.45), b = Math.exp(-(((y - 0.16) / 0.07) ** 2)) * 0.25 * (0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 5)); return [0.92 - 0.62 * t - b, 0.96 - 0.50 * t - b, 1.02 - 0.28 * t - b]; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // zemin ve gök
  const v = new T.Vector3((x + 0.5) / W * 2 - 1, 1 - (y + 0.5) / H * 2, 0.5).unproject(kam).sub(E).normalize(), o = (y * W + x) * 3; let c = gok(v.x, v.y, v.z);
  if (v.y < 0) { const t = -E.y / v.y, px = E.x + v.x * t, pz = E.z + v.z * t, golge = 1 - 0.62 * Math.exp(-((Math.max(0, Math.abs(px) - 0.72) / 0.22) ** 2 + (Math.max(0, Math.abs(pz + 0.1) - 2.2) / 0.25) ** 2)); c = [0.36 * golge, 0.355 * golge, 0.34 * golge]; }
  R[o] = c[0]; R[o + 1] = c[1]; R[o + 2] = c[2]; }
const ciz = (P, N, C, rm, isikli, alfa, iki) => { // üçgen
  const q = []; for (const p of P) { const w = VP[3] * p.x + VP[7] * p.y + VP[11] * p.z + VP[15]; if (w < 0.03) return; q.push([(VP[0] * p.x + VP[4] * p.y + VP[8] * p.z + VP[12]) / w, (VP[1] * p.x + VP[5] * p.y + VP[9] * p.z + VP[13]) / w, w]); }
  const X = q.map((a) => (a[0] * 0.5 + 0.5) * W), YY = q.map((a) => (0.5 - a[1] * 0.5) * H), al = (X[1] - X[0]) * (YY[2] - YY[0]) - (X[2] - X[0]) * (YY[1] - YY[0]); if (Math.abs(al) < 1e-9 || (al > 0 && !iki)) return;
  const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(W - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...YY))), y1 = Math.min(H - 1, Math.ceil(Math.max(...YY)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let a = ((X[1] - x - 0.5) * (YY[2] - y - 0.5) - (X[2] - x - 0.5) * (YY[1] - y - 0.5)) / al, b = ((X[2] - x - 0.5) * (YY[0] - y - 0.5) - (X[0] - x - 0.5) * (YY[2] - y - 0.5)) / al, c = 1 - a - b; if (a < 0 || b < 0 || c < 0) continue;
    a /= q[0][2]; b /= q[1][2]; c /= q[2][2]; const w = 1 / (a + b + c), i = y * W + x; if (w >= Z[i]) continue; a *= w; b *= w; c *= w; if (!alfa) Z[i] = w;
    let nx = a * N[0].x + b * N[1].x + c * N[2].x, ny = a * N[0].y + b * N[1].y + c * N[2].y, nz = a * N[0].z + b * N[1].z + c * N[2].z; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const px = a * P[0].x + b * P[1].x + c * P[2].x, py = a * P[0].y + b * P[1].y + c * P[2].y, pz = a * P[0].z + b * P[1].z + c * P[2].z; let vx = px - E.x, vy = py - E.y, vz = pz - E.z; const d = Math.hypot(vx, vy, vz); vx /= d; vy /= d; vz /= d;
    let k = vx * nx + vy * ny + vz * nz; if (iki && k > 0) { nx = -nx; ny = -ny; nz = -nz; k = -k; } const rx = vx - 2 * k * nx, ry = vy - 2 * k * ny, rz = vz - 2 * k * nz;
    const [ru, me, kap] = rm, gl = gok(rx, ry * (1 - ru * 0.5) + ny * ru * 0.5, rz), fr = Math.pow(1 - Math.min(1, Math.max(0, -k)), 5), F = kap ? 0.05 + 0.75 * fr : (0.04 + 0.5 * fr) * (1 - ru), dif = Math.max(0, nx * gun.x + ny * gun.y + nz * gun.z), amb = 0.34 + 0.22 * ny, sp = Math.pow(Math.max(0, rx * gun.x + ry * gun.y + rz * gun.z), 12 / (ru * ru + 0.02)) * (1 - ru) * 1.6;
    for (let e = 0; e < 3; e++) { const t = C[e]; let v = isikli ? t * 1.1 + 0.05 : t * (1 - me) * (dif * 1.0 + amb) + t * me * gl[e] * 0.95 + F * gl[e] + sp * (me ? t + 0.2 : 0.7); const o = i * 3 + e; R[o] = alfa ? R[o] * (1 - alfa) + v * alfa : v; }
  } };
const seff = [], v3 = (a, i, M) => new T.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]).applyMatrix4(M);
m.grup.traverse((o) => { let gor = true; for (let p = o; p; p = p.parent) gor = gor && p.visible; if (!o.isMesh || !gor || o.isSkinnedMesh || !o.geometry.attributes.position?.count) return; (o.material.transparent && /cam/.test(o.name) ? seff.push(o) : isle(o)); }); seff.forEach((o) => isle(o, true));
function isle(o, cam = false) {
  const g = o.geometry, P = g.attributes.position.array, N = g.attributes.normal?.array, C = g.attributes.color, B = g.attributes.pbr?.array, K = g.attributes.kanal?.array, ix = g.index?.array, n = (ix ? ix.length : P.length / 3) / 3, ek = [];
  if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const M = new T.Matrix4(); o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (i % 2 && /teker/.test(o.name)) M.multiply(new T.Matrix4().makeRotationY(Math.PI)); ek.push(M); } else ek.push(o.matrixWorld);
  const mc = o.material.color ?? { r: 0.8, g: 0.8, b: 0.8 }, boya = /boya/.test(o.name);
  for (const M of ek) { const NM = new T.Matrix3().getNormalMatrix(M); for (let t = 0; t < n; t++) {
    const I = [0, 1, 2].map((q) => (ix ? ix[t * 3 + q] : t * 3 + q)), p = I.map((i) => v3(P, i, M)), nn = I.map((i) => (N ? new T.Vector3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(NM).normalize() : new T.Vector3(0, 1, 0)));
    const i = I[0], s = C?.itemSize ?? 3, c = [mc.r * (C ? C.array[i * s] : 1), mc.g * (C ? C.array[i * s + 1] : 1), mc.b * (C ? C.array[i * s + 2] : 1)]; let rm = B ? [B[i * 2], B[i * 2 + 1], 0] : [o.material.roughness ?? 0.7, o.material.metalness ?? 0, 0]; if (boya) rm = [0.3, 0.25, 1]; if (/plaka/.test(o.name)) { c[0] = c[1] = c[2] = 0.85; }
    ciz(p, nn, c, cam ? [0.02, 0, 1] : rm, (K?.[i] ?? 0) > 0 && !/_ic/.test(o.name), cam ? (C?.itemSize === 4 ? C.array[i * 4 + 3] : o.material.opacity) : 0, cam || o.material.side === T.DoubleSide);
  } }
}
const son = Buffer.alloc((G * 3 + 1) * Y), ton = (v) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v / (1 + 0.12 * v))), 1 / 2.2));
for (let y = 0; y < Y; y++) for (let x = 0; x < G; x++) for (let e = 0; e < 3; e++) { let v = 0; for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) v += Math.min(1.4, R[((y * D + a) * W + x * D + b) * 3 + e]); son[y * (G * 3 + 1) + 1 + x * 3 + e] = ton(v / (D * D)); }
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const par = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), k = Buffer.alloc(4); l.writeUInt32BE(d.length); k.writeUInt32BE(crc(b)); return Buffer.concat([l, b, k]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(G, 0); ih.writeUInt32BE(Y, 4); ih[8] = 8; ih[9] = 2;
fs.writeFileSync(cikti, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), par('IHDR', ih), par('IDAT', zlib.deflateSync(son)), par('IEND', Buffer.alloc(0))])); console.log(cikti); }
process.exit(0);
