// Boks salonunun çizimi: salon (tek ağ, ışığı köşelere pişmiş, tek doku), tavandan zincirle asılı torba (sarkaç, ezilen bez), toz,
// yere düşen gölge lekeleri, eldivenler ve sokaktaki kapı. Yeni ışık yok: salonun kendisi ışıktan etkilenmez, renkleri pişmiştir.
//   salonKur({ mobil }) → { grup, torba, golge(i, x, z, r, k), toz(x, y, z, g), guncelle(dt), engel(x, z), cizim, ucgen }   yerel eksen: taban ortası 0, kapı +z duvarında
//   eldivenKur(kemik, renk) → SkinnedMesh (iki el kemiğine bağlı, tek çizim)      cepheKur({ mobil }) → { grup, gece(k) }
import * as THREE from './lib/three.module.js';
import { ELDIVEN_R } from './boks-hareket.js';

export const SALON = { en: 6, boy: 4.5, tavan: 3.4, ring: { x: -2.2, z: -0.3, yari: 2.12, ip: 1.94, y: 0.25 }, torba: { x: 3.1, z: -1.5 }, kapi: { x: 2.7, z: 4.5 } };
const R = SALON.ring, T0 = SALON.torba, V3 = THREE.Vector3;
const c1 = new THREE.Color();

// ---------------------------------------------------------------- doku: tek tuval, bölmeli
const DB = 1024;
const BOLGE = { beyaz: [4, 4, 24, 24], tahta: [0, 256, 256, 256], tugla: [256, 256, 256, 256], siva: [512, 256, 256, 256], minder: [768, 256, 256, 256], branda: [0, 512, 512, 512],
  ad: [512, 0, 512, 128], soz: [512, 128, 512, 96], puan: [512, 512, 256, 320], saat: [768, 512, 128, 128], ayna: [768, 640, 128, 256], cam: [896, 512, 128, 128], kapi: [896, 640, 128, 256], kural: [512, 832, 256, 160], cikis: [768, 896, 128, 48], raunt: [32, 0, 224, 224], lamba: [900, 900, 100, 60] };
