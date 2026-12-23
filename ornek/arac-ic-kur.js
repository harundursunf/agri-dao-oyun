// Bütün gerçekçi araçların iç mekânını tek yerden kurar: ön taraf arac-kokpit.js, direksiyon ve sürücü arac-ic.js, arka sıra ve
// arka kapılar, tavan/direk malzemesi, fotoğraf dokulu iç malzeme, kabin ışığı (kabin-isik.js) ve gerçek aynalar (arac-ayna.js).
// Araç dosyası yalnız ölçülerini ve renklerini verir. İç mekân ayrı bir çizimdir ('<ad>_ic'); dış ayrıntılar etkilenmez.
//   const icm = icMekanKur({ sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad, cfg, arka, yanAynalar });
//   ... gövde ağları kurulunca: icm.bitir([boya.P, ayr.P]);  → icMesh sahneye girer, ışık hesabı başlar
//   model: { direksiyon: icm.direksiyon, ibreler, kabinGoz, icGorunum, kollariGuncelle, aynalar: icm.aynalar }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import * as THREE from './lib/three.module.js';
import { aracIciKur, Ag, fotoIcMalzemesi, yiginMalzDestekle, MALZ } from './arac-ic.js';
import { M, K } from './arac-ortak.js';
import { kokpitKur, yuzeyOr } from './arac-kokpit.js';
import { kabinIsikUniform, kabinIsikHesapla } from './kabin-isik.js';
import { aynaKur, aynaTabani } from './arac-ayna.js';

const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// iç yığına malzeme türü desteği: M.KUMAS döşeme alcantara/tavan kumaşı sayılır (açıkça verilen tür korunur)
export function icYiginHazirla(ic) {
  if (ic.__icHazir) return ic;
  yiginMalzDestekle(ic); ic.__icHazir = true;
  const ayar = ic.ayar;
  ic.ayar = (renk, m = ic.m, k = K.YOK, mz = null) => ayar(renk, m, k, mz ?? (m === M.KUMAS ? MALZ.ALCANTARA : null));
  return ic;
}

