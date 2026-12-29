// Büyük lüks arazi aracının ön ve arka yüzü: farlar (L biçimli gündüz ışığı, üç mercek), zincir desenli ızgara, petekli hava girişleri,
// çift katlı ön dudak; arkada boydan boya siyah bant içinde ince stoplar, plaka yuvası, difüzör ve dört egzoz ucu.
// Ölçüler fotoğraftan yüzeye çevrildi (arka yüz tahmin). Ön/arka yüz bölgeleri: (|x|, y); far: (z − x, y); stop: (−z − x, y).
import * as THREE from './lib/three.module.js';
import { M, K, egri, yumusak } from './arac-ortak.js';
import { bolge, yaz, camYaz, YUZ } from './arac-yuzey.js';
import { normal, kabukX, kabukZ, yK } from './arac-buyuksuv-yuzey.js';
import { birim, capraz, fark, kay, dogru, yumusakHat, camHat, seritUc, derz, pahli, orgu, cubuk, petek, zincir, yonMat, kutulu, GOLGE, AGIZ } from './arac-buyuksuv-parca.js';

const SIYAH = '#060607';
const YN = (z, y) => [kabukX(z, y), y, z], ONZ = (x, y) => [x, y, kabukZ(true, x, y)], ARZ = (x, y) => [x, y, kabukZ(false, x, y)];
const ONK = (p) => [p[2] - p[0], p[1]], ARK = (p) => [-p[2] - p[0], p[1]];
// Kaputun ön kenarındaki aralık: yanda ince, farın ve ızgaranın üstünde kalın
const arT = (z) => yumusak(1.74, 2.02, z), araF = kutulu((p) => { if (p[2] < 1.70) return 1; const t = arT(p[2]); return Math.abs(p[1] - yK(p[2]) - 0.0040 * t) - (0.0022 + 0.0036 * t); }, [-9, 9, 0.98, 1.07, 1.70, 9]);
const altta = kutulu((p) => p[2] > 1.60 && p[1] < yK(p[2]) + 0.002, [-9, 9, -9, 1.06, 1.60, 9]), onMu = kutulu((p) => p[2] > 1.60, [-9, 9, -9, 9, 1.60, 9]), arkaMu = kutulu((p) => p[2] < -1.5, [-9, 9, -9, 9, -9, -1.5]);
// Yüzün (x, y) noktası, d kadar dışarıda; eksi x aynalanır
const yer = (on) => (x, y, d = 0) => { const a = Math.abs(x), p = [a, y, kabukZ(on, a, y)], n = normal(p, 0), q = kay(p, n, d); if (x < 0) { q[0] = -q[0]; n[0] = -n[0]; } return { p: q, n }; };
const onY = yer(true), arY = yer(false);