const YAZI = '"Barlow Condensed", "Barlow C", Barlow, "Arial Narrow", system-ui, sans-serif';
function eldivenResmi(g, x, y, s, renk, kordon) { // sade eldiven simgesi
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = renk; g.beginPath(); g.moveTo(-0.3, 0.42); g.lineTo(-0.34, 0.05); g.bezierCurveTo(-0.5, -0.5, 0.42, -0.62, 0.42, -0.1); g.bezierCurveTo(0.42, 0.14, 0.3, 0.2, 0.26, 0.42); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(-0.3, 0.02, 0.14, 0.24, 0.35, 0, 7); g.fill(); g.fillStyle = kordon; g.fillRect(-0.31, 0.3, 0.58, 0.1); g.restore();
}
function salonDokusu(mobil) {
  const c = document.createElement('canvas'), k = mobil ? 0.5 : 1; c.width = c.height = DB * k; const g = c.getContext('2d'); g.scale(k, k);
  let t = 11; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const B = (ad, f) => { const [x, y, w, h] = BOLGE[ad]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const leke = (w, h, n, renk, en) => { for (let i = 0; i < n; i++) { g.fillStyle = renk(r()); const e = 2 + r() * en; g.beginPath(); g.ellipse(r() * w, r() * h, e, e * (0.4 + r() * 0.6), r() * 3, 0, 7); g.fill(); } };
  g.fillStyle = '#fff'; g.fillRect(0, 0, DB, DB);
  B('tahta', (w, h) => { for (let i = 0; i < 6; i++) { const y = (i * h) / 6, v = 0.8 + 0.2 * r(); g.fillStyle = `rgb(${255 * v | 0},${246 * v | 0},${232 * v | 0})`; g.fillRect(0, y, w, h / 6); for (let j = 0; j < 9; j++) { g.strokeStyle = `rgba(60,34,14,${0.05 + r() * 0.12})`; g.lineWidth = 0.6 + r(); g.beginPath(); const yy = y + r() * h / 6; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + r() * 5 - 2.5, w * 0.6, yy + r() * 5 - 2.5, w, yy); g.stroke(); } g.fillStyle = 'rgba(20,10,4,0.65)'; g.fillRect(0, y, w, 1.6); g.fillRect(((i * 97) % 200) + 20, y, 1.6, h / 6); } });
  B('tugla', (w, h) => { g.fillStyle = '#8d8078'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) { const v = 0.72 + 0.28 * r(); g.fillStyle = `rgb(${250 * v | 0},${235 * v | 0},${225 * v | 0})`; g.fillRect(j * 64 + (i % 2) * 32 + 2, i * 32 + 2, 60, 28); } leke(w, h, 60, () => 'rgba(30,14,8,0.10)', 7); });
  B('siva', (w, h) => { g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, w, h); leke(w, h, 160, (q) => (q < 0.5 ? 'rgba(90,70,40,0.045)' : 'rgba(255,255,255,0.25)'), 16); });
  B('minder', (w, h) => { g.fillStyle = '#e9e9ea'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); leke(w, h, 90, () => 'rgba(20,20,24,0.10)', 9); });
  B('branda', (w, h) => { g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); leke(w, h, 170, (q) => `rgba(96,78,52,${0.03 + q * 0.05})`, 26); g.strokeStyle = 'rgba(70,60,48,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.strokeStyle = 'rgba(150,40,30,0.8)'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h / 2, 88, 0, 7); g.stroke(); eldivenResmi(g, w / 2, h / 2 + 6, 104, 'rgba(150,40,30,0.75)', 'rgba(236,230,216,0.9)'); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(40,34,28,0.10)'; g.lineWidth = 3 + r() * 4; const x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); g.stroke(); } });
  const levha = (ad, zem, cer, f) => B(ad, (w, h) => { g.fillStyle = zem; g.fillRect(0, 0, w, h); g.strokeStyle = cer; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.textAlign = 'center'; g.textBaseline = 'middle'; f(w, h); });
  levha('ad', '#6f241d', '#e8c98a', (w, h) => { g.fillStyle = '#f6e7c4'; g.font = `800 82px ${YAZI}`; g.fillText('BOKS SALONU', w / 2, h / 2 + 4, w - 150); eldivenResmi(g, 48, h / 2, 62, '#e8c98a', '#6f241d'); eldivenResmi(g, w - 48, h / 2, 62, '#e8c98a', '#6f241d'); });
  levha('soz', '#efe4cb', '#6f241d', (w, h) => { g.fillStyle = '#5a211b'; g.font = `800 52px ${YAZI}`; g.fillText('SAYGI · NEFES · DENGE', w / 2, h / 2 + 3, w - 40); });
  levha('puan', '#23282d', '#8b949c', (w) => { g.fillStyle = '#f3efe4'; g.font = `800 40px ${YAZI}`; g.fillText('SAYILAR', w / 2, 44); g.font = `700 31px ${YAZI}`; [['Direkt', 1], ['Kroşe', 2], ['Aparkat', 2], ['Tekme', 2], ['Diz çöktürme', 3]].forEach(([a, b], i) => { const y = 98 + i * 44; g.textAlign = 'left'; g.fillText(a, 28, y, 170); g.textAlign = 'right'; g.fillStyle = '#ffcf6b'; g.fillText(b, w - 28, y); g.fillStyle = '#f3efe4'; }); });
  levha('kural', '#f0e6cf', '#3a4a5a', (w) => { g.fillStyle = '#27323d'; g.font = `800 32px ${YAZI}`; g.fillText('ÖNCE SELAM', w / 2, 42); g.font = `600 25px ${YAZI}`; g.fillText('Sonra eldiven', w / 2, 80); g.fillText('Rakip düşmanın değil', w / 2, 112, w - 30); });
  levha('cikis', '#1f5c36', '#1f5c36', (w, h) => { g.fillStyle = '#fff'; g.font = `800 34px ${YAZI}`; g.fillText('ÇIKIŞ', w / 2, h / 2 + 2); });
  B('saat', (w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.strokeStyle = '#24262a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 2 : 5; const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(Math.sin(a) * 42, Math.cos(a) * 42); g.lineTo(Math.sin(a) * 50, Math.cos(a) * 50); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(-16, -22); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, -30); g.stroke(); });
  B('ayna', (w, h) => { const a = g.createLinearGradient(0, 0, w, h); a.addColorStop(0, '#c9ccc4'); a.addColorStop(0.45, '#8f8f86'); a.addColorStop(1, '#5f5a52'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,210,0.35)'; g.fillRect(18, 16, 60, 16); g.fillStyle = 'rgba(110,36,30,0.35)'; g.fillRect(0, h * 0.62, w, h * 0.2); g.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(20 + i * 34, 0); g.lineTo(44 + i * 34, 0); g.lineTo(i * 34 - 40, h); g.lineTo(i * 34 - 62, h); g.fill(); } });
  B('cam', (w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#fff8e8'); a.addColorStop(1, '#e8dcc2'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#4c4741'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); g.fillRect(w / 2 - 3, 0, 6, h); });
  B('kapi', (w, h) => { g.fillStyle = '#7b4a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4d2c17'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.strokeRect(20, h * 0.55, w - 40, h * 0.36); g.fillStyle = '#d9d2bd'; g.fillRect(20, 22, w - 40, h * 0.42); g.strokeRect(20, 22, w - 40, h * 0.42); g.fillStyle = '#d8b45a'; g.fillRect(w - 20, h * 0.48, 8, 26); });
  B('raunt', (w, h) => { g.fillStyle = '#efe4cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4a7a'; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); eldivenResmi(g, w * 0.34, h * 0.5, 96, '#a83226', '#efe4cb'); g.save(); g.translate(w, 0); g.scale(-1, 1); eldivenResmi(g, w * 0.34, h * 0.5, 96, '#1f4a7a', '#efe4cb'); g.restore(); });
  B('lamba', (w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); });
  g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32);
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = mobil ? 2 : 6; return d;
}

// ---------------------------------------------------------------- pişmiş ışık ve yığın
const LAMBA = [[R.x - 0.95, 3.2, R.z, 1.25], [R.x + 0.95, 3.2, R.z, 1.25], [T0.x, 3.2, T0.z + 0.5, 1.15], [2.9, 3.2, 2.4, 0.95]];
const ISIK = [1.0, 0.9, 0.74], ORTAM = [0.4, 0.375, 0.36];
function pisir(x, y, z, nx, ny, nz, renk, cik) {
  let e = 0;
  for (const [lx, ly, lz, g] of LAMBA) { const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.hypot(dx, dy, dz) || 1e-3, k = Math.max(0, (dx * nx + dy * ny + dz * nz) / d); e += (g * (0.12 + 0.88 * k)) / (1 + (d / 2.3) ** 2); }
  const E = SALON.en, D = SALON.boy; let ao = 1;
  if (Math.abs(ny) > 0.5) ao *= 1 - 0.42 * Math.exp(-Math.min(E - Math.abs(x), D - Math.abs(z)) / 0.3); else ao *= (1 - 0.4 * Math.exp(-y / 0.28)) * (1 - 0.3 * Math.exp(-(SALON.tavan - y) / 0.25));
  if (ny > 0.5 && y < 0.02) { const q = Math.max(Math.abs(x - R.x), Math.abs(z - R.z)) - R.yari; ao *= 1 - 0.6 * Math.exp(-Math.max(0, q) / 0.22); ao *= 1 - 0.3 * Math.exp(-Math.max(0, Math.hypot(x - 5.55, (z - 1.7) * 0.35) - 0.2) / 0.3); }
  const a = 0.62 + 0.38 * (ny * 0.5 + 0.5);
  for (let i = 0; i < 3; i++) cik.push(Math.min(1.35, renk[i] * (ORTAM[i] * a + ISIK[i] * e) * ao));
}
class Yigin {
  constructor(isikli = true) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.isikli = isikli; this.olcu = DB; this.bolge = BOLGE; }
  kose(x, y, z, nx, ny, nz, u, v, renk) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); if (this.isikli) pisir(x, y, z, nx, ny, nz, renk, this.c); else this.c.push(...renk); return this.p.length / 3 - 1; }
  // düzlem: köşe o, kenarlar a ve b (n = a × b dışa bakar), na × nb parça; doku her parçada baştan (kareli) ya da bütününe yayılır; parlak: ışık pişmez
  duz(o, a, b, na, nb, renk, doku = 'beyaz', { kareli = false, parlak = 0 } = {}) {
    const [bx, by, bw, bh] = this.bolge[doku], S = this.olcu, pay = 1.5, U = (k) => (bx + pay + k * (bw - 2 * pay)) / S, W = (k) => 1 - (by + pay + (1 - k) * (bh - 2 * pay)) / S;
    const n = new V3().crossVectors(new V3(...a), new V3(...b)).normalize(), rk = Array.isArray(renk) ? renk : c1.set(renk).toArray(), eski = this.isikli; if (parlak) this.isikli = false; const R2 = parlak ? rk.map((q) => q * parlak) : rk;
    const nokta = (s, t, us, vt) => this.kose(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, n.x, n.y, n.z, U(us), W(vt), R2);
    if (kareli) { for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = [nokta(i / na, j / nb, 0, 0), nokta((i + 1) / na, j / nb, 1, 0), nokta((i + 1) / na, (j + 1) / nb, 1, 1), nokta(i / na, (j + 1) / nb, 0, 1)]; this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
    else { const ilk = this.p.length / 3; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) nokta(i / na, j / nb, i / na, j / nb); for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = ilk + j * (na + 1) + i; this.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); } }
    this.isikli = eski;
  }
  // kutu: merkez, boyutlar; on: +z yüzünün dokusu; atla: çizilmeyen yüzler ('t' taban, 'a' arka …)
  kutu(x, y, z, w, h, d, renk, { on = 'beyaz', doku = 'beyaz', atla = '', ry = 0, parlak = 0, onRenk = null } = {}) {
    const c = Math.cos(ry), s = Math.sin(ry), Rn = (a) => [a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c], P = (a) => { const q = Rn(a); return [x + q[0], y + q[1], z + q[2]]; }, X = w / 2, Yy = h / 2, Zz = d / 2;
    const yuz = (ad, o, a, b, dk, rk = renk) => { if (!atla.includes(ad)) this.duz(P(o), Rn(a), Rn(b), 1, 1, rk, dk, { parlak }); };
    yuz('o', [-X, -Yy, Zz], [w, 0, 0], [0, h, 0], on, onRenk ?? renk); yuz('a', [X, -Yy, -Zz], [-w, 0, 0], [0, h, 0], doku); yuz('r', [X, -Yy, Zz], [0, 0, -d], [0, h, 0], doku); yuz('l', [-X, -Yy, -Zz], [0, 0, d], [0, h, 0], doku);
    yuz('u', [-X, Yy, Zz], [w, 0, 0], [0, 0, -d], doku); yuz('t', [-X, -Yy, -Zz], [w, 0, 0], [0, 0, d], doku);
  }
  geo(g, m, renk, doku = 'beyaz') { // three geometrisi (doku: tek renk bölgesinin ortası)
    const [bx, by, bw, bh] = this.bolge[doku], S = this.olcu, u = (bx + bw / 2) / S, v = 1 - (by + bh / 2) / S, q = g.index ? g : g, P = q.attributes.position, N = q.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), a = new V3(), b = new V3(), rk = Array.isArray(renk) ? renk : c1.set(renk).toArray(), ilk = this.p.length / 3;
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.kose(a.x, a.y, a.z, b.x, b.y, b.z, u, v, rk); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(ilk + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(ilk + i); g.dispose();
  }
  boru(a, b, r0, renk, seg = 6, r1 = r0, kapak = false) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length(); this.geo(new THREE.CylinderGeometry(r1, r0, L, seg, 1, !kapak), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), renk); }
  kure(x, y, z, r, renk, sx = 1, sy = 1, sz = 1, a = 10, b = 7) { this.geo(new THREE.SphereGeometry(r, a, b), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z), renk); }
  bitir() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