// Yan ayna: ayak, bombeli kabuk, çerçeve, sürücüye ayarlı cam, sinyal şeridi. Dönen: gerçek ayna tanımı (aynaKur için)
export function yanAynaKur({ boya, ayr, s, c, kok, goz, w = 0.165, h = 0.098, az = false, kabuk = null, sinyal = true, ayak = [0.05, 0.026], kose = 0.5, derin = 0.092, disbukey = 1.9 }) {
  const t = aynaTabani(c, goz, [s * 0.16, -0.045, -1]), m = new THREE.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(t.c), nb = az ? 10 : 30;
  const halka = (f, k, g = 0) => { const p = (q) => Math.sign(q) * Math.pow(Math.abs(q), kose); return [(w / 2 + g) * k * p(Math.cos(f)), (h / 2 + g) * k * p(Math.sin(f))]; };
  const Y = kabuk ? ayr : boya; if (kabuk) ayr.ayar(kabuk[0], kabuk[1]);
  const kes = [[0.002, 1, 0.009], [-0.004, 1, 0.012], [-0.030, 0.985, 0.012], [-derin * 0.62, 0.88, 0.011], [-derin * 0.86, 0.66, 0.009], [-derin, 0.36, 0.006]];
  yuzeyOr(Y, kes.length, nb, (r, i) => { const [z, k, g] = kes[r], [x, y] = halka(i / nb * Math.PI * 2, k, g); return [x, y + (1 - k) * h * 0.10, z]; }, { kapali: true, mat: m, uc: 'son' });
  ayr.ayar('#0c0d0f', M.DOKULU); // cam çerçevesi: içe basık
  yuzeyOr(ayr, 3, nb, (r, i) => { const [x, y] = halka(i / nb * Math.PI * 2, 1, [0.0092, 0.0040, 0.0005][r]); return [x, y, [0.0022, 0.0022, -0.002][r]]; }, { kapali: true, mat: m, icbukey: false });
  const w0 = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), nn = t.n.toArray();
  ayr.ayar('#a9b4c0', M.KROM);
  for (let i = 0; i < nb; i++) { const a = halka(i / nb * Math.PI * 2, 1), b = halka((i + 1) / nb * Math.PI * 2, 1); ayr.ucgen(w0(0, 0, 0.0006), w0(a[0], a[1], 0.0006), w0(b[0], b[1], 0.0006), nn); }
  // ayak: kapıya oturan kökten kabuğun altına
  if (kok) { ayr.ayar('#0d0e10', M.PLASTIK); const a = new THREE.Vector3(...kok), b = new THREE.Vector3(0, -h * 0.34, -derin * 0.45).applyMatrix4(m), d = b.clone().sub(a), n = az ? 6 : 12; yuzeyOr(ayr, 4, n, (r, i) => { const q = r / 3, f = i / n * Math.PI * 2, g = 1 + 0.5 * (1 - q) * (1 - q); return [a.x + d.x * q, a.y + d.y * q + Math.sin(f) * ayak[1] * 0.5 * g, a.z + d.z * q + Math.cos(f) * ayak[0] * 0.5 * g]; }, { kapali: true, uc: true }); }
  if (sinyal) { // ön kenarda ince sinyal şeridi
    ayr.ayar('#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); const n = az ? 3 : 10, dis = (i) => (s > 0 ? Math.PI - (0.05 + 0.62 * i / n) * 1.45 + 0.35 : (0.05 + 0.62 * i / n) * 1.45 - 0.35);
    yuzeyOr(ayr, 2, n + 1, (r, i) => { const f = dis(i), [x, y] = halka(f, 0.955, 0.0135); return [x, y + (r ? 0.0035 : -0.0035), -derin * 0.42]; }, { bak: t.c.clone().addScaledVector(t.n, -0.03).addScaledVector(t.u, s > 0 ? -1 : 1).toArray(), iki: true });
  }
  return { c: t.c.clone().addScaledVector(t.n, 0.0012), u: t.u, v: t.v, n: t.n, w, h, kose, disbukey };
}

// yüzü verilen yöne bakan dörtgen (sarım kendiliğinden)
function dy(Y, a, b, c, d, n) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
  const k = (uy * vz - uz * vy + vy * wz - vz * wy) * n[0] + (uz * vx - ux * vz + vz * wx - vx * wz) * n[1] + (ux * vy - uy * vx + vx * wy - vy * wx) * n[2];
  if (k >= 0) Y.dortgen(a, b, c, d, n); else Y.dortgen(a, d, c, b, n);
}

