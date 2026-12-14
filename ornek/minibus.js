// Köy minibüsü (kodla, marka ve logo yok): 15 kişilik, beyaz gövde ve yan şerit, sağda sürgülü kapı, geniş camlar,
// tavanda bagaj demiri ve yük (çuvallar, sandık, rulo halı), içeride koltuk sıraları ve oturan yolcular.
// Çizim: gövde + kapı (aynı malzeme), cam, lambalar, plakalar, tekerler (4 örnek), yolcu gövdesi ve başı (örnekli) = 8.
// Yerel eksenler: +z ileri, +x sol (sürücü tarafı), y yukarı; tekerlerin altı y = 0.
// Arayüz: minibusOlustur({ mobil }) → { grup, tekerler, onlar, koltuklar, kapi, kapiAc(t), tekerGuncelle(donus, dir),
//          yolcuAyarla(n), renkAyarla(css), plakaAyarla(yazi), kabinGoz(v), farlar(gece) }
import * as THREE from './lib/three.module.js';
import { eskit } from './eskitme.js';

const R = 0.36; // teker yarıçapı
export const MINIBUS_TEKER = [[0.9, 1.95], [-0.9, 1.95], [0.9, -1.45], [-0.9, -1.45]]; // [x, z]: SolÖn, SağÖn, SolArka, SağArka