function salonGeo() {
  const y = new Yigin(), E = SALON.en, D = SALON.boy, H = SALON.tavan;
  // kabuk: tahta zemin, sıva duvarlar (altı yağlı boya), arkada tuğla, tavan ve kirişler
  y.duz([-E, 0, D], [2 * E, 0, 0], [0, 0, -2 * D], 12, 9, '#9a6a42', 'tahta', { kareli: true });
  y.duz([-E, H, -D], [2 * E, 0, 0], [0, 0, 2 * D], 12, 9, '#8d8173', 'siva', { kareli: true });
  const duvar = (o, a, n) => { const L = Math.hypot(...a); y.duz(o, a, [0, 1.25, 0], n, 2, '#7d2f26', 'siva', { kareli: true }); y.duz([o[0], 1.25, o[2]], a, [0, H - 1.25, 0], n, 3, '#e3d2b2', 'siva', { kareli: true }); void L; };
  y.duz([-E, 0, -D], [2 * E, 0, 0], [0, H, 0], 12, 4, '#b06a50', 'tugla', { kareli: true });
  duvar([E, 0, -D], [0, 0, 2 * D], 9); duvar([-E, 0, D], [0, 0, -2 * D], 9); duvar([E, 0, D], [-2 * E, 0, 0], 12);
  for (const [x, z, w, d] of [[E - 0.015, 0, 0.03, 2 * D], [-E + 0.015, 0, 0.03, 2 * D], [0, D - 0.015, 2 * E, 0.03]]) y.kutu(x, 1.27, z, w, 0.07, d, '#4a2a1c'); // tahta kuşak
  for (const [x, z, w, d] of [[E - 0.02, 0, 0.04, 2 * D], [-E + 0.02, 0, 0.04, 2 * D], [0, D - 0.02, 2 * E, 0.04], [0, -D + 0.02, 2 * E, 0.04]]) y.kutu(x, 0.06, z, w, 0.12, d, '#3a2418', { atla: 't' }); // süpürgelik
  for (const x of [-4.15, -0.25, T0.x]) y.kutu(x, H - 0.09, 0, 0.2, 0.18, 2 * D, '#5d4a3a', { atla: 'u' });
  // lambalar: asma metal başlık + ışıyan yüz
  for (const [x, , z] of LAMBA) { y.boru([x, H, z], [x, 3.0, z], 0.012, '#2a2a2c', 4); y.kutu(x, 2.98, z, 0.98, 0.07, 0.3, '#2f3a36'); y.duz([x - 0.46, 2.94, z - 0.12], [0.92, 0, 0], [0, 0, 0.24], 1, 1, '#ffedc8', 'lamba', { parlak: 1.35 }); }
  // yüksek buzlu pencereler (solda)
  for (const z of [-2.6, 0.2, 3.0]) y.duz([-E + 0.02, 2.2, z + 0.65], [0, 0, -1.3], [0, 0.8, 0], 1, 1, '#fff1d6', 'cam', { parlak: 0.95 });
  // ---- ring: alçak platform, branda, köşe direkleri, halatlar
  { const q = R.yari, h = R.y; y.duz([R.x - q, h, R.z + q], [2 * q, 0, 0], [0, 0, -2 * q], 9, 9, '#dcd3bf', 'branda');
    for (const [ox, oz, ax, az] of [[-q, q, 2 * q, 0], [q, q, 0, -2 * q], [q, -q, -2 * q, 0], [-q, -q, 0, 2 * q]]) { y.duz([R.x + ox, 0, R.z + oz], [ax, 0, az], [0, h, 0], 8, 1, '#23425f', 'siva', { kareli: true }); }
    const ip = R.ip, K = ['#b3271f', '#e8e4da', '#1f4f8f', '#e8e4da']; let i = 0;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const px = R.x + sx * (ip + 0.1), pz = R.z + sz * (ip + 0.1); y.boru([px, h, pz], [px, h + 1.28, pz], 0.045, '#3b3f45', 8, 0.045, true); // köşe minderi ringin ortasına bakar
      y.kutu(px - sx * 0.1, h + 0.76, pz - sz * 0.1, 0.24, 0.98, 0.09, K[i], { ry: Math.atan2(-sx, -sz), on: 'siva' }); i++; }
    const HR = ['#b3271f', '#ece8de', '#1f4f8f']; for (let k = 0; k < 3; k++) { const yy = h + 0.42 + k * 0.36; for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) y.boru([R.x + a[0] * ip, yy, R.z + a[1] * ip], [R.x + b[0] * ip, yy, R.z + b[1] * ip], 0.021, HR[k], 6); }
    y.kutu(R.x + q + 0.24, 0.07, 0.9, 0.42, 0.14, 0.9, '#6b4a30', { doku: 'tahta', atla: 't' }); // basamak
    // köşe tabureleri ve su kovası (ringin dışında)
    for (const [x, z, k] of [[R.x + q + 0.25, R.z + q + 0.15, '#b3271f'], [R.x - q - 0.3, R.z - q + 0.1, '#1f4f8f']]) { y.boru([x, 0.4, z], [x, 0.46, z], 0.17, k, 12, 0.17, true); for (let a = 0; a < 3; a++) { const c = Math.cos(a * 2.1), s = Math.sin(a * 2.1); y.boru([x + c * 0.17, 0, z + s * 0.17], [x + c * 0.1, 0.4, z + s * 0.1], 0.014, '#777b80', 5); } } }
  // ---- torba köşesi: yerde minder, tavanda kanca plakası
  y.kutu(T0.x, 0.012, T0.z, 2.3, 0.024, 2.3, '#3c4047', { atla: 'tu' }); y.duz([T0.x - 1.15, 0.026, T0.z + 1.15], [2.3, 0, 0], [0, 0, -2.3], 4, 4, '#565b63', 'minder', { kareli: true });
  y.kutu(T0.x, 3.2, T0.z, 0.26, 0.05, 0.26, '#2c2e31');
  // duvarlardaki levhalar
  y.kutu(R.x, 2.72, -D + 0.03, 3.3, 0.82, 0.05, '#3a2418', { on: 'ad', onRenk: '#ffffff', atla: 'a' }); y.kutu(R.x, 2.12, -D + 0.03, 2.5, 0.42, 0.04, '#3a2418', { on: 'soz', onRenk: '#ffffff', atla: 'a' });
  y.kutu(1.05, 2.05, -D + 0.03, 0.9, 1.12, 0.05, '#3a2418', { on: 'puan', onRenk: '#ffffff', atla: 'a' }); y.kutu(5.0, 2.45, -D + 0.03, 0.62, 0.62, 0.06, '#24262a', { on: 'saat', onRenk: '#ffffff', atla: 'a' });
  y.kutu(E - 0.03, 2.25, 1.7, 1.25, 0.78, 0.05, '#3a2418', { on: 'kural', onRenk: '#ffffff', atla: 'a', ry: -Math.PI / 2 }); y.kutu(-1.6, 2.35, D - 0.03, 1.0, 1.0, 0.05, '#3a2418', { on: 'raunt', onRenk: '#ffffff', atla: 'a', ry: Math.PI });
  // ayna (sağ duvar, torbanın yanında) ve çerçevesi
  y.kutu(E - 0.03, 1.35, -1.35, 1.1, 2.0, 0.05, '#4a2a1c', { atla: 'a', ry: -Math.PI / 2 }); y.duz([E - 0.06, 0.42, -1.35 - 0.48], [0, 0, 0.96], [0, 1.86, 0], 1, 1, '#ffffff', 'ayna', { parlak: 0.62 });
  // ---- eldiven askısı (sağ duvar, arka köşe): tahta, çiviler, asılı eldiven çiftleri, atlama ipleri
  { const x = E - 0.05; y.kutu(x, 1.86, -3.35, 1.7, 0.14, 0.05, '#6b4a30', { ry: -Math.PI / 2, doku: 'tahta' });
    ['#a8281f', '#23528f', '#2f8050', '#c08a26'].forEach((k, i) => { const z = -4.0 + i * 0.36; y.boru([x, 1.86, z], [x - 0.12, 1.88, z], 0.012, '#8a8d90', 5); for (const s of [-1, 1]) { const zz = z + s * 0.065; y.boru([x - 0.09, 1.87, z], [x - 0.1, 1.72, zz], 0.004, '#efe9da', 3); y.kure(x - 0.1, 1.56, zz, 0.075, k, 0.85, 1.25, 0.8); y.boru([x - 0.1, 1.63, zz], [x - 0.1, 1.72, zz], 0.05, '#ece6d8', 9, 0.052); y.kure(x - 0.15, 1.58, zz, 0.032, k, 1, 1.5, 1, 7, 5); } });
    for (let i = 0; i < 2; i++) { const z = -2.5 + i * 0.12; y.boru([x - 0.02, 1.86, z], [x - 0.1, 1.88, z], 0.012, '#8a8d90', 5); y.geo(new THREE.TorusGeometry(0.2 + i * 0.02, 0.008, 5, 18), new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new V3(0.45, 1.5, 1)).setPosition(x - 0.08, 1.56, z), i ? '#d6d0c0' : '#c98a2b'); } }
  // ---- bank (sağ duvar), havlu, sağlık topları, dambıllar
  { const x = 5.55; for (let i = 0; i < 3; i++) y.kutu(x - 0.14 + i * 0.14, 0.46, 1.7, 0.12, 0.035, 2.1, '#a87848', { doku: 'tahta' }); for (const z of [0.85, 2.55]) { y.kutu(x - 0.13, 0.22, z, 0.05, 0.44, 0.06, '#2f3236', { atla: 't' }); y.kutu(x + 0.13, 0.22, z, 0.05, 0.44, 0.06, '#2f3236', { atla: 't' }); y.kutu(x, 0.42, z, 0.36, 0.04, 0.05, '#2f3236'); }
    y.kutu(x - 0.02, 0.488, 2.3, 0.42, 0.022, 0.32, '#e9e6df', { doku: 'siva' }); y.kutu(x - 0.235, 0.38, 2.3, 0.02, 0.2, 0.32, '#dcd8cf', { doku: 'siva' });
    y.kure(5.62, 0.16, 3.3, 0.16, '#7a3a22', 1, 1, 1, 14, 10); y.kure(5.25, 0.13, 3.75, 0.13, '#2d4a63', 1, 1, 1, 12, 9);
    for (const [bx, bz] of [[1.35, -4.1], [1.75, -4.05], [2.15, -4.12]]) { y.boru([bx - 0.12, 0.1, bz], [bx + 0.12, 0.1, bz], 0.016, '#b9bcc0', 6); for (const s of [-1, 1]) y.boru([bx + s * 0.11, 0.1, bz], [bx + s * 0.18, 0.1, bz], 0.09, '#2a2c30', 8, 0.09, true); } }
  // ---- kapı (ön duvar) ve ÇIKIŞ levhası
  { const k = SALON.kapi; y.kutu(k.x, 1.07, D - 0.03, 1.16, 2.14, 0.06, '#3a2418', { atla: 'at', ry: Math.PI }); y.duz([k.x + 0.5, 0.02, D - 0.07], [-1.0, 0, 0], [0, 2.04, 0], 1, 1, '#d8c9b4', 'kapi', {}); y.duz([k.x + 0.28, 2.26, D - 0.03], [-0.56, 0, 0], [0, 0.22, 0], 1, 1, '#ffffff', 'cikis', { parlak: 0.9 }); }
  return y.bitir();
}