// Cam kenarı dudakları: iç döşeme dış yüzeyden 12 mm içeridedir; aradaki aralıktan dışarısı görünmesin diye camla döşemenin
// birleştiği her kenara fitil örülür. Bel çizgisinde fitil kapı döşemesinin üstüne kadar uzanır.
// kp, kn: cam evi ızgarası (R satır × ks sütun; 0 = sol bel, ks-1 = sağ bel); camMi(i, j): hücre cam mı
export function camDudagi(ic, kp, kn, ks, R, camMi, { ofs = 0.012, bel = 0.058, renk = '#121313', dis = 0, belMi = null } = {}) {
  const P = (i, j, o) => { const k = (i * ks + j) * 3; return [kp[k] + kn[k] * o, kp[k + 1] + kn[k + 1] * o, kp[k + 2] + kn[k + 2] * o]; };
  const orta = (i, j) => { const a = P(i, j, 0), b = P(i + 1, j + 1, 0); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
  const cam = (i, j) => i >= 0 && j >= 0 && i < R - 1 && j < ks - 1 && !!camMi(i, j);
  ic.ayar(renk, M.KAUCUK ?? M.DOKULU, K.YOK, MALZ.DUZ);
  const dudak = (i0, j0, i1, j1, dolu, bos) => {
    const a = P(i0, j0, -dis), b = P(i1, j1, -dis); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4) return;
    const p = orta(...dolu), q = orta(...bos), n = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize().toArray();
    dy(ic, a, b, P(i1, j1, -ofs - 0.002), P(i0, j0, -ofs - 0.002), n);
  };
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < ks - 1; j++) {
    const c = cam(i, j);
    if (j + 1 < ks - 1 && cam(i, j + 1) !== c) dudak(i, j + 1, i + 1, j + 1, c ? [i, j + 1] : [i, j], c ? [i, j] : [i, j + 1]);
    if (i + 1 < R - 1 && cam(i + 1, j) !== c) dudak(i + 1, j, i + 1, j + 1, c ? [i + 1, j] : [i, j], c ? [i, j] : [i + 1, j]);
  }
  if (bel) for (const j of [0, ks - 1]) for (let i = 0; i < R - 1; i++) { // cam fitilinin iç dudağı: camın dibinden kapı üstüne
    if (belMi && !belMi(i, Math.min(j, ks - 2))) continue;
    const a = P(i, j, -dis), b = P(i + 1, j, -dis), s = Math.sign(a[0]) || 1, a2 = P(i, j, -ofs), b2 = P(i + 1, j, -ofs); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4) continue;
    dy(ic, a, b, [b2[0] - s * (bel - ofs), b2[1] - 0.003, b2[2]], [a2[0] - s * (bel - ofs), a2[1] - 0.003, a2[2]], [0, 1, 0]);
  }
}

// Yan aynanın yeri: sürücünün gözünden bu açıyla görünür (camın ön köşesinde, direğin arkasında)
export const aynaZ = (goz, x, derece = 43) => goz[2] + (Math.abs(x) - goz[0]) / Math.tan(derece * Math.PI / 180);

// Ayna üçgeni: yan camın ön alt köşesini içeriden kapatan siyah parça ve tweeter
export function aynaUcgeni(ic, { camX, yb, zA0, zA1, yuk = 0.13, az = false }) {
  for (const s of [1, -1]) {
    const y0 = yb(zA0) + 0.006, y1 = yb(zA1) + 0.006, yU = yb(zA0) + yuk, p0 = [s * (camX(zA0, y0) - 0.012), y0, zA0], p1 = [s * (camX(zA1, y1) - 0.012), y1, zA1], p2 = [s * (camX(zA0 - 0.02, yU) - 0.012), yU, zA0 - 0.02];
    ic.ayar('#111214', M.DOKULU); if (s > 0) ic.ucgen(p0, p2, p1, [-1, 0, 0]); else ic.ucgen(p0, p1, p2, [1, 0, 0]);
    if (az) continue; const mt = new THREE.Matrix4().makeRotationY(-s * Math.PI / 2).setPosition((p0[0] * 2 + p1[0] + p2[0]) / 4 - s * 0.004, (p0[1] * 2 + p1[1] + p2[1]) / 4, (p0[2] * 2 + p1[2] + p2[2]) / 4);
    ic.ayar('#08090a', M.DOKULU); ic.geo(new THREE.CircleGeometry(0.018, 24), mt); ic.ayar('#8f959c', M.SATEN); ic.geo(new THREE.TorusGeometry(0.019, 0.0018, 5, 28), mt);
  }
}

