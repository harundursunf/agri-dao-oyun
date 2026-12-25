// agir-boks-dene.mjs serit: işlemcide çizilmiş poz şeridi. Her senaryo bir satır; kol ve bacaklar ayrı renkte (sol mavi, sağ turuncu), eldiven kırmızı.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { T, V3, KIS, oyna, karakterKur, eldiven, tohumla, yer } from './agir-boks-dene.mjs';
export function tuval(W, H, zem = [0.93, 0.91, 0.88]) {
  const R = new Float32Array(W * H * 3), Z = new Float32Array(W * H).fill(1e9); for (let i = 0; i < W * H; i++) R.set(zem, i * 3);
  const t = { W, H, R, Z, alan: [0, 0, W, H], kam: null, isik: new V3(0.45, 0.75, 0.5).normalize() };
  t.kamera = (kam, alan) => { t.alan = alan; kam.aspect = alan[2] / alan[3]; kam.updateProjectionMatrix(); kam.updateMatrixWorld(true); t.VP = new T.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse).elements; t.goz = kam.position; };
  const yans = (p) => { const e = t.VP, w = e[3] * p.x + e[7] * p.y + e[11] * p.z + e[15]; if (w < 0.05) return null; const [ax, ay, aw, ah] = t.alan; return [ax + ((e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12]) / w * 0.5 + 0.5) * aw, ay + (0.5 - (e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]) / w * 0.5) * ah, w]; };
  const ab = new V3(), ac = new V3(), nn = new V3();
  t.ucgen = (a, b, c, renk, { iki = false, duz = false, n = null } = {}) => { // renk: [r,g,b] ya da köşe başına üç renk
    const A = yans(a), B = yans(b), C = yans(c); if (!A || !B || !C) return; const al = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(al) < 1e-9 || (al > 0 && !iki)) return;
    nn.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).normalize(); if (al > 0) nn.negate(); const s = duz ? 1 : 0.42 + 0.62 * Math.max(0, nn.dot(t.isik)) + 0.12 * nn.y; const kose = Array.isArray(renk[0]);
    const [ax, ay, aw, ah] = t.alan, x0 = Math.max(ax, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(ax + aw - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(ay, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(ay + ah - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let u = ((B[0] - x - 0.5) * (C[1] - y - 0.5) - (C[0] - x - 0.5) * (B[1] - y - 0.5)) / al, v = ((C[0] - x - 0.5) * (A[1] - y - 0.5) - (A[0] - x - 0.5) * (C[1] - y - 0.5)) / al, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue;
      u /= A[2]; v /= B[2]; q /= C[2]; const w = 1 / (u + v + q), i = y * W + x; if (w >= Z[i]) continue; Z[i] = w; for (let e = 0; e < 3; e++) R[i * 3 + e] = (kose ? (renk[0][e] * u + renk[1][e] * v + renk[2][e] * q) * w : renk[e]) * s; }
  };
  t.yaz = (yol) => { const son = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W * 3; x++) son[y * (W * 3 + 1) + 1 + x] = Math.round(255 * Math.pow(Math.min(1, Math.max(0, R[y * W * 3 + x])), 1 / 1.6));
    const cT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = cT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const par = (ad, d) => { const b = Buffer.concat([Buffer.from(ad), d]), l = Buffer.alloc(4), k = Buffer.alloc(4); l.writeUInt32BE(d.length); k.writeUInt32BE(crc(b)); return Buffer.concat([l, b, k]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
    fs.writeFileSync(yol, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), par('IHDR', ih), par('IDAT', zlib.deflateSync(son)), par('IEND', Buffer.alloc(0))])); console.log(yol); };
  return t;
}
const renkSec = (ad) => (/^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb).*_l$/.test(ad) ? [0.32, 0.5, 0.78] : /^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb).*_r$/.test(ad) ? [0.85, 0.52, 0.25] : /^(thigh|calf)_l/.test(ad) ? [0.3, 0.36, 0.5] : /^(thigh|calf)_r/.test(ad) ? [0.5, 0.36, 0.28] : /^(foot|ball)/.test(ad) ? [0.2, 0.18, 0.17] : /head|neck|cene/.test(ad) ? [0.86, 0.68, 0.55] : [0.6, 0.6, 0.62]);
export function karakterCiz(t, k, { eldivenRenk = [0.75, 0.12, 0.1], elCiz = true } = {}) {
  k.model.traverse((o) => { if (!o.isSkinnedMesh || !o.visible) return;
    const g = o.geometry, n = g.attributes.position.count, P = (o.userData._p ??= Array.from({ length: n }, () => new V3())), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const C = (o.userData._c ??= Array.from({ length: n }, (_, i) => { let en = 0, b = 0; for (const [s, w] of [[si.getX(i), sw.getX(i)], [si.getY(i), sw.getY(i)], [si.getZ(i), sw.getZ(i)], [si.getW(i), sw.getW(i)]]) if (w > en) { en = w; b = s; } return renkSec(o.skeleton.bones[b].name); }));
    for (let i = 0; i < n; i++) o.getVertexPosition(i, P[i]).applyMatrix4(o.matrixWorld);
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) t.ucgen(P[ix[i]], P[ix[i + 1]], P[ix[i + 2]], C[ix[i]]); });
  if (elCiz) for (const y of ['l', 'r']) { const m = eldiven(k, y), s = new T.SphereGeometry(0.074, 10, 8), p = s.attributes.position, L = []; for (let i = 0; i < p.count; i++) L.push(new V3().fromBufferAttribute(p, i).add(m)); const ix = s.index.array; for (let i = 0; i < ix.length; i += 3) t.ucgen(L[ix[i]], L[ix[i + 1]], L[ix[i + 2]], eldivenRenk); }
}
export async function serit() {
  const [, , , ad = 'ana', liste = 'rd', onek = 'boks-serit'] = process.argv, adlar = liste.split(','), N = +(process.env.N ?? 9), EN = +(process.env.EN ?? 190), BOY = +(process.env.BOY ?? 270), ACI = (process.env.KAM ?? '35').split(',').map(Number);
  tohumla(7); const k = await karakterKur(ad), t = tuval(EN * N, BOY * adlar.length * ACI.length); let sira = 0; k.model.updateMatrixWorld(true);
  for (const sn of adlar) { const s = KIS[sn], ara = process.env.HIZ ? +process.env.HIZ : (s.son - s.bas) / (N - 1); let no = 0;
    for (const [sure] of oyna(k, s)) { if (no >= N || sure < s.bas + no * ara - 1e-6) continue;
      ACI.forEach((a, i) => { const r = (a * Math.PI) / 180, p = k.grup.position, kam = new T.PerspectiveCamera(process.env.YAKIN ? 17 : 24, 1, 0.1, 50); kam.position.set(p.x + Math.sin(r) * 4.6, 1.35, p.z + Math.cos(r) * 4.6); kam.lookAt(p.x, process.env.YAKIN ? 1.3 : 0.92, p.z + 0.12); t.kamera(kam, [no * EN, (sira + i) * BOY, EN, BOY]);
        const z = 0.0, q = 1.1, y0 = [new V3(p.x - q, z, p.z - q), new V3(p.x - q, z, p.z + q), new V3(p.x + q, z, p.z + q), new V3(p.x + q, z, p.z - q)]; t.ucgen(y0[0], y0[1], y0[2], [0.62, 0.6, 0.57], { iki: true, duz: true }); t.ucgen(y0[0], y0[2], y0[3], [0.62, 0.6, 0.57], { iki: true, duz: true }); karakterCiz(t, k); });
      no++; }
    sira += ACI.length; }
  t.yaz(new URL(`../ciktilar/gece/${onek}.png`, import.meta.url).pathname.slice(1));
}