// ---------------------------------------------------------------- torba: sarkaç + kendi yalpası + dönmesi
const TB = { kanca: 3.18, zincir: 1.2, boy: 1.5, r: 0.18, kutle: 34 };
export const TORBA_R = TB.r;
export function torbaFizigi() { // saf hesap (denemesi: araclar/agir-boks-akis.mjs torba)
  const L = TB.zincir + TB.boy * 0.5, g = 9.81, s = { x: 0, z: 0, vx: 0, vz: 0, yx: 0, yz: 0, wx: 0, wz: 0, don: 0, wd: 0, L };
  s.vur = (nx, nz, guc, y, yanal = 0) => { // n: itiş yönü (birim), guc: vuruşun gücü (VURUS.guc × nefes), y: tabandan yükseklik, yanal: eksenden kaçıklık (m)
    const J = 1.7 * guc, ort = TB.kanca - L; s.vx += (nx * J) / TB.kutle; s.vz += (nz * J) / TB.kutle; const k = (J * (ort - y)) / 7.5; s.wx += nx * k; s.wz += nz * k; s.wd += (J * yanal) / 0.75;
  };
  s.adim = (dt) => { const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
    for (let i = 0; i < n; i++) { const q = Math.hypot(s.x, s.z), k = g / L / Math.sqrt(1 + (q / L) ** 2), c = 0.42 + 0.5 * q;
      s.vx += (-k * s.x - c * s.vx) * h; s.vz += (-k * s.z - c * s.vz) * h; s.x += s.vx * h; s.z += s.vz * h;
      s.wx += (-58 * s.yx - 2.6 * s.wx) * h; s.wz += (-58 * s.yz - 2.6 * s.wz) * h; s.yx += s.wx * h; s.yz += s.wz * h; s.wd += (-3.2 * s.don - 0.9 * s.wd) * h; s.don += s.wd * h; }
    const m = Math.hypot(s.x, s.z); if (m > 0.62) { const k = 0.62 / m; s.x *= k; s.z *= k; s.vx *= 0.6; s.vz *= 0.6; } };
  s.enerji = () => 0.5 * (s.vx ** 2 + s.vz ** 2) + 0.5 * (g / L) * (s.x ** 2 + s.z ** 2) + 0.02 * (s.wx ** 2 + s.wz ** 2 + 58 * (s.yx ** 2 + s.yz ** 2));
  return s;
}
function torbaKur() {
  const F = torbaFizigi(), kok = new THREE.Group(); kok.position.set(T0.x, TB.kanca, T0.z);
  // zincir (kancadan döner halkaya, sonra dört askı); köken: kanca
  const zy = new Yigin(false), dal = 0.3, Lz = TB.zincir - dal; const demir = [0.32, 0.33, 0.35];
  for (let i = 0; i < 13; i++) zy.geo(new THREE.TorusGeometry(0.02, 0.0055, 4, 8), new THREE.Matrix4().makeRotationY((i % 2) * 1.57).scale(new V3(0.8, 2.1, 1)).setPosition(0, -0.03 - i * (Lz / 13), 0), demir);
  zy.boru([0, -Lz + 0.02, 0], [0, -Lz - 0.03, 0], 0.022, [0.5, 0.5, 0.52], 8);
  for (let a = 0; a < 4; a++) { const c = Math.cos(a * 1.571 + 0.78), s = Math.sin(a * 1.571 + 0.78); zy.boru([0, -Lz - 0.02, 0], [c * 0.165, -TB.zincir - 0.015, s * 0.165], 0.009, [0.12, 0.11, 0.1], 5); }
  const zMalz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }); zMalz.name = 'boks_zincir'; const zincir = new THREE.Mesh(zy.bitir(), zMalz); zincir.name = 'boks_zincir'; kok.add(zincir);
  // torba: profil döndürülür (üst ağız, dikiş kuşakları, yuvarlak dip); köken: ağzın ortası
  const seg = 22, pr = [[0, 0.012], [0.12, 0.014], [0.168, 0.004], [0.178, -0.03]]; for (let i = 1; i < 20; i++) pr.push([0.18 + 0.004 * Math.sin(i * 1.9), -0.03 - (i * (TB.boy - 0.12)) / 20]); pr.push([0.178, -TB.boy + 0.09], [0.155, -TB.boy + 0.035], [0.1, -TB.boy + 0.008], [0, -TB.boy]);
  const g = new THREE.LatheGeometry(pr.map(([r, h]) => new THREE.Vector2(r, h)).reverse(), seg), P = g.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const h = -P.getY(i), k = h < 0.12 || (h > 0.44 && h < 0.47) || h > TB.boy - 0.1 ? [0.035, 0.03, 0.03] : h > 1.02 && h < 1.05 ? [0.035, 0.03, 0.03] : [0.36, 0.045, 0.035], e = 0.88 + 0.12 * Math.sin(P.getX(i) * 60 + h * 9); for (let j = 0; j < 3; j++) C[i * 3 + j] = k[j] * e; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
  const u = { uEzik: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uEzikYon: { value: [new V3(), new V3()] } }, malz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.02 }); malz.name = 'boks_torba';
  malz.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); // vurulan yer içeri çöker (iki iz), sonra yayla dolar
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uEzik[2]; uniform vec3 uEzikYon[2];')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfor (int i = 0; i < 2; i++) { vec3 ed = position - uEzik[i].xyz; objectNormal -= ed * (76.0 * uEzik[i].w * exp(-dot(ed, ed) * 38.0)); }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfor (int i = 0; i < 2; i++) { vec3 ed = position - uEzik[i].xyz; transformed += uEzikYon[i] * (uEzik[i].w * exp(-dot(ed, ed) * 38.0)); }'); };
  malz.customProgramCacheKey = () => 'boksTorba1';
  const govde = new THREE.Mesh(g, malz); govde.name = 'boks_torba'; kok.add(govde);
  const ez = [{ d: 0, v: 0 }, { d: 0, v: 0 }]; let sira = 0; const q0 = new THREE.Quaternion(), qi = new THREE.Quaternion(), a = new V3(), b = new V3(), asagi = new V3(0, -1, 0), yk = new V3(0, 1, 0);
  const t = { kok, F, zincir, govde, malz, u,
    // torbanın y yüksekliğindeki ekseni (salonun yerel ekseninde)
    eksen(y, h) { a.set(0, y - (TB.kanca + govde.position.y), 0); b.copy(asagi).applyQuaternion(govde.quaternion); const k = a.y / (b.y || -1); return h.set(T0.x + govde.position.x + b.x * k, y, T0.z + govde.position.z + b.z * k); },
    vur(x, y, z, nx, nz, guc, yanal) { // (x, y, z): temas yeri, n: itiş yönü
      F.vur(nx, nz, guc, y, yanal); const e = ez[sira], k = sira; sira = 1 - sira; qi.copy(govde.quaternion).invert();
      a.set(x - T0.x - govde.position.x, y - TB.kanca - govde.position.y, z - T0.z - govde.position.z).applyQuaternion(qi); b.set(nx, 0, nz).applyQuaternion(qi); u.uEzik.value[k].set(a.x, a.y, a.z, 0); u.uEzikYon.value[k].copy(b); e.d = 0.012; e.v = 0.55 + 0.13 * guc; },
    kare(dt) { F.adim(dt);
      a.set((F.x * TB.zincir) / F.L, 0, (F.z * TB.zincir) / F.L); a.y = -Math.sqrt(Math.max(0.1, TB.zincir ** 2 - a.x * a.x - a.z * a.z)); zincir.quaternion.setFromUnitVectors(asagi, b.copy(a).normalize());
      govde.position.copy(a); b.x += F.yx; b.z += F.yz; b.normalize(); govde.quaternion.setFromUnitVectors(asagi, b).multiply(q0.setFromAxisAngle(yk, F.don));
      for (let i = 0; i < 2; i++) { const e = ez[i], n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let j = 0; j < n; j++) { e.v += (-900 * e.d - 38 * e.v) * h; e.d += e.v * h; } u.uEzik.value[i].w = Math.max(-0.01, Math.min(0.075, e.d)); } } };
  t.kare(1 / 60); return t;
}