// Köşe renkli, yüzü kendi köşelerini taşıyan (yassı gölgeli) geometri biriktirici
class Topla {
  constructor() { this.p = []; this.c = []; this.i = []; this.n = 0; }
  k(x, y, z, c) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); return this.n++; }
  u(a, b, c) { this.i.push(a, b, c); }
  dortgen(A, B, C, D, c) { const a = this.k(...A, c), b = this.k(...B, c), cc = this.k(...C, c), d = this.k(...D, c); this.u(a, b, cc); this.u(a, cc, d); }
  // eksen hizalı kutu (x0..x1, y0..y1, z0..z1), dışa bakan yüzler; alt yüz istenirse
  kutu(x0, x1, y0, y1, z0, z1, c, alt = false) {
    this.dortgen([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c); // ön (+z)
    this.dortgen([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c); // arka
    this.dortgen([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c); // sol (+x)
    this.dortgen([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c); // sağ (-x)
    this.dortgen([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c); // üst
    if (alt) this.dortgen([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c);
  }
  // x ekseni boyunca silindir (yatık): merkez (y, z), yarıçap, x0..x1
  silindirX(x0, x1, y, z, r, c, n = 10) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const P = (x, a) => [x, y + Math.cos(a) * r, z + Math.sin(a) * r];
      this.dortgen(P(x0, a0), P(x0, a1), P(x1, a1), P(x1, a0), c);
      const m0 = this.k(x1, y, z, c), q0 = this.k(...P(x1, a0), c), q1 = this.k(...P(x1, a1), c); this.u(m0, q0, q1);
      const m1 = this.k(x0, y, z, c), r0 = this.k(...P(x0, a0), c), r1 = this.k(...P(x0, a1), c); this.u(m1, r1, r0);
    }
  }
  // z ekseni boyunca silindir: merkez (x, y)
  silindirZ(z0, z1, x, y, r, c, n = 10) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const P = (z, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
      this.dortgen(P(z0, a0), P(z0, a1), P(z1, a1), P(z1, a0), c);
    }
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

const C = (h) => new THREE.Color(h);
function plakaDokusu(yazi) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 56);
  g.fillStyle = '#1d3f9a'; g.fillRect(0, 0, 30, 56);
  g.fillStyle = '#fff'; g.font = '700 15px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('TR', 15, 44);
  g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 53);
  g.fillStyle = '#151515'; g.font = '700 34px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi, 143, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function minibusOlustur({ mobil = false, renk = '#f1f0ea', serit = '#b8322a', plaka = '04 AM 412' } = {}) {
  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'minibus';

  // ---- gövde: yan profil (z, y) x boyunca kalınlaştırılır; teker kemerleri profilde oyuk ----
  const sekil = new THREE.Shape();
  sekil.moveTo(-2.95, 0.45); sekil.lineTo(-1.95, 0.45);
  sekil.absarc(-1.45, 0.40, 0.49, Math.PI, 0, true);
  sekil.lineTo(1.46, 0.45);
  sekil.absarc(1.95, 0.40, 0.49, Math.PI, 0, true);
  sekil.lineTo(2.95, 0.45); sekil.lineTo(2.99, 0.98); sekil.lineTo(2.8, 1.2); sekil.lineTo(2.42, 1.31);
  sekil.lineTo(1.9, 2.3); sekil.lineTo(1.7, 2.39); sekil.lineTo(-2.84, 2.39); sekil.lineTo(-2.96, 2.27); sekil.closePath();
  const B = 0.07;
  const ext = new THREE.ExtrudeGeometry(sekil, { depth: 2.0 - 2 * B, bevelEnabled: true, bevelThickness: B, bevelSize: B * 0.8, bevelSegments: mobil ? 1 : 2, curveSegments: mobil ? 6 : 10 });
  const ep = ext.attributes.position.array;
  for (let i = 0; i < ep.length; i += 3) { const sx = ep[i], sy = ep[i + 1], sz = ep[i + 2]; ep[i] = 1.0 - B - sz; ep[i + 1] = sy; ep[i + 2] = sx; } // (z, y, kalınlık) → (x, y, z)
  ext.deleteAttribute('uv'); ext.deleteAttribute('normal');
  const govdeRenk = C(renk), seritRenk = C(serit);
  { // köşe rengi: gövde beyaz, alt etek hafif gri, yan şerit
    const n = ext.attributes.position.count, cl = new Float32Array(n * 3), etek = C('#cfcfca');
    for (let i = 0; i < n; i++) { const y = ep[i * 3 + 1], c = y < 0.62 ? etek : govdeRenk; cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b; }
    ext.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  }
  ext.computeVertexNormals();

  const T = new Topla(), camT = new Topla(), lambaT = new Topla(), kapiT = new Topla();
  const KOYU = C('#2a2c30'), TAMPON = C('#3a3c40'), DEMIR = C('#4a4d52'), KOLTUK = C('#3b4254'), KOLTUK2 = C('#4a5268'), ZEMIN = C('#2e2f33'), TORPIDO = C('#26282c');
  const CAM = C('#1e2a33'), CAM_ON = C('#2a3640'), FAR = C('#fff4cf'), STOP = C('#d2241a'), SINYAL = C('#f0961e'), GERI = C('#f3f1e8');
  const X = 1.0 + 0.006; // yan yüzün hemen dışı

  // yan şerit (iki yanda): kalın şerit + ince çizgi
  for (const s of [1, -1]) {
    const x = s * X;
    const bant = (y0, y1, z0, z1, c) => s > 0 ? T.dortgen([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c) : T.dortgen([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c);
    bant(1.02, 1.14, -2.9, 2.62, seritRenk);
    bant(1.18, 1.21, -2.9, 2.5, seritRenk);
    // yan camlar: sürücü / ön yolcu camı, yolcu camları (dikmelerle ayrık), sürgülü kapı yanı boş
    const camB = (y0, y1, z0, z1, c = CAM) => s > 0 ? camT.dortgen([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c) : camT.dortgen([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c);
    camB(1.36, 2.08, 1.78, 2.28); // kabin camı (ön kapı)
    const pencereler = s > 0 ? [[0.9, 1.6], [-0.15, 0.82], [-1.2, -0.23], [-2.25, -1.28], [-2.8, -2.33]] : [[-0.15, 0.42], [-1.2, -0.23], [-2.25, -1.28], [-2.8, -2.33]];
    for (const [z0, z1] of pencereler) camB(1.36, 2.1, z0, z1);
    // kapı çizgileri (ön kapılar), yakıt kapağı (sol)
    const cizgi = (y0, y1, z0, z1) => bant(y0, y1, z0, z1, KOYU);
    cizgi(0.5, 2.14, 1.7, 1.725); cizgi(0.5, 0.52, 1.7, 2.42);
    if (s > 0) cizgi(0.95, 1.1, -2.2, -2.05);
    // kapı kolu
    cizgi(1.24, 1.29, 1.9, 2.06);
  }
  // ön cam (eğik): (z 2.42, y 1.33) → (1.92, 2.27), x ±0.9; arka cam
  { const o = 0.068, L = Math.hypot(0.52, 0.99), nz = 0.99 / L, ny = 0.52 / L; // ön camın dış normali (gövde eğimi + 1 cm dışarı)
    const P = (x, z, y) => [x, y + ny * o, z + nz * o];
    camT.dortgen(P(-0.9, 2.392, 1.36), P(0.9, 2.392, 1.36), P(0.86, 1.94, 2.22), P(-0.86, 1.94, 2.22), CAM_ON); }
  camT.dortgen([0.82, 1.36, -3.022], [-0.82, 1.36, -3.022], [-0.82, 2.12, -3.022], [0.82, 2.12, -3.022], CAM); // arka cam (arkaya bakar)

  // tamponlar, ızgara, plaka yuvaları, basamak, çamurluk tozlukları
  T.kutu(-1.02, 1.02, 0.36, 0.6, 2.92, 3.1, TAMPON);
  T.kutu(-1.02, 1.02, 0.36, 0.62, -3.08, -2.9, TAMPON);
  T.kutu(-0.62, 0.62, 0.66, 0.92, 3.03, 3.05, KOYU);
  for (let k = 0; k < 4; k++) T.kutu(-0.6, 0.6, 0.69 + k * 0.06, 0.71 + k * 0.06, 3.05, 3.06, C('#55585d'));
  T.kutu(-1.0, -0.55, 0.38, 0.46, 0.55, 1.75, KOYU); // sürgülü kapı basamağı (sağ)
  for (const [x, z] of MINIBUS_TEKER) { const s = Math.sign(x); T.kutu(s > 0 ? 0.72 : -0.98, s > 0 ? 0.98 : -0.72, 0.18, 0.5, z - 0.56, z - 0.53, C('#151515')); }
  // yan aynalar (kollu)
  for (const s of [1, -1]) { T.kutu(s > 0 ? 1.0 : -1.22, s > 0 ? 1.22 : -1.0, 1.62, 1.66, 2.3, 2.34, KOYU); T.kutu(s > 0 ? 1.18 : -1.3, s > 0 ? 1.3 : -1.18, 1.5, 1.82, 2.26, 2.36, KOYU); }
  // tavan bagaj demiri: iki ray, dikmeler, çapraz çubuklar; yük: çuvallar, sandık, rulo halı
  for (const s of [1, -1]) {
    T.kutu(s * 0.82 - 0.025, s * 0.82 + 0.025, 2.56, 2.61, -2.55, 1.45, DEMIR);
    for (const z of [-2.5, -1.5, -0.5, 0.5, 1.4]) T.kutu(s * 0.82 - 0.02, s * 0.82 + 0.02, 2.39, 2.58, z - 0.02, z + 0.02, DEMIR);
  }
  for (const z of [-2.2, -1.2, -0.2, 0.8]) T.kutu(-0.82, 0.82, 2.53, 2.56, z - 0.02, z + 0.02, DEMIR);
  const CUVAL = [C('#cdbb8e'), C('#c2b080'), C('#d8cfb4')];
  for (const [x, z, i] of [[0.42, -1.9, 0], [-0.38, -1.75, 1], [0.35, -1.25, 2], [-0.4, -1.05, 0]]) { T.kutu(x - 0.3, x + 0.3, 2.57, 2.83, z - 0.24, z + 0.24, CUVAL[i]); T.kutu(x - 0.26, x + 0.26, 2.83, 2.88, z - 0.2, z + 0.2, CUVAL[i]); }
  T.kutu(-0.5, 0.2, 2.57, 2.95, -0.45, 0.12, C('#8a6a45')); // ahşap sandık
  T.kutu(-0.52, 0.22, 2.7, 2.72, -0.47, 0.14, C('#6e5233'));
  T.silindirX(-0.75, 0.75, 2.68, 0.75, 0.12, C('#8c2f2a'), mobil ? 6 : 8); // rulo halı
  for (const z of [-1.5, 0.75]) T.kutu(-0.84, 0.84, 2.6, 2.62, z - 0.03, z + 0.03, C('#c49a28')); // sarı sapan kayışları (üstten)
  // iç: zemin, torpido, direksiyon, sürücü koltuğu, yolcu koltukları (sırt + oturak)
  T.kutu(-0.95, 0.95, 0.6, 0.64, -2.85, 2.35, ZEMIN);
  T.kutu(-0.95, 0.95, 1.05, 1.32, 2.25, 2.4, TORPIDO);
  T.silindirZ(2.08, 2.12, 0.5, 1.42, 0.2, C('#1a1a1a'), mobil ? 8 : 12);
  const KOLTUK_YER = [];
  const koltuk = (x, z, c) => { T.kutu(x - 0.2, x + 0.2, 0.95, 1.05, z - 0.2, z + 0.22, c); T.kutu(x - 0.2, x + 0.2, 1.05, 1.62, z - 0.26, z - 0.18, c); };
  koltuk(0.5, 1.75, KOLTUK); koltuk(-0.48, 1.75, KOLTUK);
  for (const [z, xs] of [[1.15, [0.62, 0.2]], [0.35, [0.62, 0.2, -0.62]], [-0.45, [0.62, 0.2, -0.62]], [-1.25, [0.62, 0.2, -0.62]], [-2.05, [0.63, 0.21, -0.21, -0.63]]]) {
    for (const x of xs) { koltuk(x, z, (KOLTUK_YER.length & 1) ? KOLTUK2 : KOLTUK); KOLTUK_YER.push({ x, y: 1.05, z }); }
  }
  // lambalar: farlar, sinyaller, stoplar, geri vites; tepe lambaları
  for (const s of [1, -1]) {
    lambaT.kutu(s > 0 ? 0.58 : -0.92, s > 0 ? 0.92 : -0.58, 0.86, 1.0, 3.035, 3.06, FAR);
    lambaT.kutu(s > 0 ? 0.92 : -1.0, s > 0 ? 1.0 : -0.92, 0.86, 1.0, 3.0, 3.055, SINYAL);
    lambaT.kutu(s > 0 ? 0.76 : -0.96, s > 0 ? 0.96 : -0.76, 0.72, 1.3, -3.04, -3.0, STOP);
    lambaT.kutu(s > 0 ? 0.76 : -0.96, s > 0 ? 0.96 : -0.76, 0.63, 0.72, -3.04, -3.0, GERI);
  }

  // sürgülü kapı (sağ, -x): ayrı ağ; kapiAc ile geriye kayar
  { const x = -1.0 - 0.012, z0 = 0.52, z1 = 1.74, y0 = 0.5, y1 = 2.12;
    kapiT.dortgen([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], govdeRenk);
    kapiT.dortgen([x - 0.004, 1.02, z0], [x - 0.004, 1.02, z1], [x - 0.004, 1.14, z1], [x - 0.004, 1.14, z0], seritRenk);
    kapiT.dortgen([x - 0.004, 1.36, z0 + 0.1], [x - 0.004, 1.36, z1 - 0.1], [x - 0.004, 2.06, z1 - 0.1], [x - 0.004, 2.06, z0 + 0.1], CAM);
    kapiT.dortgen([x - 0.006, 1.22, z1 - 0.22], [x - 0.006, 1.22, z1 - 0.06], [x - 0.006, 1.27, z1 - 0.06], [x - 0.006, 1.27, z1 - 0.22], KOYU);
    for (const zz of [z0, z1 - 0.025]) kapiT.dortgen([x - 0.004, y0, zz], [x - 0.004, y0, zz + 0.025], [x - 0.004, y1, zz + 0.025], [x - 0.004, y1, zz], KOYU);
  }

  const govdeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08 });
  eskit(govdeM, { kir: 0.32 }); // köy yolu tozu: alttan yukarı kir
  const camM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.35 });
  const lambaM = new THREE.MeshBasicMaterial({ vertexColors: true });
  const govde = new THREE.Mesh(ext, govdeM); govde.castShadow = true; govde.receiveShadow = true;
  const ayrinti = new THREE.Mesh(T.geometri(), govdeM); ayrinti.castShadow = true; ayrinti.receiveShadow = true;
  // gövde ve ayrıntı tek geometri (aynı malzeme): bir çizim
  const birlesik = birlestir([govde, ayrinti], govdeM); birlesik.castShadow = true; birlesik.receiveShadow = true;
  const cam = new THREE.Mesh(camT.geometri(), camM);
  const lamba = new THREE.Mesh(lambaT.geometri(), lambaM);
  const kapi = new THREE.Mesh(kapiT.geometri(), govdeM); kapi.castShadow = true;
  grup.add(birlesik, cam, lamba, kapi);

  // plakalar (ön + arka tek ağ)
  let plakaM = new THREE.MeshBasicMaterial({ map: plakaDokusu(plaka) });
  const pg = new THREE.BufferGeometry();
  { const P = [], U = [];
    const q = (a, b, c, d) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
    q([-0.26, 0.43, 3.105], [0.26, 0.43, 3.105], [0.26, 0.54, 3.105], [-0.26, 0.54, 3.105]);
    q([0.26, 0.66, -3.03], [-0.26, 0.66, -3.03], [-0.26, 0.77, -3.03], [0.26, 0.77, -3.03]);
    pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); pg.computeVertexNormals(); }
  const plakalar = new THREE.Mesh(pg, plakaM); grup.add(plakalar);

  // tekerler: dişli lastik + jant + göbek tek geometride, dört örnek (döner ve ön ikisi direksiyonla)
  const tk = new Topla(), LASTIK = C('#1b1b1c'), JANT = C('#b9bcbf'), GOBEK = C('#55585c'), n = mobil ? 12 : 18;
  for (let i = 0; i < n; i++) { // lastik yanakları + diş sırtı (diş blokları için çevre hafif dalgalı)
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, r0 = R * (i & 1 ? 0.985 : 1), r1 = R * ((i + 1) & 1 ? 0.985 : 1);
    const P = (x, a, r) => [x, Math.cos(a) * r, Math.sin(a) * r];
    tk.dortgen(P(-0.12, a0, r0), P(-0.12, a1, r1), P(0.12, a1, r1), P(0.12, a0, r0), LASTIK);
    for (const [x, s] of [[0.12, 1], [-0.12, -1]]) { const a = tk.k(...P(x, a0, r0), LASTIK), b = tk.k(...P(x, a1, r1), LASTIK), c = tk.k(...P(x, a0, 0.23), LASTIK), d = tk.k(...P(x, a1, 0.23), LASTIK); if (s > 0) { tk.u(a, b, c); tk.u(b, d, c); } else { tk.u(a, c, b); tk.u(b, c, d); } }
  }
  tk.silindirX(-0.11, 0.125, 0, 0, 0.23, JANT, n);
  tk.silindirX(-0.1, 0.135, 0, 0, 0.08, GOBEK, 8);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, y = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15; tk.kutu(0.125, 0.14, y - 0.022, y + 0.022, z - 0.022, z + 0.022, GOBEK); } // bijonlar
  const tekerM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });
  const tekerIM = new THREE.InstancedMesh(tk.geometri(), tekerM, 4); tekerIM.castShadow = true; tekerIM.frustumCulled = false;
  grup.add(tekerIM);
  const _o = new THREE.Object3D(), donus = [0, 0, 0, 0];
  function tekerGuncelle(d = 0, dir = 0) {
    for (let i = 0; i < 4; i++) {
      donus[i] += d;
      const [x, z] = MINIBUS_TEKER[i];
      _o.position.set(x + (x > 0 ? -0.02 : 0.02), R, z);
      _o.rotation.set(0, (i < 2 ? dir : 0) + (x < 0 ? Math.PI : 0), 0, 'YXZ'); // sağ tekerin jantı dışa baksın
      _o.rotateX(x < 0 ? -donus[i] : donus[i]);
      _o.updateMatrix(); tekerIM.setMatrixAt(i, _o.matrix);
    }
    tekerIM.instanceMatrix.needsUpdate = true;
  }
  tekerGuncelle(0, 0);

  // oturan yolcular: gövde (giysi rengi) ve baş (ten rengi), koltuk yerlerinde
  const gG = new THREE.BoxGeometry(0.4, 0.56, 0.24).translate(0, 0.3, -0.06), bG = new THREE.IcosahedronGeometry(0.11, 1).translate(0, 0.76, -0.04);
  const yolcuGovde = new THREE.InstancedMesh(gG, new THREE.MeshStandardMaterial({ roughness: 0.9 }), KOLTUK_YER.length);
  const yolcuBas = new THREE.InstancedMesh(bG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), KOLTUK_YER.length);
  const GIYSI = ['#3c4a5e', '#5a4636', '#2f3a2e', '#6a6560', '#7a2f2a', '#2b2e36', '#4e5a6e', '#8a7a62'], TEN = ['#c99a7a', '#b8866a', '#d2a888', '#a8775a'];
  KOLTUK_YER.forEach((k, i) => {
    _o.position.set(k.x, k.y, k.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix();
    yolcuGovde.setMatrixAt(i, _o.matrix); yolcuBas.setMatrixAt(i, _o.matrix);
    yolcuGovde.setColorAt(i, C(GIYSI[(i * 5) % GIYSI.length])); yolcuBas.setColorAt(i, C(TEN[(i * 3) % TEN.length]));
  });
  yolcuGovde.count = 0; yolcuBas.count = 0; yolcuGovde.frustumCulled = yolcuBas.frustumCulled = false;
  grup.add(yolcuGovde, yolcuBas);

  // kabin görünümü: dışarıdan çizilen gövde içeriden görünmez; içerideyken gövde gizlenir, yerine iç çerçeve
  // (torpido, direksiyon, ön ve yan dikmeler, tavan döşemesi, iç ayna, yan iç paneller) çizilir
  let ic = null;
  function icKur() {
    const t = new Topla(), IC = C('#5d6066'), TAVAN = C('#a9a8a2'), TORP = C('#232427'), DIK = C('#3a3c40');
    t.kutu(-0.97, 0.97, 0.98, 1.5, 2.15, 2.44, TORP); t.kutu(-0.97, 0.97, 1.36, 1.5, 2.44, 2.62, TORP); // torpido (ön cama uzanır)
    t.kutu(0.3, 0.7, 1.5, 1.57, 2.17, 2.3, C('#2c2d30')); // gösterge
    t.silindirZ(1.98, 2.03, 0.5, 1.56, 0.21, C('#141414'), 14); t.kutu(0.47, 0.53, 1.38, 1.56, 2.03, 2.16, C('#141414')); // direksiyon + kolon
    const kiris = (ax, ay, az, bx, by, bz, w, c) => { // iki nokta arası kare kesitli dikme
      const k = [[-w, -w], [w, -w], [w, w], [-w, w]];
      for (let i = 0; i < 4; i++) { const [u0, v0] = k[i], [u1, v1] = k[(i + 1) % 4]; t.dortgen([ax + u0, ay, az + v0], [ax + u1, ay, az + v1], [bx + u1, by, bz + v1], [bx + u0, by, bz + v0], c); t.dortgen([bx + u0, by, bz + v0], [bx + u1, by, bz + v1], [ax + u1, ay, az + v1], [ax + u0, ay, az + v0], c); }
    };
    for (const s of [1, -1]) {
      kiris(s * 0.93, 1.36, 2.36, s * 0.88, 2.26, 1.92, 0.06, DIK); // ön (A) dikme
      for (const z of s > 0 ? [1.69, 0.86, -0.19, -1.24, -2.29] : [1.69, 0.47, -0.19, -1.24, -2.29]) kiris(s * 0.96, 1.34, z, s * 0.96, 2.3, z, 0.05, IC);
      t.dortgen([s * 0.965, 0.64, -2.9], [s * 0.965, 0.64, 2.3], [s * 0.965, 1.34, 2.3], [s * 0.965, 1.34, -2.9], IC); t.dortgen([s * 0.965, 1.34, -2.9], [s * 0.965, 1.34, 2.3], [s * 0.965, 0.64, 2.3], [s * 0.965, 0.64, -2.9], IC); // iç yan panel (iki yüz)
    }
    t.dortgen([-0.98, 2.3, -2.95], [0.98, 2.3, -2.95], [0.98, 2.3, 1.95], [-0.98, 2.3, 1.95], TAVAN); t.dortgen([-0.98, 2.3, 1.95], [0.98, 2.3, 1.95], [0.98, 2.3, -2.95], [-0.98, 2.3, -2.95], TAVAN);
    t.kutu(-0.98, 0.98, 2.22, 2.3, 1.85, 1.97, DIK); // ön cam üst çıtası
    t.kutu(-0.12, 0.12, 2.06, 2.16, 1.86, 1.9, C('#1d1e20')); // iç ayna
    t.kutu(-0.97, 0.97, 0.6, 0.64, -2.9, 2.4, C('#2e2f33')); // taban
    t.kutu(-0.97, 0.97, 0.64, 2.3, -2.96, -2.92, IC); // arka iç duvar (camın altı ve üstü aynı panel: arka camdan bakılmaz)
    const m = new THREE.Mesh(t.geometri(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
    m.visible = false; grup.add(m); return m;
  }

  // sürgülü kapının dış noktası (yolcular buraya yürür) ve sürücü gözü
  const kapiYer = { x: -1.55, z: 1.15 };
  return {
    grup,
    tekerler: [], onlar: [], // (Gemini'nin modeli bu dizilerle gelirse kip onları döndürür; bu model tekerGuncelle kullanır)
    koltuklar: KOLTUK_YER.map((k) => ({ ...k })),
    kapi: kapiYer,
    R,
    tekerGuncelle,
    kapiAc(t) { const u = Math.max(0, Math.min(1, t)); kapi.position.set(-0.07 * Math.min(1, u * 4), 0, -1.22 * u); },
    yolcuAyarla(n2) { yolcuGovde.count = yolcuBas.count = Math.max(0, Math.min(KOLTUK_YER.length, n2)); },
    renkAyarla(css) { // gövde ve kapıdaki gövde rengindeki köşeler yeni renge
      if (!css) return; const yeni = C(css);
      for (const m of [birlesik, kapi]) { const a = m.geometry.attributes.color.array; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - govdeRenk.r) + Math.abs(a[i + 1] - govdeRenk.g) + Math.abs(a[i + 2] - govdeRenk.b) < 0.01) { a[i] = yeni.r; a[i + 1] = yeni.g; a[i + 2] = yeni.b; } m.geometry.attributes.color.needsUpdate = true; }
      govdeRenk.copy(yeni);
    },
    plakaAyarla(yazi) { plakaM.map?.dispose(); plakaM.map = plakaDokusu(String(yazi ?? plaka).toUpperCase().slice(0, 12)); plakaM.needsUpdate = true; },
    kabinGoz(v) { return v.set(0.5, 1.84, 1.62).applyMatrix4(grup.matrixWorld); },
    farlar(gece) { lambaM.color.setScalar(gece ? 1.25 : 1); },
    icGorunum(acik) { if (acik && !ic) ic = icKur(); if (ic) ic.visible = acik; birlesik.visible = kapi.visible = cam.visible = plakalar.visible = lamba.visible = !acik; },
  };
}

// aynı malzemeli iki ağı tek geometride birleştir (konum, normal, renk)
function birlestir(liste, mat) {
  const P = [], N = [], Cc = [];
  for (const m of liste) {
    m.updateMatrix();
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); Cc.push(...g.attributes.color.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  g.computeBoundingSphere();
  return new THREE.Mesh(g, mat);
}
