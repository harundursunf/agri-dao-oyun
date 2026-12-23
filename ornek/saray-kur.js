// Sarayın ortak kuruluş durumu: malzeme ağları, renkler ve sık kullanılan parçalar (duvar, pencere, kafes, silme, çarpışma).
// saray.js (dış yapı ve avlular) ile saray-ic.js (harem, tören salonu, cami içi) aynı takımı kullanır.
import * as THREE from './lib/three.module.js';
import { Ag, C, OLCEK, Yuz, acikCizgi, oteleC, tepeY, duvar, yuzeyP, yanak, levha, silmeYol, silmeDuz, kutuY, ustKapak, kabartma, kabartmaSerit, tasTakimi, tuval, oymaAtlas } from './saray-ag.js';

// Renkler: K ailesi yaşlanmış taşın çarpanı; HAM ailesi (pat −6) yüzeyin kendi rengi (doğrusal)
export const K = C(1), GOLGE = C(0.72, 0.68, 0.66), SOLUK = C(1.12, 1.12, 1.14);
export const HAM = -6, BLOK = -7, BAZALT = C(0.092, 0.076, 0.072), BAZALT2 = C(0.125, 0.110, 0.106), KOYU = C(0.011, 0.010, 0.012), DOSEME = C(0.235, 0.182, 0.178), ICDOSEME = C(0.47, 0.42, 0.37),
  KUBBE = C(0.335, 0.098, 0.070), TURUNCU = C(0.42, 0.175, 0.040), KULAH = C(0.255, 0.085, 0.060), CELIK = C(0.66, 0.70, 0.72), CELIKKOYU = C(0.075, 0.045, 0.040), KIRMIZI = C(0.50, 0.090, 0.050), DEMIR = C(0.030, 0.029, 0.031), MAVI = C(0.115, 0.165, 0.205);