function yumusakDoku() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 2, 32, 32, 31); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.5, 'rgba(255,255,255,0.55)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export function salonKur({ mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'boks_salonu';
  const malz = new THREE.MeshBasicMaterial({ map: salonDokusu(mobil), vertexColors: true, fog: false }); malz.name = 'boks_salon';
  const salon = new THREE.Mesh(salonGeo(), malz); salon.name = 'boks_salon'; salon.matrixAutoUpdate = false; grup.add(salon);
  const torba = torbaKur(); grup.add(torba.kok);
  const yum = yumusakDoku();
  // gölge lekeleri: oyuncu, rakip, torba
  const gm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: yum, color: '#000000', transparent: true, opacity: 0.5, depthWrite: false, fog: false }), 3); gm.name = 'boks_golge'; gm.frustumCulled = false; gm.renderOrder = 1; grup.add(gm);
  const m4 = new THREE.Matrix4(); for (let i = 0; i < 3; i++) gm.setMatrixAt(i, m4.makeScale(0, 0, 0));
  const golge = (i, x, y, z, r) => { gm.setMatrixAt(i, m4.makeScale(r * 2, 1, r * 2).setPosition(x, y + 0.012, z)); gm.instanceMatrix.needsUpdate = true; };
  // toz: vuruşta kalkan ince bulut
  const N = 26, tp = new Float32Array(N * 3).fill(-50), th = new Float32Array(N * 3), to = new Float32Array(N), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); let tSira = 0, tCanli = 0;
  const tm = new THREE.PointsMaterial({ map: yum, color: '#e9dcc4', size: 0.09, transparent: true, opacity: 0.22, depthWrite: false, fog: false }), tozM = new THREE.Points(tg, tm); tozM.name = 'boks_toz'; tozM.frustumCulled = false; tozM.visible = false; grup.add(tozM);
  const toz = (x, y, z, nx, nz, g = 0.6) => { const n = Math.round(4 + 7 * g); for (let k = 0; k < n; k++) { const i = tSira; tSira = (tSira + 1) % N; tp[i * 3] = x; tp[i * 3 + 1] = y; tp[i * 3 + 2] = z; const a = Math.random() * 6.28, v = 0.25 + Math.random() * 0.55; th[i * 3] = Math.cos(a) * v * 0.6 - nx * 0.25; th[i * 3 + 1] = Math.sin(a) * v * 0.6 + 0.1; th[i * 3 + 2] = Math.cos(a + 1.3) * v * 0.6 - nz * 0.25; to[i] = 0.5 + Math.random() * 0.45; } tCanli = 1; tozM.visible = true; };
  const kare = (dt) => { torba.kare(dt); golge(2, T0.x + torba.F.x, 0.03, T0.z + torba.F.z, 0.34);
    if (tCanli > 0) { tCanli -= dt; const s = Math.exp(-3.2 * dt); for (let i = 0; i < N; i++) { if (to[i] <= 0) continue; to[i] -= dt; if (to[i] <= 0) { tp[i * 3 + 1] = -50; continue; } for (let j = 0; j < 3; j++) { tp[i * 3 + j] += th[i * 3 + j] * dt; th[i * 3 + j] *= s; } } tg.attributes.position.needsUpdate = true; tm.opacity = 0.24 * Math.max(0, Math.min(1, tCanli * 1.6)); if (tCanli <= 0) tozM.visible = false; } };
  // yürürken geçilmeyen yerler (yerel): duvar, ring, torba, bank, askı, basamak, tabureler
  const KUTU = [[5.6, 1.7, 0.5, 1.2], [5.85, -1.35, 0.3, 0.75], [1.75, -4.15, 0.75, 0.35], [5.5, 3.5, 0.5, 0.6], [R.x + R.yari + 0.25, R.z + R.yari + 0.15, 0.25, 0.25]];
  const engel = (x, z) => Math.abs(x) > SALON.en - 0.36 || Math.abs(z) > SALON.boy - 0.36 || (Math.abs(x - R.x) < R.yari + 0.3 && Math.abs(z - R.z) < R.yari + 0.3) || Math.hypot(x - T0.x, z - T0.z) < 0.46 || KUTU.some(([a, b, c, d]) => Math.abs(x - a) < c + 0.12 && Math.abs(z - b) < d + 0.12);
  const say = () => { let u = 0, c = 0; grup.traverse((o) => { if (o.isMesh || o.isPoints) { c++; if (o.isMesh) u += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.count ?? 1); } }); return { cizim: c, ucgen: Math.round(u) }; };
  return { grup, torba, golge, toz, kare, engel, say, ringde: (x, z) => Math.abs(x - R.x) < R.yari && Math.abs(z - R.z) < R.yari };
}