// Arka sıra: iki (ya da üç) kişilik bank; oturma yerleri çukur, yan destekler kabarık, dikişli; başlıklar
export function arkaSiraKur(ic, { y, z, hw, hwSirt = hw, az = false, renk, orta, dikis, sirtBoy = 0.58, oturakBoy = 0.48, egim = -0.27, basliklar = [0.36, 0, -0.36], ortaMalz = null, x0 = 0.36, ustDaralma = 0.06 }) {
  const X = []; { const e = az ? 9 : 45; for (let i = 0; i < e; i++) X.push(-1 + 2 * i / (e - 1)); if (!az) { for (const s of [1, -1]) for (const q of [1, -1]) for (const d of [-0.0028, 0.0028]) X.push((s * x0 + q * 0.145 + d) / hw); X.sort((a, b) => a - b); } } // dikiş: 5 mm'lik ayrı sütun
  const cukur = (x) => { const a = Math.abs(x); return Math.exp(-((a - x0) ** 2) / 0.022); }; // 1: kişinin oturduğu yer
  const ort = (x) => Math.abs(Math.abs(x) - x0) < 0.135, dikisMi = (x) => Math.abs(Math.abs(Math.abs(x) - x0) - 0.145) < 0.0022;
  const boya = (w) => (r, c) => { const x = -(X[c] + (X[c + 1] ?? X[c])) / 2 * w; if (c >= X.length - 1) ic.ayar(renk, M.DERI); else if (!az && dikisMi(x)) ic.ayar(dikis, M.DERI); else if (ort(x)) ic.ayar(orta, ortaMalz?.[0] ?? M.KUMAS, K.YOK, ortaMalz?.[1]); else ic.ayar(renk, M.DERI); };
  const nz = az ? 4 : 10, n = X.length + 2;
  yuzeyOr(ic, nz, n, (r, c) => {
    const t = r / (nz - 1), uc = Math.pow(Math.abs(2 * t - 1), 6), zz = z - 0.02 + oturakBoy * t;
    if (c >= X.length) return [c === X.length ? -hw : hw, y - 0.02, zz];
    const x = -X[c] * hw; return [x, y + 0.175 - 0.026 * cukur(x) - 0.045 * Math.pow(t, 8) - 0.014 * uc - 0.03 * Math.pow(Math.abs(X[c]), 20) - (az ? 0 : 0.0022 * (0.5 + 0.5 * Math.cos(t * Math.PI * 9)) * (ort(x) ? 1 : 0)) + 0.016 * t, zz];
  }, { kapali: true, uc: true, boya: boya(hw) });
  const kok = new THREE.Matrix4().makeTranslation(0, y + 0.13, z + 0.02).multiply(new THREE.Matrix4().makeRotationX(egim)), ny = az ? 5 : 13;
  yuzeyOr(ic, ny, n, (r, c) => {
    const t = r / (ny - 1), uc = Math.pow(t, 9), W = (hw + (hwSirt - hw) * yum(0.2, 0.5, t)) * (1 - ustDaralma * yum(0.5, 1, t));
    if (c >= X.length) return [c === X.length ? -W : W, sirtBoy * t, -0.10];
    const x = -X[c] * W; return [x, sirtBoy * t - 0.010 * uc, 0.028 - 0.020 * cukur(x) * (1 - 0.5 * t) + 0.014 * Math.exp(-((t - 0.3) ** 2) / 0.04) - 0.035 * uc - 0.03 * Math.pow(Math.abs(X[c]), 20) - (az ? 0 : 0.0022 * (0.5 + 0.5 * Math.cos(t * Math.PI * 11)) * (ort(x) ? 1 : 0))];
  }, { kapali: true, mat: kok, uc: true, boya: boya(hw) });
  for (const x of basliklar) {
    const orta_ = x === 0, bw = orta_ ? 0.105 : 0.128, bh = orta_ ? 0.050 : 0.072, bm = kok.clone().multiply(new THREE.Matrix4().makeTranslation(x, sirtBoy + bh + 0.012, -0.045)), nb = az ? 4 : 7, kb = az ? 8 : 16;
    ic.ayar(renk, M.DERI);
    yuzeyOr(ic, nb, kb, (r, c) => { const t = -1 + 2 * r / (nb - 1), s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 4)), 1 / 3), f = c / kb * Math.PI * 2, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.45); return [bw * (0.4 + 0.6 * s) * p(Math.cos(f)), bh * t, 0.046 * (0.45 + 0.55 * s) * p(Math.sin(f))]; }, { kapali: true, mat: bm, uc: true });
  }
  if (!az) for (const x of [x0 - 0.15, 0.05, -0.05, -x0 + 0.15]) { ic.ayar('#141518', M.PLASTIK); ic.yKutu(x, y + 0.185, z + 0.075, 0.022, 0.045, 0.030, 0.005, 1); ic.ayar('#c4161c', M.PLASTIK, K.YOK, MALZ.DUZ); ic.yKutu(x, y + 0.2085, z + 0.075, 0.014, 0.003, 0.020, 0.001, 1); }
  return { kok };
}