const B = {
  far: () => bolge([[0.850, 1.0210, 0.004], [0.978, 0.9995, 1], [1.046, 0.9600, 1], [1.112, 0.9360, 1], [1.200, 0.9260, 1], [1.397, 0.9145], [1.634, 0.8975], [1.760, 0.8915], [1.7925, 0.8945, 0.005], [1.752, 0.9360, 0.008], [1.712, 0.9470, 0.008], [1.630, 1.0140], [1.600, 1.0600], [0.850, 1.0600]], ONK, { kosul: (p) => altta(p) && p[0] > 0.3, kutu: [0.3, 9, 0.88, 1.06, 1.60, 9] }),
  led: () => bolge([[0.8820, 1.0280], [0.8765, 1.0120, 1], [0.8670, 0.9680, 0.05], [0.8520, 0.9480, 0.05], [0.8330, 0.9390, 0.05], [0.7650, 0.9310, 1], [0.7070, 0.9262], [0.7160, 0.9456], [0.7990, 0.9556, 0.05], [0.8180, 0.9605, 0.04], [0.8290, 0.9690, 0.04], [0.8460, 1.0280]], YUZ, { kosul: altta }),
  sinyal: () => bolge([[0.7125, 0.9452], [0.6590, 0.9410], [0.6440, 0.9180], [0.6440, 0.9180], [0.7035, 0.9258]], YUZ, { kosul: altta }),
  kutu: () => bolge([[0.6550, 0.9405, 0.003], [0.4975, 0.9325, 0.003], [0.4860, 0.9020, 0.003], [0.6340, 0.9120, 0.003]], YUZ, { kosul: altta }),
  kutuIc: () => bolge([[0.6190, 0.9280, 0.002], [0.5280, 0.9235, 0.002], [0.5230, 0.9140, 0.002], [0.6090, 0.9185, 0.002]], YUZ, { kosul: altta }),
  cerceve: () => bolge([[-0.4, 1.06], [0, 1.06], [0.62, 1.06], [0.555, 0.970], [0.531, 0.935], [0.497, 0.889, 1], [0.475, 0.8495, 0.020], [0.440, 0.8390, 1], [0.396, 0.8365, 1], [0, 0.8325], [-0.4, 0.8325]], YUZ, { kosul: altta }),
  izgara: () => bolge([[-0.4, 1.06], [0, 1.06], [0.4845, 1.06], [0.4715, 0.997], [0.4445, 0.8675, 0.022], [0.407, 0.8605, 1], [0, 0.857], [-0.4, 0.857]], YUZ, { kosul: altta }),
  ustGiris: () => bolge([[-0.4, 0.7085], [0, 0.7085], [0.455, 0.7115, 0.024], [0.509, 0.684, 0.014], [0.491, 0.637, 0.020], [0.452, 0.5935, 0.024], [0, 0.5885], [-0.4, 0.5885]], YUZ, { kosul: onMu }),
  yanGiris: () => bolge([[0.872, 0.680, 0.030], [0.857, 0.704, 0.020], [0.803, 0.7155, 0.040], [0.672, 0.7055, 0.040], [0.624, 0.671, 0.030], [0.617, 0.609, 1], [0.623, 0.566, 1], [0.686, 0.421, 0.05], [0.692, 0.384, 0.020], [0.615, 0.326, 0.005], [0.745, 0.343, 1], [0.817, 0.380, 0.060], [0.861, 0.424, 0.060], [0.877, 0.522, 1]], YUZ, { kosul: onMu }),
  yanPetek: () => bolge([[0.817, 0.680, 0.025], [0.800, 0.7015, 0.020], [0.678, 0.698, 0.035], [0.633, 0.658, 0.030], [0.629, 0.590, 1], [0.702, 0.404, 0.030], [0.722, 0.3785, 0.020], [0.777, 0.379, 0.030], [0.807, 0.412, 0.040], [0.821, 0.571, 1]], YUZ, { kosul: onMu }),
  altGiris: () => bolge([[-0.4, 0.489], [0, 0.489], [0.425, 0.489, 0.030], [0.492, 0.4815, 0.030], [0.535, 0.459, 0.030], [0.600, 0.376, 1], [0.648, 0.312, 0.010], [0.450, 0.3015], [0, 0.3015], [-0.4, 0.3015]], YUZ, { kosul: onMu }),
  altPetek: () => bolge([[-0.4, 0.4795], [0, 0.4795], [0.430, 0.476, 0.010], [0.424, 0.454, 0.010], [0.449, 0.335, 0.010], [0.444, 0.312], [0, 0.312], [-0.4, 0.312]], YUZ, { kosul: onMu }),
  bant: () => { const F = bolge([[0.705, 1.170], [0.735, 1.1330, 0.010], [0.800, 1.1060, 0.012], [0.930, 1.0960, 0.040], [1.100, 1.0640, 0.080], [1.300, 1.0400, 1], [1.600, 1.0340], [3.2, 1.0340], [3.2, 1.170]], ARK, { kosul: arkaMu, kutu: [-9, 9, 1.03, 1.17, -9, -1.5] }); return kutulu((p) => Math.max(F(p), p[1] - yK(p[2]) + 0.0015), F.kutu); }, // üst kenar omuz çizgisi (koşulla kesilince tırtıklı oluyordu)
  stop: () => bolge([[0.812, 1.1300, 0.003], [0.872, 1.1140, 0.006], [1.010, 1.1060, 0.040], [1.170, 1.0760, 0.060], [1.320, 1.0520, 0.050], [1.790, 1.0480, 0.004], [1.790, 1.0610, 0.004], [1.390, 1.0650, 0.030], [1.270, 1.0880, 0.030], [1.235, 1.1290, 0.004]], ARK, { kosul: arkaMu }),
  yuva: () => bolge([[-0.4, 0.880], [0, 0.880], [0.300, 0.880, 0.016], [0.322, 0.722, 0.020], [0, 0.722], [-0.4, 0.722]], YUZ, { kosul: arkaMu }),
  altSiyah: () => bolge([[-0.4, 0.545], [0, 0.545], [0.430, 0.545, 0.05], [0.560, 0.470, 0.06], [0.760, 0.455, 1], [0.990, 0.470], [0.990, 0.200], [-0.4, 0.200]], YUZ, { kosul: arkaMu }),
  difuzor: () => bolge([[-0.4, 0.488], [0, 0.488], [0.390, 0.488, 0.020], [0.452, 0.318, 0.020], [0, 0.318], [-0.4, 0.318]], YUZ, { kosul: arkaMu }),
  egzoz: () => bolge([[0.492, 0.442, 0.030], [0.752, 0.450, 0.034], [0.764, 0.340, 0.034], [0.498, 0.326, 0.030]], YUZ, { kosul: arkaMu }),
  reflektor: () => bolge([[0.792, 0.690, 0.006], [0.818, 0.688, 0.006], [0.838, 0.552, 0.006], [0.812, 0.552, 0.006]], YUZ, { kosul: arkaMu }),
};

// Çift doruk işareti (oyunun uydurma amblemi): büyük ve küçük doruk, altlarından geçen yol. w: yarı en
export function isaret(y, mat, w, kal) {
  const doruk = new THREE.Shape([[-1, -0.50], [-0.38, 0.60], [0.0, -0.02], [0.30, 0.34], [1, -0.50], [0.66, -0.50], [0.29, -0.04], [0.03, -0.36], [-0.38, 0.16], [-0.70, -0.50]].map(([a, b]) => new THREE.Vector2(a * w, b * w)));
  y.geo(new THREE.ExtrudeGeometry(doruk, { depth: kal, bevelEnabled: false }), mat);
  const yol = new THREE.Shape([[-0.46, -0.50], [-0.30, -0.50], [0.02, -0.52], [0.36, -0.50], [0.46, -0.50], [0.02, -0.62]].map(([a, b]) => new THREE.Vector2(a * w, b * w)));
  y.geo(new THREE.ExtrudeGeometry(yol, { depth: kal, bevelEnabled: false }), mat.clone());
}