// ---------------------------------------------------------------- eldiven: iki el, tek çizim. Kemikler o anki duruşunda ölçülür (boksKur ile aynı el çerçevesi)
let eldivenM = null;
export function eldivenKur(kemik, renk = '#b3241c') {
  eldivenM ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.0 }), { name: 'boks_eldiven' });
  const y = new Yigin(false), RK = new THREE.Color(renk).toArray(), koyu = RK.map((v) => v * 0.55), ak = [0.82, 0.8, 0.74], kemikler = [], ters = [], idx = [], yer = (b) => new V3().setFromMatrixPosition(b.matrixWorld); let onceki = 0;
  ['l', 'r'].forEach((s, i) => {
    const el = kemik['hand_' + s], W = yer(el), z = yer(kemik['middle_01_' + s]).sub(W).normalize(), x = yer(kemik['index_01_' + s]).sub(yer(kemik['pinky_01_' + s])); x.addScaledVector(z, -x.dot(z)).normalize(); const Y = new V3().crossVectors(z, x);
    const C = new THREE.Matrix4().makeBasis(x, Y, z).setPosition(W), M = (px, py, pz, sx, sy, sz) => C.clone().multiply(new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(px, py, pz)); // x: başparmak yanı, z: parmak yönü
    y.geo(new THREE.SphereGeometry(1, 16, 12), M(-0.002, 0, 0.078, 0.066, 0.058, ELDIVEN_R + 0.004), RK); y.geo(new THREE.SphereGeometry(1, 12, 9), M(-0.004, 0, 0.032, 0.058, 0.052, 0.05), RK);
    y.geo(new THREE.SphereGeometry(1, 10, 8), M(0.058, 0, 0.066, 0.024, 0.027, 0.046), RK); y.geo(new THREE.SphereGeometry(1, 10, 8), M(0.03, 0, 0.1, 0.045, 0.05, 0.05), koyu);
    const boru = (z0, z1, r0, r1, k) => y.geo(new THREE.CylinderGeometry(r1, r0, z1 - z0, 14, 1, true), C.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, (z0 + z1) / 2)), k); boru(-0.05, 0.022, 0.056, 0.05, ak); boru(-0.036, -0.008, 0.0585, 0.056, RK);
    const n = y.p.length / 3; for (; onceki < n; onceki++) idx.push(i, 0, 0, 0); kemikler.push(el); ters.push(el.matrixWorld.clone().invert());
  });
  const g = y.bitir(), ag = []; for (let i = 0; i < idx.length / 4; i++) ag.push(1, 0, 0, 0); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(ag, 4)); g.deleteAttribute('uv');
  const m = new THREE.SkinnedMesh(g, eldivenM); m.name = 'boks_eldiven'; m.frustumCulled = false; m.bind(new THREE.Skeleton(kemikler, ters), new THREE.Matrix4()); m.birak = () => { m.removeFromParent(); g.dispose(); m.skeleton.dispose(); }; return m;
}