// Arka kapı döşemeleri + kabin iç duvarı + arka tekerlek havuzu (B direğinden kabinin arkasına).
// xb(z), yb(z): bel çizgisi (dıştan); hv: { on, arka, y, x } havuz kutusu
export function arkaDuvarKur(ic, { xb, yb, z0, z1, yT, hv = null, az = false, renk, panel, sus, ortam = null, alt = '#1c1d20', kolcak = '#18191c', deri = false, panelMalz = null, kapiSonu = null, kapak = null }) {
  const zler = []; const n = az ? 5 : 16; for (let q = 0; q <= n; q++) zler.push(z0 + (z1 - z0) * q / n);
  if (hv) zler.push(hv.on, Math.max(z1, hv.arka)); if (kapiSonu !== null) zler.push(kapiSonu);
  zler.sort((a, b) => b - a); const kesin = hv ? [hv.on, Math.max(z1, hv.arka)] : [];
  for (let q = zler.length - 1; q > 0; q--) if (zler[q - 1] - zler[q] < 0.02) zler.splice(kesin.includes(zler[q]) ? q - 1 : q, 1);
  const SAT = [[0, 0.000], [0.006, 0.018], [0.018, 0.030], [0.052, 0.034], [0.062, 0.022], [0.090, 0.023], [0.096, 0.016], [0.104, 0.024], [0.20, 0.032], [0.215, 0.050], [0.262, 0.050], [0.285, 0.026]];
  for (const s of [1, -1]) for (let q = 0; q < zler.length - 1; q++) {
    const za = zler[q], zb = zler[q + 1], zo = (za + zb) / 2, icinde = hv && zo < hv.on && zo > hv.arka, kapi = kapiSonu === null || zo > kapiSonu, tabanY = icinde ? hv.y : yT;
    const nok = (z) => { const Y = yb(z) - 0.002, X = xb(z); const L = SAT.map(([d, i]) => [s * (X - (kapi || d < 0.06 ? i : Math.min(i, 0.030))), Math.max(tabanY, Y - d), z]); L.push([s * (X - 0.030), Math.max(tabanY, Math.min(Y - 0.30, yT + 0.10)), z], [s * (X - 0.030), tabanY, z]); return L; };
    const A = nok(za), B = nok(zb);
    for (let r = 0; r < A.length - 1; r++) {
      if (Math.abs(A[r][1] - A[r + 1][1]) < 1e-5 && Math.abs(B[r][1] - B[r + 1][1]) < 1e-5 && r > 0) continue;
      if (r <= 3) ic.ayar(renk, deri ? M.DERI : M.YUMUSAK); else if (r === 4 && kapi) ic.ayar(sus[0], sus[1], K.YOK, sus[2]); else if (r === 5 && kapi && ortam) ic.ayar(ortam, M.LED, K.IC); else if (r <= 7) ic.ayar(kapi ? panel : renk, kapi ? (panelMalz?.[0] ?? M.KUMAS) : M.YUMUSAK, K.YOK, kapi ? panelMalz?.[1] ?? null : null); else if (r <= 10) ic.ayar(kapi ? kolcak : renk, kapi ? M.DERI : M.YUMUSAK); else ic.ayar(alt, M.PLASTIK);
      if (s > 0) ic.dortgen(A[r], B[r], B[r + 1], A[r + 1]); else ic.dortgen(A[r], A[r + 1], B[r + 1], B[r]);
    }
    if (icinde) { // havuzun üstü ve iç yanı, uçlarda kapak
      const xi = s * hv.x, xa = s * (xb(za) - 0.004), xc = s * (xb(zb) - 0.004); // döşemenin arkasına kadar uzanır: aralık kalmaz
      ic.ayar(alt, M.HALI);
      dy(ic, [xi, hv.y, za], [xi, hv.y, zb], [xc, hv.y, zb], [xa, hv.y, za], [0, 1, 0]); dy(ic, [xi, hv.y, za], [xi, yT, za], [xi, yT, zb], [xi, hv.y, zb], [-s, 0, 0]);
      for (const [zz, xw, yon] of [[za, xa, 1], [zb, xc, -1]]) if (kesin.some((k) => Math.abs(k - zz) < 1e-6)) dy(ic, [xi, yT, zz], [xw, yT, zz], [xw, hv.y, zz], [xi, hv.y, zz], [0, 0, yon]);
    }
    for (const [ilk, zz, L, yon] of [[q === 0, za, A, 1], [q === zler.length - 2, zb, B, -1]]) if (ilk) { // uç kapakları: döşeme ile dış sac arası
      ic.ayar(renk, M.DOKULU); const X = s * (xb(zz) - 0.001);
      for (let r = 0; r < L.length - 1; r++) if (L[r][1] - L[r + 1][1] > 1e-4) for (const w of [yon, -yon]) dy(ic, L[r], [X, L[r][1], zz], [X, L[r + 1][1], zz], L[r + 1], [0, 0, w]);
    }
  }
  // sırtlığın yanı: bagaja açılan aralığı kapatan döşeme (kapak: { x: sırtlığın yarı eni, y: üst })
  if (kapak) for (const s of [1, -1]) { const X = s * (xb(z1) - 0.002), xi = s * kapak.x, zk = z1 + 0.004; ic.ayar(renk, deri ? M.DERI : M.YUMUSAK); dy(ic, [xi, yT, zk], [X, yT, zk], [X, kapak.y, zk], [xi, kapak.y, zk], [0, 0, 1]); dy(ic, [xi, yT, zk - 0.004], [X, yT, zk - 0.004], [X, kapak.y, zk - 0.004], [xi, kapak.y, zk - 0.004], [0, 0, -1]); }
  if (!az) for (const s of [1, -1]) { // arka iç kapı kolu ve cam düğmesi
    const zk = z0 - 0.17, X = s * (xb(zk) - 0.026), Y = yb(zk) - 0.155; ic.ayar('#08080a', M.SIYAH, K.YOK, MALZ.DUZ); ic.yKutu(X, Y, zk, 0.012, 0.040, 0.115, 0.005, 3); ic.ayar('#d3d7dc', M.KROM); ic.yKutu(X - s * 0.0085, Y + 0.002, zk + 0.004, 0.007, 0.018, 0.088, 0.003, 3);
    ic.ayar('#0a0b0c', M.PARLAK_SIYAH); ic.yKutu(s * (xb(zk - 0.10) - 0.044), yb(zk - 0.10) - 0.2135, zk - 0.10, 0.030, 0.006, 0.060, 0.0025, 2); ic.ayar('#9da2a8', M.SATEN); ic.yKutu(s * (xb(zk - 0.10) - 0.044), yb(zk - 0.10) - 0.208, zk - 0.10, 0.015, 0.006, 0.020, 0.002, 1);
  }
}