const kafesDokusu = () => { // tek göz: ince demir, kesişimde topuz
  const c = tuval(128), g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff';
  g.fillRect(0, 57, 128, 14); g.fillRect(57, 0, 14, 128); g.beginPath(); g.arc(64, 64, 17, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const camDokusu = () => { // çatı camı: 1,25 m'lik göz, beyaz çerçeve; u < 0,03 şeridi düz çerçeve (kiriş rengi)
  const c = tuval(256), g = c.getContext('2d'); g.fillStyle = 'rgba(96,122,134,0.62)'; g.fillRect(0, 0, 256, 256);
  const p = g.createLinearGradient(0, 0, 256, 256); p.addColorStop(0, 'rgba(210,226,232,0.16)'); p.addColorStop(0.5, 'rgba(120,150,160,0.0)'); p.addColorStop(1, 'rgba(230,240,244,0.14)'); g.fillStyle = p; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(214,218,216,1)'; g.fillRect(0, 0, 12, 256); g.fillRect(246, 0, 10, 256); g.fillRect(0, 0, 256, 9); g.fillRect(0, 248, 256, 8);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

export function takimKur(malzeme, { mobil = false } = {}) {
  const MT = tasTakimi(malzeme, { mobil }), tar = typeof document !== 'undefined'; if (tar) oymaAtlas();
  const demir = malzeme('bina', { vertexColors: true, map: tar ? kafesDokusu() : null, alphaTest: 0.32, side: THREE.DoubleSide }); demir.roughness = 0.6; demir.metalness = 0.3;
  const metal = malzeme('bina', { vertexColors: true, side: THREE.DoubleSide }); metal.roughness = 0.55; metal.metalness = 0.15;
  const cam = new THREE.MeshStandardMaterial({ vertexColors: true, map: tar ? camDokusu() : null, transparent: true, side: THREE.DoubleSide, roughness: 0.16, metalness: 0.35, envMapIntensity: 1.15 });
  const M = { ...MT, demir, metal, cam };
  const N = (n) => (mobil ? Math.max(3, Math.round(n * 0.55)) : n);
  const parcalar = [], carpisma = [];
  // Yeni ağ kümesi (dış / iç): her biri malzeme başına tek çizim
  const kume = (ad) => {
    const S = { tas: OLCEK.tas, moloz: OLCEK.moloz, sur: OLCEK.sur, oyma: 1, parke: OLCEK.parke, demir: 0.17, metal: 1, cam: OLCEK.cam }, A = { ad };
    for (const k in S) A[k] = new Ag(S[k]);
    A.demir.pat = 0; parcalar.push(A); return A;
  };
  const patla = (ag, p, f) => { const e = ag.pat; ag.pat = p; f(); ag.pat = e; };
  const ham = (ag, f) => patla(ag, HAM, f);
  const carp = (P) => carpisma.push(P);
  const carpKutu = (x0, z0, x1, z1) => carpisma.push([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  // Duvar: a → b (dışarıdan bakana soldan sağa), kal kalınlık. delik: [{ c, tip: 'gec' | 'kor', der }]; gecit: [[u0, u1]] (yürünen geçit: çarpışma bölünür)
  const sur = (A, a, b, kal, v0, ust, { delik = [], gecit = [], ag = A.tas, icAg = ag, renk = K, icRenk = renk, arka = true, on = true, uclar = '', icV0 = v0, carpis = true, kapak = true, ustRenk = SOLUK, icPat = null } = {}) => {
    const F = new Yuz(a[0], a[1], b[0], b[1]), I = F.ters().kay(kal), L = F.L, U = typeof ust === 'number' ? [[0, ust], [L, ust]] : ust;
    if (on) duvar(ag, F, U[0][0], U[U.length - 1][0], v0, U, delik.map((d) => d.c), renk);
    if (arka) { const ep = icAg.pat; if (icPat !== null) icAg.pat = icPat; duvar(icAg, I, L - U[U.length - 1][0], L - U[0][0], icV0, U.map((q) => [L - q[0], q[1]]).reverse(), delik.filter((d) => d.tip !== 'kor').map((d) => d.c.map((q) => [L - q[0], q[1]])), icRenk); icAg.pat = ep; }
    if (kapak) ustKapak(ag, F, U, 0, -kal, ustRenk);
    for (const d of delik) yanak(ag, F, d.c, 0, d.tip === 'kor' ? -d.der : -kal, d.renk ?? renk, { esik: d.esik ?? true });
    if (uclar.includes('a')) ag.dortgen(F.P(0, v0, -kal), F.P(0, v0, 0), F.P(0, U[0][1], 0), F.P(0, U[0][1], -kal), renk);
    if (uclar.includes('b')) ag.dortgen(F.P(L, v0, 0), F.P(L, v0, -kal), F.P(L, U[U.length - 1][1], -kal), F.P(L, U[U.length - 1][1], 0), renk);
    if (carpis) { let u = 0; for (const [g0, g1] of [...gecit.map(([p, q]) => (q - p < 2.2 ? [p - 0.28, q + 0.28] : [p, q])).sort((p, q) => p[0] - q[0]), [L, L]]) { if (g0 - u > 0.05) carp([F.P(u, 0, 0), F.P(g0, 0, 0), F.P(g0, 0, -kal), F.P(u, 0, -kal)].map((q) => [q[0], q[2]])); u = g1; } }
    return F;
  };
  const kafes = (A, F, u0, u1, v0, v1, d, renk = DEMIR, goz = 0.17) => { const g = goz; A.demir.dortgen(F.P(u0, v0, d), F.P(u1, v0, d), F.P(u1, v1, d), F.P(u0, v1, d), renk, [[u0 / g, v0 / g], [u1 / g, v0 / g], [u1 / g, v1 / g], [u0 / g, v1 / g]]); };
  const koyu = (A, F, c, d) => ham(A.tas, () => levha(A.tas, F, c, d, KOYU));
  // Kemer silmesi: açıklık çizgisini (alt kenar dışında) dolanır
  const cerceve = (ag, F, c, kesit, renk = K, { kapali = false } = {}) => silmeYol(ag, F, kapali ? c : [...c.slice(1), c[0]], kesit, renk, { kapali });
  const SILME = { ince: [[0, 0], [0.02, 0.05], [0.07, 0.06], [0.1, 0]], orta: [[0, 0], [0.02, 0.07], [0.09, 0.1], [0.14, 0.06], [0.2, 0.05], [0.24, 0]], kalin: [[0, 0], [0.03, 0.1], [0.12, 0.16], [0.2, 0.12], [0.24, 0.07], [0.32, 0.07], [0.36, 0]] };
  // Düz dikdörtgen pencere: taş söve, denizlik, demir kafes. Duvar deliğini döndürür
  const pencere = (A, F, u, v, w, h, { der = 0.42, kapali = true, sove = true, tip = 'duz', kafesli = true, d0 = 0, goz } = {}) => {
    const c = oteleC(acikCizgi(w, h, tip, { n: N(6) }), u, v), t = tepeY(c);
    if (sove) cerceve(A.tas, F, c, [[0, d0], [0.01, d0 + 0.045], [0.11, d0 + 0.045], [0.13, d0]], SOLUK, { kapali: tip === 'duz' });
    if (kafesli) kafes(A, F, u - w / 2, u + w / 2, v, t, d0 - Math.min(0.16, der * 0.5), DEMIR, goz);
    if (kapali) koyu(A, F, c, d0 - der);
    return { c, tip: kapali ? 'kor' : 'gec', der };
  };
  return { M, N, mobil, kume, parcalar, carpisma, patla, ham, carp, carpKutu, sur, kafes, koyu, cerceve, SILME, pencere, der: (x) => (mobil ? 0 : x) };
}
export { Yuz, acikCizgi, oteleC, tepeY, duvar, yuzeyP, yanak, levha, silmeYol, silmeDuz, kutuY, ustKapak, kabartma, kabartmaSerit };