// İki kapalı bölge arasında huni: dış kenar yüzeyde, iç kenar der kadar içeride; m: ortadan bakılan nokta
function huni(S, I, m, der, L) {
  const A = new Set(), n = [16, 30, 110][L]; for (let i = 0; i < n; i++) A.add(-Math.PI + (i + 0.5) / n * Math.PI * 2); if (L) for (const F of [S, I]) for (const [x, y] of F.cizgi) A.add(Math.atan2(y - m[1], x - m[0]));
  const D = [...A].sort((a, b) => a - b).filter((a, i, t) => !i || a - t[i - 1] > 1e-4), yari = (F, a, pay) => { let lo = 0, hi = 0.6; for (let k = 0; k < 22; k++) { const r = (lo + hi) / 2; if (F.uv(m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r) < pay) lo = r; else hi = r; } return (lo + hi) / 2; };
  const T = L === 2 ? [[0, 0], [0.06, 0.10], [0.30, 0.34], [0.62, 0.66], [0.90, 0.95], [1, 1.12]] : [[0, 0], [1, 1]], R = D.map((a) => [yari(S, a, 0.0004), yari(I, a, 0)]);
  return orgu(D.length + 1, T.length, (i, j) => { const k = i % D.length, r = R[k][0] + (R[k][1] - R[k][0]) * T[j][0]; return onY(m[0] + Math.cos(D[k]) * r, m[1] + Math.sin(D[k]) * r, -der * T[j][1]).p; }, { bak: [0.35, 0, 1] });
}
const kapaliHat = (F, on, L, adim = 0.02) => { const P = F.cizgi ?? F, h = camHat([...P, P[0]], on ? ONZ : ARZ, 0, L, adim); h.P.pop(); h.N.pop(); return h; };