// Kabinin arkası tek çağrıda: arka duvarlar ve kapılar, arka sıra, sırtlık yanı kapakları, bagaj tabanı ve raf, ayna üçgeni.
// g: { kesit, yb, zB (ön kapı sonu), z1 (sırtlığın arkası), yT, hv, camArka, camX, zSira, oturak (yükseklik), hw, hwSirt, sirtBoy, egim, ayna: [z0, z1], bagajY }
// t: { ana, panel, panelMalz, sus, ortam, alt, kolcak, deri, koltuk, orta, ortaMalz, dikis, hali, raf, basliklar }
export function arkaBolumKur(ic, g, t, az = false) {
  const xb = (z) => g.kesit(z).xb, yb = (z) => g.kesit(z).yb, yr = yb(g.z1) + 0.02, zr1 = g.camArka - 0.075, rafY = (z) => (g.rafBel ? yb(z) + 0.02 : Math.min(yr, yb(z) + 0.02)); // rafBel: bel çizgisi arkaya yükselir, raf onu izler
  arkaDuvarKur(ic, { xb, yb, z0: g.zB + 0.025, z1: g.z1, yT: g.yT, hv: g.hv, az, renk: t.ana, panel: t.panel, panelMalz: t.panelMalz, sus: t.sus, ortam: t.ortam, alt: t.alt ?? '#1a1b1d', kolcak: t.kolcak ?? t.ana, deri: t.deri, kapiSonu: g.kapiSonu ?? null, kapak: { x: g.hwSirt * 0.86, y: yr } });
  if (g.zSira !== undefined) arkaSiraKur(ic, { y: g.yT + (g.oturak ?? 0.05), z: g.zSira - 0.20, hw: g.hw, hwSirt: g.hwSirt, sirtBoy: g.sirtBoy, egim: g.egim, az, renk: t.koltuk, orta: t.orta, dikis: t.dikis, ortaMalz: t.ortaMalz, basliklar: t.basliklar });
  ic.ayar(t.hali ?? '#17181a', M.HALI); ic.kutu(-0.68, 0.68, g.bagajY ?? g.yT + 0.12, (g.bagajY ?? g.yT + 0.12) + 0.02, g.camArka - 0.02, g.z1 + 0.02);
  // raf: bel hizasında, sırtlıktan arka camın dibine; ön ucu kapaklara oturur
  if (!g.rafYok) {
    const n = az ? 2 : 6; ic.ayar(t.raf ?? '#1b1c1f', M.HALI);
    for (let q = 0; q < n; q++) { const za = g.z1 + (zr1 - g.z1) * q / n, zb = g.z1 + (zr1 - g.z1) * (q + 1) / n, xa = xb(za) - 0.012, xc = xb(zb) - 0.012, ya = rafY(za), yc = rafY(zb);
      dy(ic, [xa, ya, za], [-xa, ya, za], [-xc, yc, zb], [xc, yc, zb], [0, 1, 0]); dy(ic, [xa, ya - 0.008, za], [-xa, ya - 0.008, za], [-xc, yc - 0.008, zb], [xc, yc - 0.008, zb], [0, -1, 0]); }
    { const xf = xb(g.z1) - 0.012; dy(ic, [xf, yr, g.z1 + 0.001], [-xf, yr, g.z1 + 0.001], [-xf, yr - 0.20, g.z1 + 0.001], [xf, yr - 0.20, g.z1 + 0.001], [0, 0, 1]); } // rafın ön alnı: alçak sırtlığın üstünden bagaj görünmesin
    const xr = xb(zr1) - 0.012, y0 = rafY(zr1) - 0.008; for (const w of [1, -1]) dy(ic, [xr, y0, zr1], [-xr, y0, zr1], [-xr, y0 + 0.040, zr1 - 0.018], [xr, y0 + 0.040, zr1 - 0.018], [0, 0.2 * w, w]);
  }
  if (g.ayna) aynaUcgeni(ic, { camX: g.camX, yb, zA0: g.ayna[0], zA1: g.ayna[1], az });
}