// ---------------------------------------------------------------- sokaktaki kapı: bina duvarına oturan küçük ön yüz (tek ağ, tek doku). Yerel +z sokağa bakar
export function cepheKur({ mobil = false } = {}) {
  const S = 512, c = document.createElement('canvas'), k = mobil ? 0.5 : 1; c.width = S * k; c.height = S * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const b = { beyaz: [488, 488, 20, 20], ad: [0, 0, 512, 96], kapi: [0, 100, 180, 260], cam: [184, 100, 240, 260], siva: [0, 364, 256, 146] };
  g.fillStyle = '#6f241d'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#e8c98a'; g.lineWidth = 5; g.strokeRect(6, 6, 500, 84); g.fillStyle = '#f8ebcb'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 66px ${YAZI}`; g.fillText('BOKS SALONU', 256, 51, 360); eldivenResmi(g, 46, 48, 52, '#e8c98a', '#6f241d'); eldivenResmi(g, 466, 48, 52, '#e8c98a', '#6f241d');
  { g.save(); g.translate(0, 100); g.fillStyle = '#2b2f33'; g.fillRect(0, 0, 180, 260); const a = g.createLinearGradient(0, 0, 0, 170); a.addColorStop(0, '#ffe2a8'); a.addColorStop(1, '#c98f4c'); for (const x of [10, 96]) { g.fillStyle = a; g.fillRect(x, 14, 74, 150); g.fillStyle = '#3a4046'; g.fillRect(x, 176, 74, 72); } g.fillStyle = '#d7b65c'; g.fillRect(82, 120, 5, 50); g.fillRect(93, 120, 5, 50); g.restore(); }
  { g.save(); g.translate(184, 100); g.beginPath(); g.rect(0, 0, 240, 260); g.clip(); const a = g.createLinearGradient(0, 0, 0, 260); a.addColorStop(0, '#ffe6b4'); a.addColorStop(1, '#b57a42'); g.fillStyle = a; g.fillRect(0, 0, 240, 260); g.fillStyle = 'rgba(60,24,14,0.55)'; g.fillRect(150, 0, 5, 60); g.beginPath(); g.ellipse(152, 128, 24, 70, 0, 0, 7); g.fill(); eldivenResmi(g, 74, 168, 74, 'rgba(120,30,22,0.75)', 'rgba(250,230,190,0.8)'); g.fillStyle = '#2b2f33'; g.fillRect(0, 0, 240, 8); g.fillRect(0, 252, 240, 8); g.fillRect(0, 0, 8, 260); g.fillRect(232, 0, 8, 260); g.restore(); }
  { let t = 5; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; }; g.save(); g.beginPath(); g.rect(0, 364, 256, 146); g.clip(); g.fillStyle = '#f3efe8'; g.fillRect(0, 364, 256, 146); for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,60,40,0.06)' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(r() * 256, 364 + r() * 146, 4 + r() * 14, 3 + r() * 9, r() * 3, 0, 7); g.fill(); } g.restore(); }
  const y = new Yigin(false); y.olcu = S; y.bolge = b;
  y.kutu(0, 1.4, 0.06, 3.42, 4.0, 0.16, '#8a3a2e', { on: 'siva', atla: 'at' });                                            // sıvalı ön (yere gömük başlar: eğimli kaldırım); iki balkonun arasına sığar (3,52 m)
  y.kutu(0, 2.99, 0.19, 3.34, 0.63, 0.12, '#4a1a14', { on: 'ad', onRenk: '#ffffff', atla: 'a' });                         // tabela
  y.kutu(-0.74, 1.2, 0.155, 1.6, 2.5, 0.05, '#23262a', { atla: 'at' }); y.duz([-1.46, 0.02, 0.185], [1.44, 0, 0], [0, 2.36, 0], 1, 1, '#ffffff', 'kapi'); // kapı
  y.kutu(0.9, 1.55, 0.155, 1.4, 1.62, 0.05, '#23262a', { atla: 'a' }); y.duz([0.27, 0.81, 0.185], [1.26, 0, 0], [0, 1.48, 0], 1, 1, '#ffffff', 'cam');      // buzlu pencere
  y.kutu(0.9, 0.71, 0.19, 1.52, 0.07, 0.14, '#b9ada0', { atla: 'a' }); y.kutu(-0.74, -0.06, 0.42, 1.7, 0.16, 0.56, '#9d968b', { atla: 'at' });               // denizlik, eşik taşı
  y.kutu(0, 3.36, 0.3, 0.9, 0.04, 0.34, '#2b2f33', { atla: 'a' });                                                                                             // lamba saçağı
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4;
  const malz = new THREE.MeshLambertMaterial({ map: d, vertexColors: true, emissive: '#ffffff', emissiveMap: d, emissiveIntensity: 0.05 }); malz.name = 'boks_cephe';
  const m = new THREE.Mesh(y.bitir(), malz); m.name = 'boks_kapisi'; m.receiveShadow = true;
  return { grup: m, gece(k) { malz.emissiveIntensity = 0.05 + 0.5 * k; } };
}