// ---------------------------------------------------------------------------------------------
export function onYuzKur({ g, boya, ayr, cam, L, az, ince, sade, mobil, RENKLI, KARA, farNoktalari }) {
  const Z1 = [0, 0, 1], petekVar = L === 2 || (mobil && !sade), pq = az ? { en: 0.086, boy: 0.041, w: 0.004, on: 0.0024 } : { en: 0.0565, boy: 0.0275, w: 0.0030, on: 0.0011 };
  // ---- kaputun ön kenarı: koyu aralık, kıvrık sac
  if (L > 0) {
    const a = g.kes(araF, az ? 0.02 : 0.009); ayr.ayar('#030304', M.SIYAH); yaz(ayr, az ? a : a.kaydir(-0.016)); if (!az) yaz(ayr, a.duvar(0, -0.016));
    const nh = az ? 18 : 60; { const hat = (k, zSon = 1.76) => { const P = [], N = []; for (let i = 0; i <= nh; i++) { const x = 0.90 * i / nh; let y = 1.01, z = 2.2; for (let j = 0; j < 10; j++) { z = kabukZ(true, x, y); const t = arT(z); y = yK(z) + 0.0040 * t + k * (0.0022 + 0.0036 * t); } if (z < zSon) break; P.push([x, y, z]); N.push(normal([x, y, z], 0)); } return { P, N }; };
      if (az) yaz(ayr, seritUc(hat(0), -0.018, 0.018, -0.006)); // hafif sürümde kesimlerin birleştiği yerden arka görünmesin
      else { RENKLI(); yaz(boya, seritUc(hat(1), 0, 0.0022, 0.0007, -0.9)); yaz(boya, seritUc(hat(1), 0, -0.0022, 0.0007, 0.9)); const c = hat(-1, 1.70); ayr.ayar('#08090b', AGIZ); yaz(ayr, orgu(c.P.length, 4, (i, j) => kay(c.P[i], c.N[i], [-0.0012, -0.012, -0.034, -0.066][j]), { bak: [0, -1, 0] })); } } // aralığın altı: farın ve ızgaranın tavanı (alçaktan bakınca kabin görünmesin)
  }
  // ---- farlar
  {
    const f = B.far(), far = g.kes(f, ince), ds = az ? 0 : 0.030;
    const govde = far.kes((p) => f(p) + 0.0035, ince); ayr.ayar('#030304', M.SIYAH); yaz(ayr, far, { ofset: az ? 0 : -0.002 }); // gövdeyle far arası koyu aralık
    // hafif sürüm: kesmeden, bölgenin kenar çizgisinden az üçgenle; farın üst kenarında biter
    const yama = (P, delik, renk, m, k, k2 = k) => {
      const V = [P, ...delik].map((c) => c.map(([x, y]) => new THREE.Vector2(x, y))), H = V.flat(), uc = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).flatMap((t) => { const q = t.map((i) => { const { x, y } = H[i]; return onY(x, Math.min(y, yK(kabukZ(true, x, y)) - 0.003), 0.006); }); return dogru(q.map((a) => a.p), q.map((a) => a.n)); });
      for (const yan of k === k2 ? [0] : [1, -1]) { ayr.ayar(renk, m, yan < 0 ? k2 : k); yaz(ayr, uc, { yan }); }
    };
    const parca = (F, dis, ic, renk, m, k, k2 = K.YOK) => { // ışık kılavuzu: yüzeye yakın kalın saydam çubuk
      const p = govde.kes(F, 0.0055, { delme: true });
      const s = k2 === K.YOK ? [0] : [1, -1]; for (const yan of s) { ayr.ayar(renk, m, yan < 0 ? k2 : k); yaz(ayr, p.kaydir(-dis), { yan }); ayr.ayar(renk, m, yan < 0 ? k2 : k); yaz(ayr, p.duvar(-dis, -ic, { disa: true }), { yan }); } return p;
    };
    ayr.ayar('#0c0d0f', [0.22, 0.25]); yaz(ayr, govde.kaydir(-ds)); ayr.ayar('#131518', [0.25, 0.35]); if (!az) yaz(ayr, govde.duvar(-0.002, -ds));
    if (az) { yama(B.led().cizgi, [], '#f4f8ff', M.LED, K.GUNDUZ); yama(B.sinyal().cizgi, [], '#d8b48c', M.LED, K.SOL, K.SAG); yama(B.kutu().cizgi, L ? [B.kutuIc().cizgi] : [], '#f4f8ff', M.LED, K.GUNDUZ); }
    else {
    parca(B.led(), 0.0055, 0.022, '#f4f8ff', M.LED, K.GUNDUZ);
    { const sF = B.sinyal(), alt = (p) => p[1] - (0.9285 + (p[0] - 0.67) * 0.12); parca((p) => Math.max(sF(p), 0.0012 - alt(p)), 0.0070, 0.020, '#aab2bb', M.LED, K.GUNDUZ); parca((p) => Math.max(sF(p), alt(p)), 0.0070, 0.020, '#ffbe73', M.LED, K.SOL, K.SAG); }
    { const F = B.kutu(), I = B.kutuIc(), halkaF = (p) => Math.max(F(p), -I(p)); parca(halkaF, 0.0050, 0.022, '#f4f8ff', M.LED, K.GUNDUZ); }
    }
    // üç mercek: ince parlak çerçeve, içinde koyu cam
    for (const [x, y, w, h] of [[0.784, 0.984, 0.0235, 0.0150], [0.703, 0.9755, 0.0235, 0.0150], [0.625, 0.9715, 0.0260, 0.0150]]) {
      const { p } = onY(x, y, az ? -0.002 : -0.0235);
      for (const s of [1, -1]) {
        const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0.93, 0, -0.367 * s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.367 * s, 0, 0.93)).setPosition(s * p[0], p[1], p[2]), n = az ? 8 : 28, kose = (a, k) => { const c = Math.cos(a), q = Math.sin(a), e = 0.42; return [(Math.sign(c) * Math.pow(Math.abs(c), e) * w + s * -0.16 * Math.sign(q) * Math.pow(Math.abs(q), e) * h) * k, Math.sign(q) * Math.pow(Math.abs(q), e) * h * k]; };
        const W = (a, k, d) => new THREE.Vector3(...kose(a, k), d).applyMatrix4(m).toArray(), nn = new THREE.Vector3(0, 0, 1).transformDirection(m).toArray();
        if (!az) { const KE = [[1.06, -0.004], [1.06, 0.0105], [1.00, 0.0120], [0.94, 0.0105], [0.90, 0.002]]; ayr.ayar('#8d939b', [0.20, 0.85]); yaz(ayr, orgu(n, 5, (i, j) => W(i / (n - 1) * Math.PI * 2, ...KE[j]), { bak: null }), { yan: 1 }); }
        ayr.ayar('#2a3038', [0.05, 0.55], K.FAR); const uc = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, d = az ? 0.004 : 0.0035, egik = (t) => { const [u, v] = kose(t, 1); return birim([nn[0] + 0.45 * u / w * m.elements[0], nn[1] + 0.45 * v / h, nn[2] + 0.45 * u / w * m.elements[2]]); }; uc.push(...dogru([W(0, 0, d + (az ? 0 : 0.0075)), W(a, 0.92, d), W(b, 0.92, d)], [nn, egik(a), egik(b)])); } yaz(ayr, uc, { yan: 1 });
      }
      if (x > 0.75) for (const s of [1, -1]) farNoktalari.push({ x: s * p[0], y: p[1], z: p[2] + 0.08 });
    }
    if (L === 2) { // merceklerin üstündeki ince parlak çizgi ve aralarındaki kanatçıklar
      const h = camHat([[0.838, 1.0065], [0.760, 1.0025], [0.640, 0.9950], [0.548, 0.9880]], ONZ, 0, L, 0.02); ayr.ayar('#a9b0b8', [0.25, 0.6]); yaz(ayr, seritUc(h, -0.0007, 0.0007, -0.012));
      ayr.ayar('#24282d', [0.18, 0.6]); for (const x of [0.7435, 0.6640]) yaz(ayr, seritUc(camHat([[x + 0.010, 0.9985], [x, 0.9590]], ONZ, 0, L, 0.01), -0.0045, 0.0045, -0.024, 0.6));
      const uc = seritUc(camHat([[0.566, 0.9860], [0.543, 0.9450]], ONZ, 0, L, 0.01), -0.010, 0.010, -0.022, -0.5); ayr.ayar('#6d747c', [0.22, 0.75]); yaz(ayr, uc);
    }
    if (cam) camYaz(cam, govde, [0.80, 0.86, 0.92, 0.10], { ofset: az ? 0.003 : 0 });
  }
  // ---- ızgara çerçevesi, zincir sıraları, amblem
  {
    const c = B.cerceve(), F = B.izgara(), D = az ? 0.02 : 0.060, cer = g.kes(c, ince), del = cer.kes(F, ince), u = (x, y) => Math.max(F.uv(Math.abs(x), y), y - 0.9985);
    KARA(); if (az) yaz(boya, cer); else { const r = pahli(cer, c, 0.0035, 0.0050, ince); yaz(boya, r.kenar); yaz(boya, r.orta); }
    ayr.ayar('#08090a', AGIZ); yaz(ayr, del.duvar(az ? 0 : 0.0035, -D, { yon: Z1 })); ayr.ayar('#030304', GOLGE); yaz(ayr, del.kaydir(-D, Z1));
    if (L === 2) { const uc = []; for (let i = -22; i <= 22; i++) { const x = i * 0.021, a = onY(x, 0.862, -0.034), b = onY(x, 0.998, -0.034); if (u(x, 0.87) < 0.004) cubuk(uc, a.p, b.p, Z1, Z1, 0.0030, 0.0012, 0.006, 2); } ayr.ayar('#0d0e10', [0.45, 0.2]); yaz(ayr, uc, { yan: 1 }); }
    if (petekVar) { ayr.ayar(az ? '#23262a' : '#1b1d20', [0.24, 0.70]); for (const y of [0.9785, 0.9465, 0.9145, 0.8825]) yaz(ayr, zincir(u, (x, v) => onY(x, v, az ? 0.001 : -0.005), { u0: -0.5, u1: 0.5, v: y, adim: 0.0865, h: 0.0062, kayma: 0.0037, pah: 0.0095, w: 0.0034, on: az ? 0.0022 : 0.0013, der: 0.014, L }), { yan: 1 }); }
    else { ayr.ayar('#1c1e21', [0.30, 0.45]); for (const y of [0.9785, 0.9465, 0.9145, 0.8825]) yaz(ayr, seritUc(camHat([[0, y], [0.445 + (y - 0.8825) * 0.2, y]], ONZ, 0, L, 0.03), -0.0052, 0.0052, 0.001)); }
    if (L > 0) { // amblem: koyu oval, parlak çerçeve, çift doruk
      const { p, n } = onY(0.330, 0.9120, 0.002), m = yonMat(p, n); ayr.ayar('#b9bec4', M.KROM); ayr.geo(new THREE.TorusGeometry(0.030, 0.0022, az ? 4 : 8, az ? 14 : 40).scale(1, 0.60, 1), m); ayr.ayar('#0a0b0d', M.PARLAK_SIYAH); ayr.geo(new THREE.CylinderGeometry(0.0295, 0.0295, 0.004, az ? 14 : 36).rotateX(Math.PI / 2).scale(1, 0.60, 1), m); if (!az) { ayr.ayar('#dfe2e6', M.KROM); isaret(ayr, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.0008, 0.0018)), 0.0205, 0.0014); }
    }
  }
  // ---- tampondaki kapaklar ve ek yerleri
  if (L > 0) {
    const kap = (nok) => derz(boya, ayr, kapaliHat(bolge(nok, YUZ), true, L), { L, gen: 0.0026, kapali: true }); kap([[0.742, 0.832, 0.010], [0.669, 0.825, 0.010], [0.663, 0.790, 0.010], [0.740, 0.794, 0.010]]); if (!az) kap([[0.732, 0.898, 0.004], [0.664, 0.889, 0.004], [0.652, 0.861, 0.004], [0.721, 0.867, 0.004]]);
    if (!az) { const h = kapaliHat(Array.from({ length: 26 }, (_, i) => [0.372 + Math.cos(i / 26 * Math.PI * 2) * 0.021, 0.533 + Math.sin(i / 26 * Math.PI * 2) * 0.021]), true, L, 0.03); derz(boya, ayr, h, { L, gen: 0.0022, kapali: true, yan: -1 }); }
    derz(boya, ayr, camHat(yumusakHat([[1.912, 0.9560], [1.893, 0.9280], [1.852, 0.8900], [1.808, 0.8530]], 4), YN, 0, L, 0.02), { L, gen: 0.0030 }); // tampon – çamurluk
    if (!az) for (const [z, y] of [[2.050, 0.640], [2.050, 0.600]]) { const p = YN(z, y), n = normal(p, 0); for (const s of [1, -1]) { ayr.ayar('#08090a', M.SIYAH); ayr.geo(new THREE.TorusGeometry(0.0085, 0.0011, 5, 20), yonMat([s * p[0], p[1], p[2]], [s * n[0], n[1], n[2]])); } }
  }
  // ---- üst petek girişi
  {
    const F = B.ustGiris(), p = g.kes(F, ince), D = az ? 0.018 : 0.055, r = az ? null : pahli(p, F, -0.010, 0.009, ince), o = r?.orta ?? p, u = (x, y) => F.uv(Math.abs(x), y);
    if (r) { KARA(); yaz(boya, r.kenar); } ayr.ayar('#08090a', AGIZ); yaz(ayr, o.duvar(0, -D, { yon: Z1 })); ayr.ayar('#030304', GOLGE); yaz(ayr, o.kaydir(-D, Z1));
    if (petekVar) { ayr.ayar('#141619', [0.28, 0.70]); yaz(ayr, petek(u, (x, y) => onY(x, y, az ? 0.0005 : -0.024), { u0: -0.52, u1: 0.52, v0: 0.585, v1: 0.715, ...pq, der: 0.009, pay: az ? 0.002 : 0.007, L }), { yan: 1 }); }
  }
  // ---- yan girişler: huni gibi içeri inen parlak siyah çerçeve, dipte petek
  {
    const S = B.yanGiris(), I = B.yanPetek(), p = g.kes(S, ince), ic = p.kes(I, ince), DI = az ? 0.012 : 0.034, D = az ? 0.022 : 0.080;
    KARA(); yaz(boya, huni(S, I, [0.735, 0.545], DI, L));
    ayr.ayar('#08090a', AGIZ); yaz(ayr, ic.duvar(-DI, -D)); ayr.ayar('#030304', GOLGE); yaz(ayr, ic.kaydir(-D));
    if (petekVar) { ayr.ayar('#141619', [0.28, 0.70]); yaz(ayr, petek((x, y) => I.uv(x, y), (x, y) => onY(x, y, az ? -0.013 : -0.045), { u0: 0.60, u1: 0.84, v0: 0.36, v1: 0.71, ...pq, der: 0.009, pay: 0.001, kay: 0.012, L })); }
  }
  // ---- alt giriş: ortada petek, iki yanda ikişer bıçak
  {
    const F = B.altGiris(), I = B.altPetek(), p = g.kes(F, ince), D = az ? 0.022 : 0.085, r = az ? null : pahli(p, F, -0.009, 0.008, ince), o = r?.orta ?? p, u = (x, y) => Math.max(I.uv(Math.abs(x), y), F.uv(Math.abs(x), y));
    if (r) { KARA(); yaz(boya, r.kenar); } ayr.ayar('#07080a', AGIZ); yaz(ayr, o.duvar(0, -D, { yon: Z1 })); ayr.ayar('#030304', GOLGE); yaz(ayr, o.kaydir(-D, Z1));
    if (petekVar) { ayr.ayar('#141619', [0.28, 0.70]); yaz(ayr, petek(u, (x, y) => onY(x, y, az ? 0.0005 : -0.030), { u0: -0.46, u1: 0.46, v0: 0.30, v1: 0.49, ...pq, der: 0.010, pay: 0.002, L }), { yan: 1 }); }
    if (!az) { // peteğin dik çerçevesi ve yandaki yatay bıçaklar
      const dik = [[0.4300, 0.4770], [0.4245, 0.4540], [0.4490, 0.3350], [0.4470, 0.3150]].map(([x, y]) => [x + 0.004, y]); KARA(); yaz(boya, orgu(dik.length, 4, (i, j) => { const [dx, d] = [[-0.0035, -0.060], [-0.0035, -0.020], [0.0035, -0.020], [0.0035, -0.060]][j]; return onY(dik[i][0] + dx, dik[i][1], d).p; }, { keskin: true, bak: Z1 }));
      for (const [y, x0, x1] of [[0.3990, 0.436, 0.584], [0.3290, 0.449, 0.633]]) { const KE = [[0.0035, -0.070], [0.0045, -0.018], [0.0020, -0.012], [-0.0020, -0.012], [-0.0045, -0.018], [-0.0050, -0.070]]; KARA(); yaz(boya, orgu(9, 6, (i, j) => { const x = x0 + (x1 - x0) * i / 8; return onY(x, y + KE[j][0], KE[j][1]).p; }, { keskin: [1, 4], bak: [0, 0, 1] })); }
    }
  }
  dudakKur(boya, ayr, L, KARA);
}