// ---------------------------------------------------------------------------------------------
export function icMekanKur({ sec = {}, sade = false, mobil = false, az = false, grup, korunan = new Set(), ic, ayr, ayrM, lamba, uSabit = undefined, ad, tur = ad, cfg, arka = null, yanAynalar = [], suruculuIc = {} }) {
  const u = kabinIsikUniform(), uTers = { value: new THREE.Matrix4() };
  const uIc = { ...u, uKabinM: { value: new THREE.Matrix4() }, uKabinTers: uTers }, uDir = { ...u, uKabinM: { value: new THREE.Matrix4() }, uKabinTers: uTers };
  const icAg = new Ag(), lamAg = new Ag(); let kok = null;
  if (!sade) {
    icYiginHazirla(ic);
    kok = kokpitKur({ ic, grup, korunan, mobil, az, cfg: { ...cfg, uL: lamba.uL } });
  }
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur, goz: cfg.goz, surucuAlcalt: cfg.surucuAlcalt, en: 1.5, yTaban: cfg.yTaban, direksiyonR: cfg.direksiyonR, direksiyonIleri: cfg.direksiyonIleri, direksiyonAsagi: cfg.direksiyonAsagi, kolonEgim: cfg.kolonEgim,
    maxKmh: cfg.maxKmh, maxRpm: cfg.maxRpm, yalnizSurucu: true, ibreler: kok?.ibreler, icGorunum: kok?.icGorunum, koltuklarDisarda: true, tavansiz: true, kabinIsik: sade ? null : uDir, ...suruculuIc,
  }, sec);
  kok?.direksiyonuGiydir(icSon.direksiyon);
  if (!sade) {
    ic.agAktar(icAg); ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS });
    if (arka) arka(ic, kok);
  }
  let mesh = null, mat = null, isikli = false, kutu = null;
  const aynaListe = !sade ? [kok.icAyna ?? cfg.icAynaDisi ?? null, ...yanAynalar].filter(Boolean) : [], aynalar = aynaKur(grup, aynaListe, { mobil });
  if (aynalar) korunan.add(aynalar.mesh);
  return {
    kok, icSon, direksiyon: icSon.direksiyon, ibreler: icSon.ibreler, kabinGoz: icSon.kabinGoz, kollariGuncelle: icSon.kollariGuncelle, aynalar, uIsik: u,
    icGorunum(acik) { icSon.icGorunum(acik); aynalar?.gorunum(acik); },
    get mesh() { return mesh; }, get malzeme() { return mat; },
    // engeller: gövdenin köşe dizileri (cam hariç); iç mekân ağı kurulur, ışık hesabı ilk çizimden sonra başlar
    bitir(engeller = [], kutuEk = {}) {
      if (sade || ic.bos) return null;
      mat = fotoIcMalzemesi(lamba.uL, uSabit, { kabin: uIc });
      const geo = ic.geometri(), icP = geo.attributes.position.array; geo.computeBoundingBox(); const b = geo.boundingBox;
      mesh = new THREE.Mesh(geo, mat); mesh.name = ad + '_ic'; mesh.castShadow = !mobil; mesh.receiveShadow = true; grup.add(mesh);
      kutu = { x0: b.min.x - 0.06, x1: b.max.x + 0.06, y0: b.min.y - 0.06, y1: Math.max(b.max.y, cfg.yTavan ?? 0) + 0.07, z0: b.min.z - 0.05, z1: Math.max(b.max.z, cfg.zCamAlt) + 0.05, ...kutuEk };
      mesh.onBeforeRender = (renderer) => {
        u.uKNotr.value = renderer.toneMapping === THREE.NeutralToneMapping ? 1 : 0; u.uKPoz.value = renderer.toneMappingExposure;
        uTers.value.copy(grup.matrixWorld).invert(); uDir.uKabinM.value.multiplyMatrices(uTers.value, icSon.direksiyon.matrixWorld);
        if (!isikli) { isikli = true; kabinIsikHesapla(u, { kutu, engeller: [...engeller, icP], mobil, bitti: () => { grup.userData.kabinIsikHazir = true; } }); }
      };
      return mesh;
    },
  };
}