// Çift katlı ön dudak: iki parlak siyah bıçak, aralarında koyu boşluk; ortada bir kademe yukarı çıkar
function dudakKur(boya, ayr, L, KARA) {
  const az = L < 2, yum = (q) => (L ? yumusakHat(q, az ? 2 : 6) : q);
  const ust = yum([[0, 0.3050, 2.4080], [0.250, 0.3045, 2.4000], [0.440, 0.3030, 2.3770], [0.476, 0.3010, 2.3690], [0.560, 0.2750, 2.3500], [0.594, 0.2690, 2.3400], [0.720, 0.2740, 2.2820], [0.820, 0.2820, 2.2100], [0.890, 0.2870, 2.1300], [0.932, 0.2870, 2.0340]]);
  const alt = yum([[0, 0.2590, 2.4280], [0.250, 0.2590, 2.4190], [0.440, 0.2590, 2.3960], [0.488, 0.2585, 2.3850], [0.532, 0.2490, 2.3740], [0.560, 0.2470, 2.3640], [0.720, 0.2480, 2.2990], [0.825, 0.2500, 2.2250], [0.902, 0.2520, 2.1360], [0.946, 0.2520, 2.0240]]);
  const yonu = (Y) => Y.map((p, i) => { const a = Y[Math.max(0, i - 1)], b = Y[Math.min(Y.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return i ? [-(b[2] - a[2]) / l, 0, (b[0] - a[0]) / l] : [0, 0, 1]; });
  const supur = (Y, KE, opt) => { const N = yonu(Y); return orgu(Y.length, KE.length, (i, j) => { const [d, h] = KE[j], p = Y[i], n = N[i]; return [Math.max(0, p[0] + n[0] * d), p[1] + h, p[2] + n[2] * d]; }, { bak: null, son: true, ...opt }); };
  const bicak = (k, arka) => (az ? [[-arka, 0.010], [0, 0], [-0.004, -k], [-arka, -k]] : [[-arka, 0.0130], [-0.055, 0.0095], [-0.020, 0.0030], [-0.0060, 0.0002], [-0.0018, -0.0016], [0, -k * 0.45], [-0.0014, -k * 0.82], [-0.0060, -k], [-arka, -k]]);
  KARA(); yaz(boya, supur(ust, bicak(0.0135, 0.110), {})); yaz(boya, supur(alt, bicak(0.0120, 0.110), {}));
  if (L > 0) { ayr.ayar('#040505', M.SIYAH); yaz(ayr, supur(ust, [[-0.030, -0.012], [-0.030, -0.052]], { bak: [0.3, 0, 1], son: false })); // iki bıçağın arası
    ayr.ayar('#0d0e10', M.PLASTIK); const d = alt.filter((p) => p[0] > 0.555); yaz(ayr, supur(d, [[-0.035, -0.010], [-0.040, -0.036], [-0.110, -0.040]], {})); } // tekerin önündeki rüzgârlık
}

// ---------------------------------------------------------------------------------------------
export function arkaYuzKur(yuz) {
  const { g, boya, ayr, L, az, ince, RENKLI, KARA, stopNoktalari } = yuz, Z1 = [0, 0, -1];
  // ---- boydan boya siyah bant, içinde stoplar
  {
    const f = B.bant(), b = g.kes(f, ince), S = B.stop(), KIR = '#c30d19'; if (!az) { ayr.ayar('#030304', M.SIYAH); yaz(ayr, b.duvar(0, -0.004)); }
    const p = b.kes(S, ince); KARA(); yaz(boya, az ? b : b.kaydir(-0.0035)); if (!az) yaz(boya, p.duvar(-0.0035, 0.0008, { disa: true }));
    ayr.ayar(KIR, [0.06, 0.10], K.STOP); yaz(ayr, p, { ofset: 0.0008 });
    const hat = (y, x0, x1) => camHat([[x0, y], [x1, y]], ARZ, 0, L, 0.03);
    ayr.ayar(KIR, [0.06, 0.10], K.STOP); yaz(ayr, seritUc(hat(1.0545, az ? 0 : 0.062, 0.6750), -0.0032, 0.0032, az ? 0.003 : 0.0006)); // kapağı boydan boya geçen ince çizgi
    if (L > 0) for (const s of [1, -1]) { ayr.ayar('#d99a55', [0.08, 0.20], s > 0 ? K.SOL : K.SAG); yaz(ayr, seritUc(hat(1.1180, 0.700, 0.795), -0.0038, 0.0038, az ? 0.003 : 0.0006), { yan: s }); ayr.ayar('#e4e4e2', [0.08, 0.25], K.GERI); yaz(ayr, seritUc(hat(1.0890, 0.700, 0.795), -0.0045, 0.0045, az ? 0.003 : 0.0006), { yan: s }); }
    for (const s of [1, -1]) stopNoktalari.push({ x: s * 0.80, y: 1.07, z: -2.36 });
    if (L > 0) { const { p: q, n } = arY(0, 1.0920, az ? 0.001 : -0.0030), m = yonMat(q, n); m.multiply(new THREE.Matrix4().makeRotationZ(0)); const u = new THREE.Vector3(-1, 0, 0), nn = new THREE.Vector3(...n), v = new THREE.Vector3().crossVectors(nn, u); ayr.ayar('#d5d9de', M.KROM); isaret(ayr, new THREE.Matrix4().makeBasis(u, v, nn).setPosition(...q), 0.050, az ? 0.002 : 0.0045); }
  }
  // ---- plaka yuvası: dik düzlem, üstünde ışık
  const z0 = -2.4960; yuz.plakaZ = z0 - 0.0040;
  {
    const F = B.yuva(), p = g.kes(F, ince).sadele(), duz = (q) => [q[0], q[1], z0], uc = p.uc.map((T) => ({ p: T.p.map(duz), n: [Z1, Z1, Z1], t: 0 })), du = [];
    for (const [a, b] of p.kenar) { const c = duz(b.p), d = duz(a.p), u = fark(b.p, a.p), v = fark(d, a.p); let n = birim(capraz(u, v)); const o = [(a.p[0] + b.p[0]) / 2 - 0.0, (a.p[1] + b.p[1]) / 2 - 0.80]; if (n[0] * o[0] + n[1] * o[1] * 3 > 0) n = n.map((q) => -q); du.push(...dogru([a.p, b.p, c], [n, n, n]), ...dogru([a.p, c, d], [n, n, n])); }
    RENKLI(); yaz(boya, uc); yaz(boya, du);
    if (L > 0) { ayr.ayar('#fff6e0', M.LED, K.PLAKA); ayr.kutu(0.10, 0.145, 0.8745, 0.8785, z0 - 0.010, z0 - 0.002); ayr.kutu(-0.145, -0.10, 0.8745, 0.8785, z0 - 0.010, z0 - 0.002); }
  }
  // ---- tamponun altı: siyah difüzör, kanatlar, dört egzoz
  {
    const F = B.altSiyah(), s = g.kes(F, ince), dF = B.difuzor(), d = s.kes(dF, ince), eg = az ? null : s.kes(B.egzoz(), ince), D = az ? 0.02 : 0.060; KARA(); yaz(boya, s);
    if (eg) { ayr.ayar('#090a0b', AGIZ); yaz(ayr, eg.duvar(0, -0.060, { yon: Z1 })); ayr.ayar('#050506', GOLGE); yaz(ayr, eg.kaydir(-0.060, Z1)); }
    ayr.ayar('#060708', GOLGE); yaz(ayr, d.duvar(0, -D, { yon: Z1 })); ayr.ayar('#060708', GOLGE); yaz(ayr, d.kaydir(-D, Z1));
    if (L > 0) for (const x of [0.072, 0.206, 0.330]) { KARA(); const n = 5, KE = [[-0.0055, -0.055], [-0.0040, 0.006], [0, 0.010], [0.0040, 0.006], [0.0055, -0.055]]; yaz(boya, orgu(n, 5, (i, j) => arY(x + 0.03 * (1 - i / 4) * (x / 0.35) + KE[j][0], 0.322 + 0.162 * i / 4, KE[j][1]).p, { bak: [0, 0, -1] })); }
    for (const x of [0.563, 0.690]) { // egzoz ucu: yatık oval, içi koyu
      const n = az ? 8 : 34, zc = kabukZ(false, x - 0.02, 0.385) + (az ? 0 : 0.004), KE = az ? [[1.0, 0.10], [1.0, -0.018], [0.86, -0.018], [0.84, 0.06]] : [[0.97, 0.10], [1.0, 0.010], [1.0, -0.018], [0.985, -0.0235], [0.950, -0.0255], [0.915, -0.0235], [0.895, -0.016], [0.88, 0.07]];
      const P = (a, k, dz) => { const c = Math.cos(a), q = Math.sin(a), e = 0.72; return [x + Math.sign(c) * Math.pow(Math.abs(c), e) * 0.0520 * k, 0.385 + Math.sign(q) * Math.pow(Math.abs(q), e) * 0.0385 * k, zc + dz]; };
      const uc = []; for (let i = 0; i < n; i++) for (let j = 0; j < KE.length - 1; j++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, q = [P(a, ...KE[j]), P(b, ...KE[j]), P(b, ...KE[j + 1]), P(a, ...KE[j + 1])], dk = KE[j + 1][0] - KE[j][0], dz = KE[j + 1][1] - KE[j][1], l = Math.hypot(dk * 0.05, dz), nr = -dz / l, nz = dk * 0.05 / l, N = (t) => birim([Math.cos(t) * nr, Math.sin(t) * nr, nz]); uc.push(...dogru([q[0], q[1], q[2]], [N(a), N(b), N(b)]), ...dogru([q[0], q[2], q[3]], [N(a), N(b), N(a)])); }
      ayr.ayar('#292b2f', [0.20, 0.95]); yaz(ayr, uc); ayr.ayar('#020202', M.SIYAH); const o = [], zn = [0, 0, -1]; for (let i = 0; i < n; i++) o.push(...dogru([[x, 0.385, zc + 0.055], P(i / n * Math.PI * 2, 0.88, 0.055), P((i + 1) / n * Math.PI * 2, 0.88, 0.055)], [zn, zn, zn])); yaz(ayr, o);
    }
    const r = g.kes(B.reflektor(), ince); ayr.ayar('#8c0c14', M.LENS); yaz(ayr, r, { ofset: 0.001 });
  }
  if (L > 0) { // bagaj kapağı ve tampon çizgileri
    const ara = (nok, fn, gen = 0.0032, ek = {}) => derz(boya, ayr, camHat(yumusakHat(nok, L === 2 ? 5 : 2), fn, 0, L, 0.022), { L, gen, ...ek });
    ara([[0.700, 1.2350], [0.722, 1.1950], [0.730, 1.1560]], ARZ); ara([[0.688, 1.0320], [0.700, 0.960], [0.702, 0.860], [0.694, 0.760], [0.680, 0.722], [0.640, 0.704], [0.500, 0.698], [0, 0.696]], ARZ, 0.0042);
    ara([[-2.120, 1.0300], [-2.090, 0.960], [-2.010, 0.890], [-1.920, 0.830], [-1.836, 0.700]], YN); // tampon – çamurluk
    ara([[0, 0.596], [0.450, 0.596], [0.640, 0.612], [0.780, 0.640]], ARZ, 0.0022);
    if (!az) for (const x of [0.24, 0.655]) { const { p, n } = arY(x, 0.628); for (const s of [1, -1]) { ayr.ayar('#08090a', M.SIYAH); ayr.geo(new THREE.TorusGeometry(0.0095, 0.0012, 5, 22), yonMat([s * p[0], p[1], p[2]], [s * n[0], n[1], n[2]])); } } // park algılayıcı
  }
}
