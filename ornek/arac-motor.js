// Süper sport motosiklet (1000 cc sınıfı, 2020'ler): markasız, özgün tasarım. Örnek alınan sınıf: bugünün süper sport
// motosikletleri (sivri burun, burnun iki yanında ince LED farlar ve ortada hava girişi, füme ön cam, tam kaporta ve
// siyah alt karın, ikiz kirişli alüminyum şasi, ters (USD) altın çatal, radyal kaliperli 320 mm çift disk, 17" dövme
// jantlar, alüminyum salıncak, zincir, sağda kısa egzoz, keskin yukarı kalkık kuyruk, LED stop, plaka askısı).
// Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Yöntem: kaporta, depo, kuyruk ve sele kesitlerden yüzey (süperelips yarım kesitler, yuvarlak uçlar); farlar, stop ve
// menfezler yüzeye ters çözümle (Newton) oturtulur. Şasi, egzoz, salıncak ve gidon yol boyunca süpürülmüş kesitler;
// tekerler döndürülmüş profiller (motosiklet lastiğinin yuvarlak tacı: yatınca da yere oturur).
// Hareket (guncelle(dt, s), her karede kipler/arac.js çağırır):
//   - viraja yatış: tan(yatış) = v·ω / g (yumuşatılmış, en çok ~53°), lastik tacının yuvarlaklığıyla yere oturur;
//     arabanın gövde yatışı (s.yatis) iptal edilir (motosiklet yerçekimine göre dik durur)
//   - ön takım tırnak açısı (23,5°) ekseni etrafında döner: düşük hızda direksiyon girdisi, hızda kinematik küçük açı
//   - süspansiyon: teker-temas.js ofsetleri → çatal eksen boyunca sıkışır, salıncak pivot etrafında döner; frende çatal çöker
//   - durunca sürücü sol ayağını yere koyar (hafif sola yatık); sürülmüyorsa (park, garaj) yan sehpa açılır, ~12° sola yaslanır
// Çizim: boya, gövde ayrıntısı, cam, plaka, gösterge, ön takım üst, çatal alt, ön teker, salıncak, arka teker = 10
// (+ sürücü). Sade (sec.ic === false: galeri, park): boya + ayrıntı + cam = 3.
// Sözleşme (araclar-modeller.js ile aynı, ek olarak guncelle ve motosiklet: true):
//   motorOlustur({ mobil, renk, plaka, ic }, bilgi?) → { grup, tekerler, onlar, tekerNoktalari, tekerYaricap,
//     tekerOfsetAyarla, renkAyarla, plakaAyarla, lambalar, farlar, farNoktalari, stopNoktalari, kabinGoz, icGorunum,
//     ibreler, guncelle, surusAyar, motosiklet }
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur } from './arac-ic.js';
import { egri, kuvvet, yumusak, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, ortamBagla } from './arac-ortak.js';
import { motorSurucuKur } from './motor-surucu.js';

// ~200 kg (+ sürücü), ~210 PS: 0-100 ~3 sn, 299 km/sa; çok çevik
export const MOTOR_SURUS = {
  maxHiz: 83, ivme: 15.5, fren: 21, donus: 1.12, agirlik: 280, yerdenYukseklik: 0.13, tekerYaricap: 0.31, aks: 1.42,
  yariEn: 0.42, burun: 1.08,
};

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 0.70, ARKA_AKS = -0.72;
const R_ON = 0.300, R_ARKA = 0.318, R_JANT = 0.216, R_ORT = 0.31;
const TAC_ON = 0.075, TAC_ARKA = 0.12;                    // lastik tacı yarıçapı (yuvarlak profil)
const TIRNAK = 23.5 * Math.PI / 180;                      // çatal (direksiyon ekseni) açısı
const CATAL_OFS = 0.03;                                   // çatal boruları eksenin önünde
const CATAL_X = 0.105;                                    // çatal boruları arası yarım açıklık
const D_EKSEN = [0, Math.cos(TIRNAK), -Math.sin(TIRNAK)]; // direksiyon ekseni (yukarı)
const N_EKSEN = [0, Math.sin(TIRNAK), Math.cos(TIRNAK)];  // eksene dik, ileri
// direksiyon ekseni üzerindeki dönme merkezi (direksiyon kafası): aks − ofset·n + 0,62·d
const DIR_O = [0, R_ON - CATAL_OFS * N_EKSEN[1] + 0.62 * D_EKSEN[1], ON_AKS - CATAL_OFS * N_EKSEN[2] + 0.62 * D_EKSEN[2]];
const PIVOT = [0, 0.43, -0.15];                           // salıncak pivotu
const SAL_L = Math.hypot(PIVOT[1] - R_ARKA, PIVOT[2] - ARKA_AKS);
const GOZ = [0, 1.3, 0.1];                                // kask kamerası (öne eğik sürücünün gözü)
// spor şasi ölçüleri (Hiper Sport da kullanır)
export const SPOR_SASI = { onAks: ON_AKS, arkaAks: ARKA_AKS, rOn: R_ON, rArka: R_ARKA, rOrt: R_ORT, tirnak: TIRNAK, dirO: DIR_O, pivot: PIVOT, catalOfs: CATAL_OFS, tacOn: TAC_ON, tacArka: TAC_ARKA };

// Renkler
const SIYAH = '#0b0c0e', PARLAK_SIYAH = '#060708', SASI_R = '#7b8087', ALU_R = '#a9aeb4', ALTIN = '#c79f45', KIRMIZI = '#b3121b';
const LASTIK_R = '#121315', JANT_R = '#18191b', DISK_R = '#8e9399', MOTOR_R = '#1d1f22', MAGNEZ = '#45484d', TITAN = '#9aa0a7';
const KARBON_R = '#111214', SELE_R = '#1b1c1f';
const KARBON_M = [0.42, 0.12];

// ---------------------------------------------------------------------------------------------
// Küçük vektör yardımcıları
// ---------------------------------------------------------------------------------------------
export const ekle = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const birim = (a) => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };
export const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
export const kar = (a, b, t) => a + (b - a) * t;
export const ksp = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e); // işaretli üs (süperelips)

// Dörtgen: köşe normalleriyle uyumlu sarım (köşegen çapraz çarpımıyla; bozuk üçgenlerde de doğru)
export function dortlu(y, a, b, c, d, na, nb, nc, nd) {
  const f = capraz(fark(c, a), fark(d, b));
  const o = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
  if (ic(f, o) >= 0) { y.ucgen(a, b, c, na, nb, nc); y.ucgen(a, c, d, na, nc, nd); }
  else { y.ucgen(a, c, b, na, nc, nb); y.ucgen(a, d, c, na, nd, nc); }
}
// Düz dörtgen, istenen yöne bakan
export function duzDortlu(y, a, b, c, d, yon) {
  let f = birim(capraz(fark(c, a), fark(d, b)));
  if (ic(f, yon) < 0) f = [-f[0], -f[1], -f[2]];
  dortlu(y, a, b, c, d, f, f, f, f);
}

// ---------------------------------------------------------------------------------------------
// Kesit yüzeyleri: F(z, v) → [x, y, z] (sol yarı, x ≥ 0); v = 0 üst orta, 0,5 en geniş yer, 1 alt orta
// ---------------------------------------------------------------------------------------------
// Süperelips yarım kesit: üst çeyrek (p1) ve alt çeyrek (p2)
export function yariKesit(w, yt, yw, yb, p1, p2, v) {
  if (v <= 0.5) {
    const t = v * Math.PI;
    return [w * kuvvet(Math.sin(t), 2 / p1), yw + (yt - yw) * kuvvet(Math.cos(t), 2 / p1)];
  }
  const t = (v - 0.5) * Math.PI;
  return [w * kuvvet(Math.cos(t), 2 / p2), yw - (yw - yb) * kuvvet(Math.sin(t), 2 / p2)];
}
// Yuvarlak uç çarpanı: z0'dan uca (zu) doğru 1 → 0
export function ucK(z, z0, zu, m) {
  const t = (z - z0) / (zu - z0);
  if (t <= 0) return 1;
  if (t >= 1) return 0;
  return Math.pow(1 - Math.pow(t, m), 1 / m);
}
// Uç bölgesinde eşit açılı satırlar (yuvarlak burunda sık)
export function ucSatirlari(z0, zu, m, n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const k = Math.sin((i / n) * Math.PI * 0.5); // 0 (uç) … 1
    r.push(z0 + (zu - z0) * Math.pow(Math.max(0, 1 - Math.pow(k, m)), 1 / m));
  }
  return r; // uçtan z0'a doğru
}
export function normalBul(F, z, v, merkez) {
  const h = 6e-4;
  const a = F(z + h, v), b = F(z - h, v), c = F(z, Math.min(1, v + h)), d = F(z, Math.max(0, v - h));
  let n = capraz(fark(c, d), fark(a, b));
  const p = F(z, v), m = merkez(z);
  const disa = fark(p, m);
  if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return birim(disa);
  n = birim(n);
  return ic(n, disa) < 0 ? [-n[0], -n[1], -n[2]] : n;
}
// v'de tek yönlü (y azalan) kesitte istenen y'nin v'si
export function vY(F, z, y) {
  let lo = 0, hi = 1;
  if (F(z, 0)[1] <= y) return 0;
  if (F(z, 1)[1] >= y) return 1;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (F(z, m)[1] > y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function vX(F, z, x) { // üst yarıda (v ∈ [0, 0.5]) x artan
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (F(z, m)[0] < x) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// Ön/arka görünüşte (x, y) noktasının yüzeydeki (z, v)'si (Gauss–Newton, sayısal Jacobi)
export function tersCoz(F, hx, hy, z, v, zMin, zMax) {
  const h = 2e-4;
  for (let it = 0; it < 40; it++) {
    const p = F(z, v), ex = p[0] - hx, ey = p[1] - hy;
    if (ex * ex + ey * ey < 1e-11) break;
    const zz = z + h <= zMax ? z + h : z - h, sz = zz > z ? 1 : -1;
    const vv = v + h <= 1 ? v + h : v - h, sv = vv > v ? 1 : -1;
    const pz = F(zz, v), pv = F(z, vv);
    const a = (pz[0] - p[0]) / h * sz, b = (pv[0] - p[0]) / h * sv, c = (pz[1] - p[1]) / h * sz, d = (pv[1] - p[1]) / h * sv;
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-12) break;
    let dz = (d * ex - b * ey) / det, dv = (-c * ex + a * ey) / det;
    const L = Math.hypot(dz, dv);
    if (L > 0.04) { dz *= 0.04 / L; dv *= 0.04 / L; }
    z = sinir(z - dz, zMin, zMax); v = sinir(v - dv, 0, 1);
  }
  return [z, v];
}

// Yüzey ızgarası: satırlar zs; her satırda v ∈ [vs(z), ve(z)], sutun aralık; renk(z, v, p) → [renk, malzeme]
// iki yarı (ayna), isteğe bağlı kabuk: içte koyu astar yüzeyi (ayrıntı yığınına) + kenar kalınlığı
export function yuzeyYaz(hedef, F, merkez, zs, vs, ve, sutun, renk, { kabuk = 0, astar = null, astarRenk = '#101113', basKenar = false, sonKenar = true, desen = null } = {}) {
  const P = [], N = [], R = [], D = [];
  for (const z of zs) {
    const a = vs(z), b = ve(z), sp = [], sn = [], sv = [], sd = [];
    for (let j = 0; j <= sutun; j++) {
      const v = a + (b - a) * j / sutun, p = F(z, v);
      sp.push(p); sn.push(normalBul(F, z, v, merkez)); sv.push(v); sd.push(desen ? desen(z, v, p) : -1);
    }
    P.push(sp); N.push(sn); R.push(sv); D.push(sd);
  }
  const yaz = (y, a, b, c, d, na, nb, nc, nd, da, db, dc, dd) => {
    if (!desen) { dortlu(y, a, b, c, d, na, nb, nc, nd); return; }
    const f = capraz(fark(c, a), fark(d, b));
    const o = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
    const kose = (p, n, dd2) => { y.k = dd2; y.kose(p, n); };
    if (ic(f, o) >= 0) { kose(a, na, da); kose(b, nb, db); kose(c, nc, dc); kose(a, na, da); kose(c, nc, dc); kose(d, nd, dd); }
    else { kose(a, na, da); kose(c, nc, dc); kose(b, nb, db); kose(a, na, da); kose(d, nd, dd); kose(c, nc, dc); }
  };
  const ayna = (p, s) => (s > 0 ? p : [-p[0], p[1], p[2]]);
  for (const s of [1, -1]) {
    for (let i = 0; i < zs.length - 1; i++) {
      for (let j = 0; j < sutun; j++) {
        const a = ayna(P[i][j], s), b = ayna(P[i + 1][j], s), c = ayna(P[i + 1][j + 1], s), d = ayna(P[i][j + 1], s);
        const na = ayna(N[i][j], s), nb = ayna(N[i + 1][j], s), nc = ayna(N[i + 1][j + 1], s), nd = ayna(N[i][j + 1], s);
        const zc = (zs[i] + zs[i + 1]) / 2, vc = (R[i][j] + R[i + 1][j + 1]) / 2;
        const [rr, mm] = renk(zc, vc, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]);
        hedef.ayar(rr, mm);
        yaz(hedef, a, b, c, d, na, nb, nc, nd, D[i][j], D[i + 1][j], D[i + 1][j + 1], D[i][j + 1]);
        if (kabuk > 0 && astar) {
          const q = (p, n) => [p[0] - n[0] * kabuk, p[1] - n[1] * kabuk, p[2] - n[2] * kabuk], t = (n) => [-n[0], -n[1], -n[2]];
          astar.ayar(astarRenk, M.SIYAH);
          dortlu(astar, q(a, na), q(b, nb), q(c, nc), q(d, nd), t(na), t(nb), t(nc), t(nd));
        }
      }
    }
    if (kabuk > 0) {
      // kenar kalınlığı: dış nokta ile astar noktası arasında şerit (boya rengi)
      const kenar = (pa, pb, na, nb, disaYon, rr, da = -1, db = -1) => {
        const qa = [pa[0] - na[0] * kabuk, pa[1] - na[1] * kabuk, pa[2] - na[2] * kabuk];
        const qb = [pb[0] - nb[0] * kabuk, pb[1] - nb[1] * kabuk, pb[2] - nb[2] * kabuk];
        hedef.ayar(rr, [0, 0]);
        let f = birim(capraz(fark(qb, pa), fark(qa, pb)));
        if (ic(f, disaYon) < 0) f = [-f[0], -f[1], -f[2]];
        yaz(hedef, pa, pb, qb, qa, f, f, f, f, da, db, db, da);
      };
      for (let i = 0; i < zs.length - 1; i++) {
        for (const [j, j2] of [[0, 1], [sutun, sutun - 1]]) {
          const pa = ayna(P[i][j], s), pb = ayna(P[i + 1][j], s);
          const yon = fark(pa, ayna(P[i][j2], s));
          const rr = renk(zs[i], R[i][j], pa)[0];
          kenar(pa, pb, ayna(N[i][j], s), ayna(N[i + 1][j], s), yon, rr, D[i][j], D[i + 1][j]);
        }
      }
      const satirKenar = (i, i2) => {
        for (let j = 0; j < sutun; j++) {
          const pa = ayna(P[i][j], s), pb = ayna(P[i][j + 1], s);
          const yon = fark(pa, ayna(P[i2][j], s));
          kenar(pa, pb, ayna(N[i][j], s), ayna(N[i][j + 1], s), yon, renk(zs[i], R[i][j], pa)[0], D[i][j], D[i][j + 1]);
        }
      };
      if (sonKenar) satirKenar(zs.length - 1, zs.length - 2);
      if (basKenar) satirKenar(0, 1);
    }
  }
  return { P, N, R };
}

// Yol boyunca süpürülmüş kesit (dönme-en-az çerçeve). kesit(t) → [yariGen (yan), yariYuk (dik), üs]; uclar: kapaklar
export function supur(y, noktalar, kesit, seg = 8, { yukari = [0, 1, 0], kapak = true } = {}) {
  const n = noktalar.length;
  if (n < 2) return y;
  const T = noktalar.map((_, i) => birim(fark(noktalar[Math.min(n - 1, i + 1)], noktalar[Math.max(0, i - 1)])));
  let U = fark(yukari, ekle([0, 0, 0], T[0], ic(yukari, T[0])));
  if (Math.hypot(...U) < 1e-6) U = Math.abs(T[0][0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  U = birim(U);
  const halkalar = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) U = birim(fark(U, ekle([0, 0, 0], T[i], ic(U, T[i]))));
    const S = birim(capraz(T[i], U));
    const [w, h, us] = kesit(i / (n - 1));
    const e = 2 / (us ?? 2), en = 2 - 2 / (us ?? 2);
    const halka = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2 + Math.PI / seg, ca = Math.cos(a), sa = Math.sin(a);
      const cx = ksp(ca, e) * w, cy = ksp(sa, e) * h;
      const nx = ksp(ca, en) / Math.max(w, 1e-5), ny = ksp(sa, en) / Math.max(h, 1e-5);
      const p = ekle(ekle(noktalar[i], S, cx), U, cy);
      const nn = birim(ekle(ekle([0, 0, 0], S, nx), U, ny));
      halka.push([p, nn]);
    }
    halkalar.push(halka);
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg;
      const [a, na] = halkalar[i][k], [b, nb] = halkalar[i + 1][k], [c, nc] = halkalar[i + 1][k2], [d, nd] = halkalar[i][k2];
      dortlu(y, a, b, c, d, na, nb, nc, nd);
    }
  }
  if (kapak) {
    for (const [i, s] of [[0, -1], [n - 1, 1]]) {
      const tn = [T[i][0] * s, T[i][1] * s, T[i][2] * s], m = noktalar[i];
      for (let k = 0; k < seg; k++) {
        const a = halkalar[i][k][0], b = halkalar[i][(k + 1) % seg][0];
        const f = capraz(fark(a, m), fark(b, m));
        if (ic(f, tn) >= 0) y.ucgen(m, a, b, tn); else y.ucgen(m, b, a, tn);
      }
    }
  }
  return y;
}
export const yumusakYol = (noktalar, n) => new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(n).map((v) => [v.x, v.y, v.z]);

// X ekseni etrafında döndürülmüş profil. profil: [[x, r, renk?, malzeme?]] (dış yüz solda kalacak sırayla);
// yumusak: köşe normalleri komşu parçaların ortalaması (lastik), değilse her parça düz (jant, disk)
export function dondur(y, profil, seg, { yumusak: yum = false, a0 = 0, a1 = Math.PI * 2 } = {}) {
  const pn = profil.map((p, i) => {
    const q = profil[Math.min(profil.length - 1, i + 1)], o = profil[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dr = q[1] - o[1], L = Math.hypot(dx, dr) || 1;
    return [-dr / L, dx / L];
  });
  const tam = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  for (let k = 0; k < profil.length - 1; k++) {
    const p = profil[k], q = profil[k + 1];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-7) continue;
    let na, nb;
    if (yum) { na = pn[k]; nb = pn[k + 1]; }
    else { const dx = q[0] - p[0], dr = q[1] - p[1], L = Math.hypot(dx, dr); na = nb = [-dr / L, dx / L]; }
    y.ayar(p[2] ?? y.c, p[3] ?? y.m);
    for (let s = 0; s < seg; s++) {
      const f0 = a0 + (a1 - a0) * s / seg, f1 = a0 + (a1 - a0) * (s + 1) / seg;
      if (!tam && s === seg) break;
      const c0 = Math.cos(f0), s0 = Math.sin(f0), c1 = Math.cos(f1), s1 = Math.sin(f1);
      const A = [p[0], p[1] * c0, p[1] * s0], B = [q[0], q[1] * c0, q[1] * s0], Cc = [q[0], q[1] * c1, q[1] * s1], D = [p[0], p[1] * c1, p[1] * s1];
      const nA = [na[0], na[1] * c0, na[1] * s0], nB = [nb[0], nb[1] * c0, nb[1] * s0], nC = [nb[0], nb[1] * c1, nb[1] * s1], nD = [na[0], na[1] * c1, na[1] * s1];
      dortlu(y, A, B, Cc, D, nA, nB, nC, nD);
    }
  }
  return y;
}
// Silindir (eksen a → b), uçları kapalı
export const silindir = (y, a, b, r, seg = 12, r2 = r) => supur(y, [a, b], (t) => { const rr = kar(r, r2, t); return [rr, rr, 2]; }, seg);
// Döndürülmüş yuvarlatılmış kutu: merkez, boyutlar ve Euler (x, y, z)
export function kutuM(y, c, s, r, rot = [0, 0, 0], seg = 2) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
  return y.yKutu(0, 0, 0, s[0], s[1], s[2], r, seg, m);
}

// =============================================================================================
// Gövde yüzeyleri
// =============================================================================================
// ---- Kaporta (burun, üst kaporta, yan paneller ve alt karın tek yüzey) ----
const KZ_UC = 0.99, KZ_KAP = 0.875, KM = 1.75, K_YC = 0.842;
const KP = {
  w: egri([[-0.175, 0.152], [-0.05, 0.17], [0.10, 0.195], [0.25, 0.228], [0.40, 0.266], [0.52, 0.296], [0.62, 0.3], [0.72, 0.262], [0.80, 0.215], [0.875, 0.16], [0.99, 0.125]]),
  yt: egri([[-0.175, 0.80], [0.0, 0.875], [0.2, 0.945], [0.4, 0.985], [0.55, 0.995], [0.70, 0.972], [0.80, 0.938], [0.90, 0.9], [0.99, 0.875]]),
  yw: egri([[-0.175, 0.44], [0.0, 0.57], [0.2, 0.69], [0.4, 0.775], [0.55, 0.826], [0.70, 0.838], [0.85, 0.84], [0.99, 0.842]]),
  yb: egri([[-0.175, 0.24], [-0.06, 0.16], [0.10, 0.14], [0.25, 0.145], [0.36, 0.175], [0.5, 0.33], [0.7, 0.57], [0.82, 0.70], [0.92, 0.775], [0.99, 0.815]]),
  ka: egri([[-0.175, 0.55], [0.36, 0.62], [0.6, 0.75], [0.99, 0.8]]), // alt orta düzlüğün yarım genişliği (w'ye oran)
};
// Bezier yarım kesit: üstte yatay teğetle omuza, omuzdan dik inip karına doğru içe kıvrılan yan
function bezKesit(w, yt, yw, yb, ka, v) {
  if (v <= 0.5) {
    const t = v * 2, u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [b * w * 0.56 + c * w + d * w, a * yt + b * yt + c * (yw + 0.5 * (yt - yw)) + d * yw];
  }
  const t = (v - 0.5) * 2, u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * w + b * w + c * w * ka, a * yw + b * (yw - 0.42 * (yw - yb)) + c * yb + d * yb];
}
function kaportaF(z, v) {
  const zz = Math.min(z, KZ_KAP), k = ucK(z, KZ_KAP, KZ_UC, KM);
  const [x, y] = bezKesit(KP.w(zz), KP.yt(z), KP.yw(z), KP.yb(z), KP.ka(z), v);
  return [x * k, K_YC + (y - K_YC) * k, z];
}
const kaportaMerkez = (z) => [0, K_YC - 0.05, Math.min(z, KZ_KAP - 0.12)];
// panel sınırları: üstte ön cam açıklığı (yarım genişlikle), yanlarda üst kenar yüksekliği; altta tekerlek açıklığı
const KZ_CAM = 0.525, KZ_CAM_ON = 0.765;
const KAP_UST_X = egri([[KZ_CAM, 0.19], [0.58, 0.168], [0.64, 0.13], [0.70, 0.08], [0.74, 0.032], [KZ_CAM_ON, 0.0]]);
let KAP_UST_Y = null;
function kaportaVs(z) {
  if (z >= KZ_CAM_ON) return 0;
  if (z >= KZ_CAM) return vX(kaportaF, z, KAP_UST_X(z));
  if (!KAP_UST_Y) {
    const y0 = kaportaF(KZ_CAM, vX(kaportaF, KZ_CAM, 0.19))[1];
    KAP_UST_Y = egri([[-0.18, 0.17], [-0.12, 0.30], [-0.06, 0.48], [0.0, 0.625], [0.06, 0.705], [0.16, 0.775], [0.30, 0.845], [0.42, 0.9], [KZ_CAM, y0]]);
  }
  return vY(kaportaF, z, KAP_UST_Y(z));
}
const KAP_ALT_Y = egri([[0.36, 0.0], [0.385, 0.25], [0.42, 0.36], [0.48, 0.47], [0.56, 0.57], [0.68, 0.65], [0.80, 0.705], [0.88, 0.748], [0.93, 0.79], [0.96, 0.85]]);
function kaportaVe(z) {
  if (z <= 0.36 || z >= 0.952) return 1;
  return vY(kaportaF, z, KAP_ALT_Y(z));
}
// boya deseni (sıfırdan büyük: siyah): kaportanın alt yarısı ve karın siyah, üstte gövde rengi
const KAP_DESEN_Y = egri([[-0.2, 0.40], [0.05, 0.44], [0.30, 0.525], [0.55, 0.615], [0.75, 0.70], [0.88, 0.745], [1.0, 0.77]]);
const kaportaDesen = (z, v, p) => KAP_DESEN_Y(z) - p[1];

// ---- Depo ----
const DZ_ARKA = -0.155, DZ_ON = 0.455, DK_ARKA = -0.12, DK_ON = 0.43;
const DP = {
  w: egri([[-0.155, 0.115], [-0.08, 0.14], [0.0, 0.163], [0.10, 0.185], [0.22, 0.195], [0.32, 0.186], [0.40, 0.156], [0.455, 0.12]]),
  yt: egri([[-0.155, 0.885], [-0.08, 0.935], [0.0, 0.988], [0.10, 1.033], [0.22, 1.055], [0.32, 1.05], [0.40, 1.02], [0.455, 0.985]]),
  yw: egri([[-0.155, 0.835], [0.10, 0.868], [0.455, 0.91]]),
  yb: egri([[-0.155, 0.775], [0.455, 0.815]]),
};
function depoF(z, v) {
  const zz = sinir(z, DK_ARKA, DK_ON);
  const k = z > DK_ON ? ucK(z, DK_ON, DZ_ON, 2.2) : ucK(-z, -DK_ARKA, -DZ_ARKA, 2.2);
  const w = DP.w(zz), yt = DP.yt(z), yw = DP.yw(z), yb = DP.yb(z);
  let x, y;
  if (v <= 0.5) { [x, y] = yariKesit(w, yt, yw, yb, 2.3, 2, v); }
  else { const t = (v - 0.5) * 2; x = w * (1 - 0.16 * t * t); y = yw - (yw - yb) * Math.sin(t * Math.PI / 2); }
  // diz girintisi
  const diz = yumusak(-0.13, -0.04, z) * yumusak(0.13, 0.05, z) * yumusak(0.25, 0.42, v) * yumusak(0.85, 0.6, v);
  x *= 1 - 0.1 * diz;
  const yc = (yt + yb) / 2;
  return [x * k, yc + (y - yc) * k, z];
}
const depoMerkez = (z) => [0, 0.88, sinir(z, DK_ARKA + 0.06, DK_ON - 0.06)];

// ---- Kuyruk (yolcu kaportası, yan paneller; altı siyah) ----
const QZ_ON = -0.15, QZ_UC = -1.075, QZ_KAP = -1.0;
const QP = {
  w: egri([[-1.075, 0.06], [-0.95, 0.078], [-0.80, 0.104], [-0.62, 0.13], [-0.45, 0.148], [-0.30, 0.158], [-0.15, 0.152]]),
  yt: egri([[-1.075, 0.948], [-0.95, 0.968], [-0.80, 0.968], [-0.62, 0.948], [-0.50, 0.918], [-0.44, 0.872], [-0.30, 0.818], [-0.15, 0.80]]),
  yw: egri([[-1.075, 0.918], [-0.80, 0.886], [-0.50, 0.80], [-0.30, 0.738], [-0.15, 0.72]]),
  yb: egri([[-1.075, 0.898], [-0.80, 0.842], [-0.50, 0.722], [-0.30, 0.662], [-0.15, 0.64]]),
};
function kuyrukF(z, v) {
  const zz = Math.max(z, QZ_KAP), k = ucK(-z, -QZ_KAP, -QZ_UC, 1.9);
  const [x, y] = yariKesit(QP.w(zz), QP.yt(z), QP.yw(z), QP.yb(z), 2.4, 2.4, v);
  const yc = 0.925;
  return [x * k, yc + (y - yc) * k, z];
}
const kuyrukMerkez = (z) => [0, 0.82, Math.max(z, QZ_KAP + 0.12)];

// ---- Sele ----
const SZ_ARKA = -0.485, SZ_ON = -0.055;
const SP = {
  yt: egri([[-0.485, 0.878], [-0.40, 0.858], [-0.25, 0.846], [-0.12, 0.85], [-0.055, 0.862]]),
  w: egri([[-0.485, 0.128], [-0.35, 0.145], [-0.20, 0.145], [-0.09, 0.122], [-0.055, 0.10]]),
};
function seleF(z, v) {
  const zz = sinir(z, SZ_ARKA + 0.025, SZ_ON - 0.025);
  const k = z > zz ? ucK(z, SZ_ON - 0.025, SZ_ON, 2.6) : ucK(-z, -(SZ_ARKA + 0.025), -SZ_ARKA, 2.6);
  const yt = SP.yt(z);
  const [x, y] = yariKesit(SP.w(zz), yt, yt - 0.035, yt - 0.11, 3.2, 2.5, v);
  const yc = yt - 0.05;
  return [x * k, yc + (y - yc) * k, z];
}
const seleMerkez = (z) => [0, SP.yt(z) - 0.06, sinir(z, SZ_ARKA + 0.06, SZ_ON - 0.06)];

// Z satırları: [z0, z1] aralığında yaklaşık adımla, verilen z'ler dahil
export function satirlar(z0, z1, adim, sabit = []) {
  const n = Math.max(1, Math.round(Math.abs(z1 - z0) / adim));
  const r = [];
  for (let i = 0; i <= n; i++) r.push(z0 + (z1 - z0) * i / n);
  for (const s of sabit) {
    if ((s - z0) * (s - z1) >= 0) continue;
    let en = 1; for (let i = 1; i < r.length - 1; i++) if (Math.abs(r[i] - s) < Math.abs(r[en] - s)) en = i;
    r[en] = s;
  }
  return r;
}

// Yüzey üstünde bölge: dört köşe (u, w) → izdüşüm (proj(u, w) → { p, n }); nu × nw ızgara, normal yönünde ofset
export function bolge(y, koseler, nu, nw, proj, ofset = 0.002) {
  const [k0, k1, k2, k3] = koseler;
  const nok = [];
  for (let i = 0; i <= nu; i++) {
    const sat = [];
    for (let j = 0; j <= nw; j++) {
      const a = i / nu, b = j / nw;
      const u = (1 - a) * (1 - b) * k0[0] + a * (1 - b) * k1[0] + a * b * k2[0] + (1 - a) * b * k3[0];
      const w = (1 - a) * (1 - b) * k0[1] + a * (1 - b) * k1[1] + a * b * k2[1] + (1 - a) * b * k3[1];
      const r = proj(u, w);
      sat.push([ekle(r.p, r.n, ofset), r.n]);
    }
    nok.push(sat);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
    const [a, na] = nok[i][j], [b, nb] = nok[i + 1][j], [c, nc] = nok[i + 1][j + 1], [d, nd] = nok[i][j + 1];
    dortlu(y, a, b, c, d, na, nb, nc, nd);
  }
  return y;
}

// =============================================================================================
// Teker (döner parça: lastik, jant, kollar, diskler, arka dişli) — merkez orijinde, dönme ekseni X
// =============================================================================================
export function tekerYigini(L, { R, tac, lastikEn, jantEn, on, dudak = ALU_R, diskR = 0.16, tekKol = false }) {
  const y = new Yigin();
  y.ince = L >= 2;
  const seg = [20, 32, 48][L];
  // Lastik: topuktan yan duvara, yuvarlak taç, öbür yan
  const yarim = lastikEn / 2, jy = jantEn / 2;
  const aMax = Math.asin(Math.min(0.98, (yarim - 0.004) / tac));
  const prof = [];
  prof.push([-jy - 0.004, R_JANT + 0.004]);
  prof.push([-yarim + 0.002, R_JANT + 0.028]);
  prof.push([-yarim, R_JANT + 0.05]);
  const tsay = [6, 9, 14][L];
  for (let i = 0; i <= tsay; i++) {
    const a = -aMax + (2 * aMax) * i / tsay;
    prof.push([tac * Math.sin(a), R - tac + tac * Math.cos(a)]);
  }
  prof.push([yarim, R_JANT + 0.05]);
  prof.push([yarim - 0.002, R_JANT + 0.028]);
  prof.push([jy + 0.004, R_JANT + 0.004]);
  y.ayar(LASTIK_R, M.LASTIK);
  dondur(y, prof, seg, { yumusak: true });
  // yan duvar yazısı izlenimi (açık gri kısa çizgiler)
  if (L >= 1) {
    y.ayar('#4a4c50', M.LASTIK);
    const n = 14;
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const f = (i / n) * Math.PI * 2, r0 = R_JANT + 0.032, r1 = R_JANT + 0.042, df = 0.05;
      const x = s * (yarim + 0.0012);
      const p = (r, a) => [x, r * Math.cos(a), r * Math.sin(a)];
      duzDortlu(y, p(r0, f), p(r1, f), p(r1, f + df), p(r0, f + df), [s, 0, 0]);
    }
  }
  // Jant çemberi (iç yüz koyu, dudakta işlenmiş ince parlak hat)
  const jprof = [
    [-jy - 0.006, R_JANT + 0.008, dudak, M.ALU], [-jy, R_JANT + 0.008, JANT_R, M.JANT_KOYU], [-jy, R_JANT - 0.006, JANT_R, M.JANT_KOYU],
    [jy, R_JANT - 0.006, JANT_R, M.JANT_KOYU], [jy, R_JANT + 0.008, dudak, M.ALU], [jy + 0.006, R_JANT + 0.008, dudak, M.ALU],
    [jy + 0.006, R_JANT - 0.012, JANT_R, M.JANT_KOYU], [-jy - 0.006, R_JANT - 0.012, dudak, M.ALU], [-jy - 0.006, R_JANT + 0.008, dudak, M.ALU],
  ];
  dondur(y, jprof, seg);
  // Göbek
  y.ayar(JANT_R, M.JANT_KOYU);
  silindir(y, [-jy * 0.72, 0, 0], [jy * 0.72, 0, 0], 0.048, [10, 14, 20][L]);
  y.ayar(ALU_R, M.ALU);
  silindir(y, [-jy * 0.72 - 0.012, 0, 0], [jy * 0.72 + 0.012, 0, 0], 0.017, 10);
  // Kollar: 5 çatallı (Y) dövme kol; her kol göbekten çıkıp jante yakın ikiye ayrılır
  y.ayar(JANT_R, M.JANT_KOYU);
  const kolSeg = L >= 2 ? 6 : 4;
  for (let i = 0; i < 5; i++) {
    const f = (i / 5) * Math.PI * 2 + 0.3;
    const rp = (r, a, x = 0) => [x, r * Math.cos(a), r * Math.sin(a)];
    const govde = [rp(0.045, f - 0.05), rp(0.10, f), rp(0.14, f + 0.03)];
    supur(y, govde, (t) => [kar(0.0145, 0.011, t), kar(0.013, 0.0095, t), 3.5], kolSeg, { yukari: [1, 0, 0], kapak: false });
    for (const s of [-1, 1]) {
      const kol = [rp(0.135, f + 0.025), rp(0.175, f + 0.03 + s * 0.11), rp(R_JANT - 0.004, f + 0.03 + s * 0.17)];
      supur(y, kol, (t) => [kar(0.0085, 0.0075, t), kar(0.0095, 0.0085, t), 3.5], kolSeg, { yukari: [1, 0, 0] });
    }
  }
  // Diskler
  const disk = (x, rIc, rDis, tasiyici) => {
    const t = 0.0026;
    dondur(y, [[x - t, rIc, DISK_R, M.DISK], [x - t, rDis, DISK_R, M.DISK], [x + t, rDis, DISK_R, M.DISK], [x + t, rIc, DISK_R, M.DISK], [x - t, rIc, DISK_R, M.DISK]], seg);
    // delikler (koyu benekler, iki yüzde)
    if (L >= 1) {
      y.ayar('#1c1d20', M.SIYAH);
      const ns = L >= 2 ? 30 : 18;
      for (const s of [-1, 1]) for (let i = 0; i < ns; i++) {
        const f = (i / ns) * Math.PI * 2, r = rIc + (rDis - rIc) * (i % 2 ? 0.38 : 0.66), h = 0.0042;
        const xx = x + s * (t + 0.0004), cf = Math.cos(f), sf = Math.sin(f), tf = [-sf, cf];
        const p = (a, b) => [xx, r * cf + a * cf + b * tf[0], r * sf + a * sf + b * tf[1]];
        duzDortlu(y, p(-h, -h), p(h, -h), p(h, h), p(-h, h), [s, 0, 0]);
      }
    }
    // yüzer disk taşıyıcısı (alüminyum) ve perçinler
    if (tasiyici) {
      y.ayar(ALU_R, M.ALU_MAT);
      const xi = x * 0.8;
      for (let i = 0; i < 6; i++) {
        const f = (i / 6) * Math.PI * 2;
        supur(y, [[xi, 0.045 * Math.cos(f), 0.045 * Math.sin(f)], [x, (rIc + 0.004) * Math.cos(f + 0.12), (rIc + 0.004) * Math.sin(f + 0.12)]], () => [0.009, 0.004, 3], 4, { yukari: [1, 0, 0] });
      }
      y.ayar('#c9ccd1', M.ALU);
      for (let i = 0; i < 10; i++) {
        const f = (i / 10) * Math.PI * 2, r = rIc + 0.002;
        silindir(y, [x - 0.005, r * Math.cos(f), r * Math.sin(f)], [x + 0.005, r * Math.cos(f), r * Math.sin(f)], 0.0055, 6);
      }
    }
  };
  if (on) { disk(0.085, diskR - 0.042, diskR, true); disk(-0.085, diskR - 0.042, diskR, true); }
  else {
    // çift kollu: disk sağda, dişli solda. Tek kollu: disk ve dişli solda (dişli en dışta), sağda büyük merkez somunu
    disk(tekKol ? 0.072 : -0.082, 0.07, 0.11, false);
    if (tekKol) {
      y.ayar('#1b1c1f', M.ALU_MAT);
      silindir(y, [-0.06, 0, 0], [-0.088, 0, 0], 0.07, seg, 0.05);
      y.ayar('#c9a24a', M.ALU);
      silindir(y, [-0.086, 0, 0], [-0.106, 0, 0], 0.03, 6); // altıgen merkez somunu
      y.ayar('#d6d9dd', M.KROM);
      silindir(y, [-0.104, 0, 0], [-0.11, 0, 0], 0.016, 12);
    }
    // arka dişli: 42 diş
    y.ayar('#2a2c30', M.ALU_MAT);
    const dis = 42, xd = tekKol ? 0.142 : 0.092, t = 0.003, rr = 0.098, ri = 0.06;
    const kenar = [];
    for (let i = 0; i < dis * 2; i++) { const f = (i / (dis * 2)) * Math.PI * 2; kenar.push([(i % 2 ? rr : rr + 0.009), f]); }
    for (let i = 0; i < kenar.length; i++) {
      const [r0, f0] = kenar[i], [r1, f1] = kenar[(i + 1) % kenar.length];
      const p = (x, r, f) => [x, r * Math.cos(f), r * Math.sin(f)];
      for (const s of [-1, 1]) duzDortlu(y, p(xd + s * t, ri, f0), p(xd + s * t, r0, f0), p(xd + s * t, r1, f1), p(xd + s * t, ri, f1), [s, 0, 0]);
      duzDortlu(y, p(xd - t, r0, f0), p(xd + t, r0, f0), p(xd + t, r1, f1), p(xd - t, r1, f1), [0, Math.cos((f0 + f1) / 2), Math.sin((f0 + f1) / 2)]);
    }
    y.ayar(ALU_R, M.ALU_MAT);
    for (let i = 0; i < 5; i++) {
      const f = (i / 5) * Math.PI * 2;
      supur(y, [[xd * 0.7, 0.04 * Math.cos(f), 0.04 * Math.sin(f)], [xd, 0.064 * Math.cos(f), 0.064 * Math.sin(f)]], () => [0.012, 0.004, 3], 4, { yukari: [1, 0, 0] });
    }
  }
  return y;
}

// Motosiklet plakası (iki satır; TR şeridi solda)
const PLAKA_ONBELLEK = new Map();
export function motorPlakaMalz(yazi) {
  const anahtar = String(yazi);
  if (PLAKA_ONBELLEK.has(anahtar)) return PLAKA_ONBELLEK.get(anahtar);
  let mat;
  if (typeof document === 'undefined') mat = new THREE.MeshBasicMaterial({ color: '#f0eee6' });
  else {
    const c = document.createElement('canvas'); c.width = 256; c.height = 184;
    const x = c.getContext('2d');
    x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 256, 184);
    x.fillStyle = '#1b479e'; x.fillRect(0, 0, 40, 184);
    x.fillStyle = '#fff'; x.font = '700 22px Barlow SC, system-ui, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TR', 20, 160);
    x.strokeStyle = '#181818'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 178);
    const p = anahtar.trim().split(/\s+/);
    const ust = p.length >= 3 ? `${p[0]} ${p[1]}` : p[0] ?? '', alt = p.length >= 3 ? p.slice(2).join(' ') : p.slice(1).join(' ');
    x.fillStyle = '#141414'; x.font = '700 64px Barlow C, system-ui, Arial';
    x.fillText(ust.slice(0, 7), 148, 56); x.fillText(alt.slice(0, 7), 148, 132);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mat = new THREE.MeshBasicMaterial({ map: t });
  }
  mat.userData.outlineParameters = { visible: false };
  PLAKA_ONBELLEK.set(anahtar, mat);
  return mat;
}

// =============================================================================================
// Model
// =============================================================================================
export function motorOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#b5121b';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 SS 1000';

  const { lamba, boyaM, ayrM, camM } = motorMalzemeleri(renk, sade, mobil);

  const boya = new Yigin(), govde = new Yigin(), ustY = new Yigin(), altY = new Yigin(), salY = new Yigin();
  for (const y of [govde, ustY, altY, salY]) y.ince = L >= 2;
  boya.ayar('#ffffff', [0, 0]);
  const BEYAZ = '#ffffff', KOYU_BOYA = '#0a0a0b';

  // ============================ 1) KAPORTA ============================
  const farNoktalari = [];
  {
    const capSay = [4, 6, 10][L];
    const uc = ucSatirlari(KZ_KAP, KZ_UC, KM, capSay); // uçtan geriye
    const govdeZ = satirlar(KZ_KAP, -0.18, [0.075, 0.045, 0.026][L], [KZ_CAM_ON, KZ_CAM, 0.385, 0.36, 0.0]);
    const zs = [...uc, ...govdeZ.slice(1)];
    const sutun = [8, 12, 20][L];
    yuzeyYaz(boya, kaportaF, kaportaMerkez, zs, kaportaVs, kaportaVe, sutun, () => [BEYAZ, [0, 0]], { kabuk: L >= 1 ? 0.004 : 0, astar: govde, sonKenar: true, desen: kaportaDesen });

    // ön görünüşte izdüşüm (farlar, hava girişi)
    const onProj = (x, yy) => {
      const ax = Math.abs(x);
      const [z, v] = tersCoz(kaportaF, ax, yy, KZ_UC - 0.03, yy > K_YC ? 0.25 : 0.7, KZ_KAP - 0.35, KZ_UC);
      const p = kaportaF(z, v), n = normalBul(kaportaF, z, v, kaportaMerkez);
      return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
    };
    const yanProj = (z, yy) => {
      const v = vY(kaportaF, z, yy), p = kaportaF(z, v), n = normalBul(kaportaF, z, v, kaportaMerkez);
      return { p, n };
    };
    const yanProjS = (z, yy) => { const r = yanProj(z, yy); return { p: [-r.p[0], r.p[1], r.p[2]], n: [-r.n[0], r.n[1], r.n[2]] }; };
    const nu = [3, 5, 8][L];
    // Farlar: burnun iki yanında eğik ince LED gözler (siyah yuva + lens + üstte gündüz ışığı çizgisi)
    for (const s of [1, -1]) {
      const P = (x, yy) => [s * x, yy];
      const yuva = [P(0.034, 0.818), P(0.142, 0.848), P(0.15, 0.894), P(0.04, 0.872)];
      const lens = [P(0.042, 0.826), P(0.136, 0.853), P(0.142, 0.884), P(0.046, 0.862)];
      const drl = [P(0.046, 0.864), P(0.143, 0.886), P(0.146, 0.8915), P(0.047, 0.8695)];
      govde.ayar(PARLAK_SIYAH, M.PARLAK_SIYAH); bolge(govde, yuva, nu, 2, onProj, 0.0018);
      govde.ayar('#dfe8f2', M.LENS, K.FAR); bolge(govde, lens, nu, 2, onProj, 0.0032);
      govde.ayar('#f4f8ff', M.LED, K.GUNDUZ); bolge(govde, drl, nu, 1, onProj, 0.0038);
      // projektör noktaları (lens içinde iki parlak benek)
      govde.ayar('#ffffff', M.LED, K.FAR);
      for (const t of [0.3, 0.68]) {
        const cx = kar(0.044, 0.139, t), cy = kar(0.844, 0.869, t);
        bolge(govde, [P(cx - 0.011, cy - 0.007), P(cx + 0.011, cy - 0.0045), P(cx + 0.011, cy + 0.0065), P(cx - 0.011, cy + 0.004)], 2, 1, onProj, 0.0042);
      }
      const m = onProj(s * 0.09, 0.856);
      farNoktalari.push({ x: m.p[0], y: m.p[1], z: m.p[2] + 0.02 });
    }
    // orta hava girişi (ram-air): siyah ağız + içte koyu ızgara
    govde.ayar('#08090a', M.DOKULU);
    bolge(govde, [[-0.022, 0.775], [0.022, 0.775], [0.03, 0.845], [-0.03, 0.845]], 4, 3, onProj, 0.0018);
    // yan menfez (üst kaportada, radyatör sıcak hava çıkışı): eğik yarık + iki kanatçık
    for (const pr of [yanProj, yanProjS]) {
      govde.ayar('#08090a', M.DOKULU);
      bolge(govde, [[0.66, 0.79], [0.50, 0.745], [0.495, 0.715], [0.62, 0.745]], 6, 2, pr, 0.002);
    }
    // iki renk sınırında ince gümüş çizgi
    if (L >= 1) {
      for (const pr of [yanProj, yanProjS]) {
        govde.ayar('#d9dde2', M.SATEN);
        const nz = 16, zA = -0.15, zB = 0.86, hat = [];
        for (let i = 0; i <= nz; i++) { const z = zA + (zB - zA) * i / nz; hat.push([z, KAP_DESEN_Y(z) + 0.008]); }
        for (let i = 0; i < nz; i++) {
          const [z0, y0] = hat[i], [z1, y1] = hat[i + 1];
          bolge(govde, [[z0, y0], [z1, y1], [z1, y1 + 0.006], [z0, y0 + 0.006]], 1, 1, pr, 0.0022);
        }
      }
    }
  }

  // ============================ 2) ÖN CAM ============================
  const camKose = [];
  {
    const zs = satirlar(KZ_CAM, KZ_CAM_ON, [0.05, 0.03, 0.018][L]);
    const sutun = [6, 10, 16][L];
    const camUstY = egri([[KZ_CAM, 1.132], [0.58, 1.112], [0.65, 1.07], [0.71, 1.022], [KZ_CAM_ON, 0.975]]);
    const camF = (z, v) => { // v: 0 kenar (kaporta açıklığı) → 1 orta
      const vs = kaportaVs(z), e = kaportaF(z, vs);
      const yo = Math.max(camUstY(z), e[1] + 0.002), t = v * Math.PI / 2;
      return [e[0] * kuvvet(Math.cos(t), 2 / 2.0), e[1] + (yo - e[1]) * kuvvet(Math.sin(t), 2 / 3.2), z + 0.004 * Math.sin(t)];
    };
    const tum = [];
    for (const z of zs) { const s = []; for (let j = 0; j <= sutun; j++) s.push(camF(z, j / sutun)); tum.push(s); }
    for (const sx of [1, -1]) {
      for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < sutun; j++) {
        const m = (p) => [p[0] * sx, p[1], p[2]];
        const a = m(tum[i][j]), b = m(tum[i + 1][j]), c = m(tum[i + 1][j + 1]), d = m(tum[i][j + 1]);
        const f = birim(capraz(fark(c, a), fark(d, b)));
        const nn = f[1] < 0 ? [-f[0], -f[1], -f[2]] : f;
        const kenarYakin = j === 0 || i === zs.length - 2;
        const rgba = kenarYakin ? [0.03, 0.03, 0.035, 0.92] : [0.16, 0.18, 0.21, 0.5];
        for (const [p] of [[a], [b], [c], [a], [c], [d]]) camKose.push({ p, n: nn, c: rgba });
      }
    }
  }

  // ============================ 3) DEPO, KUYRUK, SELE ============================
  {
    const capSay = [3, 4, 6][L];
    const zs = [...ucSatirlari(DK_ON, DZ_ON, 2.2, capSay), ...satirlar(DK_ON, DK_ARKA, [0.08, 0.05, 0.03][L]).slice(1, -1), ...ucSatirlari(DK_ARKA, DZ_ARKA, 2.2, capSay).reverse()];
    yuzeyYaz(boya, depoF, depoMerkez, zs, () => 0, () => 1, [8, 12, 18][L], () => [BEYAZ, [0, 0]], { kabuk: 0, desen: (z, v, p) => 0.0045 - Math.abs(p[0] - 0.024) });
    // yakıt kapağı (alüminyum halka, koyu orta)
    const kapak = (zc) => { const v = 0.0; return depoF(zc, v); };
    const k0 = kapak(0.27);
    govde.ayar('#c4c8cd', M.ALU);
    silindir(govde, [k0[0], k0[1] - 0.004, k0[2]], [k0[0], k0[1] + 0.0035, k0[2]], 0.045, [10, 16, 24][L]);
    govde.ayar('#26282c', M.SIYAH);
    silindir(govde, [k0[0], k0[1], k0[2]], [k0[0], k0[1] + 0.0045, k0[2]], 0.032, [10, 16, 24][L]);
  }
  let stopNoktalari = [];
  {
    const capSay = [4, 6, 9][L];
    const zs = [...satirlar(QZ_ON, QZ_KAP, [0.08, 0.05, 0.03][L]), ...ucSatirlari(QZ_KAP, QZ_UC, 1.9, capSay).reverse().slice(1)];
    const altCizgi = egri([[-1.08, 0.905], [-0.8, 0.86], [-0.5, 0.76], [-0.3, 0.705], [-0.15, 0.68]]);
    yuzeyYaz(boya, kuyrukF, kuyrukMerkez, zs, () => 0, () => 1, [8, 12, 18][L], () => [BEYAZ, [0, 0]], { kabuk: 0, desen: (z, v, p) => altCizgi(z) - p[1] });
    // Stop: kuyruk ucunda yatık V şeklinde iki ince LED çizgi (koyu yuva + kırmızı)
    const arkaProj = (x, yy) => {
      const ax = Math.abs(x);
      const [z, v] = tersCoz(kuyrukF, ax, yy, QZ_UC + 0.02, yy > 0.925 ? 0.3 : 0.65, QZ_UC, QZ_KAP + 0.1);
      const p = kuyrukF(z, v), n = normalBul(kuyrukF, z, v, kuyrukMerkez);
      return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
    };
    for (const s of [1, -1]) {
      const P = (x, yy) => [s * x, yy];
      govde.ayar('#120607', M.LENS);
      bolge(govde, [P(0.0, 0.906), P(0.05, 0.918), P(0.052, 0.94), P(0.0, 0.93)], 4, 2, arkaProj, 0.0016);
      govde.ayar('#ff2a22', M.LED, K.STOP);
      bolge(govde, [P(0.004, 0.912), P(0.047, 0.923), P(0.048, 0.929), P(0.004, 0.918)], 4, 1, arkaProj, 0.003);
      bolge(govde, [P(0.004, 0.923), P(0.046, 0.931), P(0.047, 0.935), P(0.004, 0.927)], 4, 1, arkaProj, 0.003);
    }
    const m = arkaProj(0, 0.92);
    stopNoktalari = [{ x: 0.03, y: m.p[1], z: m.p[2] - 0.02 }, { x: -0.03, y: m.p[1], z: m.p[2] - 0.02 }];
    // kuyruk yanında küçük siyah menfez
    const kYan = (z, yy) => { const v = vY(kuyrukF, z, yy); return { p: kuyrukF(z, v), n: normalBul(kuyrukF, z, v, kuyrukMerkez) }; };
    const kYanS = (z, yy) => { const r = kYan(z, yy); return { p: [-r.p[0], r.p[1], r.p[2]], n: [-r.n[0], r.n[1], r.n[2]] }; };
    for (const pr of [kYan, kYanS]) {
      govde.ayar(PARLAK_SIYAH, M.PARLAK_SIYAH);
      bolge(govde, [[-0.52, 0.80], [-0.74, 0.855], [-0.74, 0.872], [-0.54, 0.83]], 6, 1, pr, 0.002);
    }
  }
  {
    const capSay = [3, 4, 6][L];
    const zs = [...ucSatirlari(SZ_ON - 0.025, SZ_ON, 2.6, capSay), ...satirlar(SZ_ON - 0.025, SZ_ARKA + 0.025, [0.08, 0.05, 0.03][L]).slice(1, -1), ...ucSatirlari(SZ_ARKA + 0.025, SZ_ARKA, 2.6, capSay).reverse()];
    const renkF = (z, v) => (v < 0.36 ? [SELE_R, M.ALCANTARA] : ['#141518', M.DERI]);
    yuzeyYaz(govde, seleF, seleMerkez, zs, () => 0, () => 0.92, [6, 10, 14][L], renkF, { kabuk: 0 });
  }

  // ============================ 4) ŞASİ, MOTOR, EGZOZ, AYAKLIKLAR ============================
  const SEG = [6, 8, 12][L];
  {
    // ikiz kiriş (direksiyon kafasından salıncak pivotuna)
    govde.ayar(SASI_R, M.ALU_MAT);
    for (const s of [1, -1]) {
      const yol = yumusakYol([[s * 0.05, 0.935, 0.425], [s * 0.125, 0.905, 0.35], [s * 0.168, 0.845, 0.24], [s * 0.172, 0.765, 0.10], [s * 0.165, 0.625, -0.03], [s * 0.158, 0.50, -0.12], [s * 0.155, 0.44, -0.148]], [6, 10, 16][L]);
      supur(govde, yol, (t) => [kar(0.016, 0.02, t), kar(0.038, 0.055, Math.sin(t * Math.PI)), 4], SEG, { yukari: [0, 1, 0] });
      // pivot plakası
      kutuM(govde, [s * 0.158, 0.44, -0.13], [0.03, 0.27, 0.17], 0.03, [0.15, 0, 0], L >= 2 ? 3 : 2);
      govde.ayar('#b9bdc2', M.ALU);
      silindir(govde, [s * 0.172, 0.43, -0.15], [s * 0.183, 0.43, -0.15], 0.028, SEG + 4);
      govde.ayar(SASI_R, M.ALU_MAT);
    }
    // direksiyon kafası borusu
    silindir(govde, ekle(DIR_O, D_EKSEN, -0.075), ekle(DIR_O, D_EKSEN, 0.065), 0.034, SEG + 2);
    // motor: karter, silindir bloğu, kapaklar (çoğu kaporta içinde)
    govde.ayar(MOTOR_R, M.SIYAH);
    kutuM(govde, [0, 0.345, 0.12], [0.26, 0.27, 0.42], 0.05, [0, 0, 0], 2);
    kutuM(govde, [0, 0.60, 0.30], [0.34, 0.26, 0.21], 0.04, [-0.52, 0, 0], 2);
    govde.ayar(MAGNEZ, M.SATEN);
    silindir(govde, [0.14, 0.34, 0.24], [0.163, 0.34, 0.24], 0.08, SEG + 6, 0.072);   // jeneratör kapağı (sol)
    silindir(govde, [-0.14, 0.335, 0.06], [-0.165, 0.335, 0.06], 0.088, SEG + 6, 0.08);   // debriyaj kapağı (sağ)
    silindir(govde, [0.155, 0.40, -0.07], [0.172, 0.40, -0.07], 0.058, SEG + 4, 0.052); // ön dişli kapağı (sol)
    // radyatör (ön tekerin arkasında; alttan ve önden görünür)
    govde.ayar('#17181a', M.DOKULU);
    kutuM(govde, [0, 0.58, 0.52], [0.40, 0.33, 0.035], 0.01, [-0.22, 0, 0]);
    govde.ayar('#2b2d31', M.ALU_MAT);
    kutuM(govde, [0, 0.58, 0.535], [0.42, 0.35, 0.012], 0.004, [-0.22, 0, 0]);
    // arka amortisör (motorun arkasında, kırmızı yay)
    govde.ayar(ALU_R, M.ALU);
    silindir(govde, [0, 0.38, -0.17], [0, 0.66, -0.08], 0.022, SEG);
    govde.ayar(KIRMIZI, M.SATEN);
    const yay = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 2 * 8; yay.push(ekle([0.034 * Math.cos(a), 0, 0.034 * Math.sin(a)], [0, 0.40 + t * 0.22, -0.155 + t * 0.07])); }
    if (L >= 1) supur(govde, yay, () => [0.0055, 0.0055, 2], 6, { yukari: [0, 1, 0], kapak: false });
    // egzoz manifoldu: 4 boru, motorun önünden aşağı, karın altında toplanır
    const borular = [-0.105, -0.035, 0.035, 0.105];
    borular.forEach((xk, i) => {
      const yol = yumusakYol([[xk, 0.62, 0.40], [xk * 1.05, 0.52, 0.452], [xk * 0.95, 0.34, 0.44], [xk * 0.62, 0.205, 0.33], [xk * 0.3, 0.175, 0.15], [xk * 0.1, 0.172, 0.02]], [5, 8, 14][L]);
      govde.ayar(i % 2 ? '#a59a8e' : '#9b9187', M.SATEN);
      supur(govde, yol, () => [0.0185, 0.0185, 2], SEG, { kapak: false });
    });
    // bağlantı borusu ve sağda kısa egzoz (titanyum, karbon uç)
    govde.ayar(TITAN, M.SATEN);
    supur(govde, yumusakYol([[0, 0.172, 0.04], [-0.04, 0.178, -0.09], [-0.11, 0.215, -0.18], [-0.165, 0.262, -0.24]], [4, 6, 10][L]), () => [0.03, 0.03, 2], SEG + 2);
    const sus = yumusakYol([[-0.17, 0.268, -0.235], [-0.177, 0.305, -0.36], [-0.184, 0.345, -0.48]], 4);
    supur(govde, sus, (t) => [kar(0.042, 0.05, t), kar(0.056, 0.064, t), 3.4], SEG + 4, { yukari: [0.15, 1, 0] });
    govde.ayar(KARBON_R, M.KARBON);
    supur(govde, [[-0.184, 0.344, -0.478], [-0.185, 0.35, -0.51]], () => [0.052, 0.066, 3.4], SEG + 4, { yukari: [0.15, 1, 0] });
    govde.ayar('#0a0a0b', M.SIYAH);
    silindir(govde, [-0.172, 0.34, -0.508], [-0.172, 0.342, -0.515], 0.02, SEG);
    silindir(govde, [-0.198, 0.36, -0.508], [-0.198, 0.362, -0.515], 0.02, SEG);
    // ısı kalkanı (dış yüzde karbon şerit)
    govde.ayar(KARBON_R, M.KARBON);
    supur(govde, yumusakYol([[-0.223, 0.29, -0.28], [-0.229, 0.318, -0.38], [-0.234, 0.345, -0.46]], 4), () => [0.004, 0.028, 3], 4, { yukari: [0.15, 1, 0] });
    // ayaklıklar (arka setler): alüminyum plakalar, tırtıllı basamak, vites (sol) ve fren (sağ) pedalı
    for (const s of [1, -1]) {
      govde.ayar('#2c2e32', M.ALU_MAT);
      kutuM(govde, [s * 0.178, 0.40, -0.19], [0.014, 0.13, 0.06], 0.006, [0.6, 0, 0]);
      govde.ayar('#b7bbc0', M.ALU);
      silindir(govde, [s * 0.185, 0.355, -0.225], [s * 0.255, 0.355, -0.225], 0.0115, SEG);
      govde.ayar('#1c1d20', M.DOKULU);
      silindir(govde, [s * 0.205, 0.355, -0.225], [s * 0.25, 0.355, -0.225], 0.0128, SEG);
      govde.ayar('#9ea3a9', M.ALU);
      supur(govde, [[s * 0.19, 0.36, -0.215], [s * 0.20, 0.335, -0.12], [s * 0.215, 0.36, -0.075]], () => [0.008, 0.006, 3], 4);
      silindir(govde, [s * 0.205, 0.362, -0.078], [s * 0.245, 0.362, -0.078], 0.007, 6);
    }
    // yan sehpa (sol): ayrı parça (park duruşunda açılır)
  }

  // Plaka askısı, arka sinyaller, plaka ışığı
  const plakaMerkez = [0, 0.645, -1.005], plakaEgim = 0.3;
  {
    govde.ayar('#141517', M.PLASTIK);
    supur(govde, yumusakYol([[0, 0.86, -0.80], [0, 0.80, -0.92], [0, 0.73, -0.985]], 5), (t) => [kar(0.045, 0.06, t), 0.012, 3], SEG, { yukari: [0, 0.6, -1] });
    kutuM(govde, [0, 0.645, -1.0], [0.2, 0.15, 0.012], 0.006, [plakaEgim, 0, 0]);
    govde.ayar('#202226', M.PLASTIK);
    kutuM(govde, [0, 0.728, -0.99], [0.07, 0.02, 0.03], 0.006, [plakaEgim, 0, 0]);
    govde.ayar('#ffffff', M.LED, K.PLAKA);
    kutuM(govde, [0, 0.718, -0.99], [0.04, 0.006, 0.012], 0.002, [plakaEgim, 0, 0]);
    govde.ayar('#a3140f', M.LENS);
    kutuM(govde, [0, 0.555, -1.03], [0.06, 0.018, 0.008], 0.003, [plakaEgim, 0, 0]); // reflektör
    for (const s of [1, -1]) {
      govde.ayar('#141517', M.PLASTIK);
      silindir(govde, [s * 0.04, 0.73, -0.98], [s * 0.10, 0.735, -0.985], 0.006, 6);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      silindir(govde, [s * 0.10, 0.735, -0.985], [s * 0.13, 0.735, -0.985], 0.011, 8, 0.009);
    }
  }

  // Aynalar (kaporta üstünde), sinyaller aynada
  {
    for (const s of [1, -1]) {
      govde.ayar('#101113', M.PARLAK_SIYAH);
      supur(govde, [[s * 0.27, 0.935, 0.6], [s * 0.30, 0.965, 0.59]], () => [0.009, 0.006, 3], 4);
      kutuM(govde, [s * 0.335, 0.985, 0.582], [0.115, 0.052, 0.055], 0.02, [0, 0, s * 0.1], L >= 2 ? 3 : 2);
      govde.ayar('#55606b', M.KROM);
      kutuM(govde, [s * 0.336, 0.986, 0.553], [0.1, 0.038, 0.004], 0.002, [0, 0, s * 0.1]);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      kutuM(govde, [s * 0.345, 0.972, 0.611], [0.085, 0.008, 0.006], 0.003, [0, 0, s * 0.1]);
    }
  }

  // Gösterge yuvası (TFT; ekranın kendisi ayrı çizim, kaportaya bağlı)
  const GOST_M = [0, 1.032, 0.497], GOST_N = birim([0, 0.47, -0.88]);
  {
    govde.ayar('#0c0d0f', M.PLASTIK);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...GOST_N));
    const e = new THREE.Euler().setFromQuaternion(q);
    kutuM(govde, ekle(GOST_M, GOST_N, -0.019), [0.15, 0.095, 0.03], 0.008, [e.x, e.y, e.z]);
    // destek (kaporta içi)
    govde.ayar('#222428', M.ALU_MAT);
    supur(govde, [ekle(GOST_M, GOST_N, -0.03), [0, 0.96, 0.6]], () => [0.012, 0.006, 3], 4);
  }

  // ============================ 5) ÖN TAKIM (ekseni yerel y) ============================
  const { aksY, elcikYerel } = sporOnTakim(ustY, altY, L, SEG);

  // ============================ 6) SALINCAK (pivot yerel) ============================
  const pv = (p) => [p[0] - PIVOT[0], p[1] - PIVOT[1], p[2] - PIVOT[2]];
  {
    const y = salY;
    y.ayar(ALU_R, M.ALU_MAT);
    for (const s of [1, -1]) {
      const yol = yumusakYol([[s * 0.128, 0.43, -0.15], [s * 0.134, 0.405, -0.38], [s * 0.13, 0.33, -0.70]], [5, 8, 12][L]).map(pv);
      supur(y, yol, (t) => [kar(0.026, 0.02, t), kar(0.058, 0.036, t), 4], SEG, { yukari: [0, 1, 0] });
      // zincir gergisi (aks ucu)
      y.ayar('#1c1d20', M.ALU_MAT);
      y.yKutu(...pv([s * 0.131, R_ARKA, ARKA_AKS + 0.012]), 0.03, 0.045, 0.07, 0.008, 2);
      y.ayar('#c4c8cd', M.ALU);
      silindir(y, pv([s * 0.146, R_ARKA, ARKA_AKS]), pv([s * 0.156, R_ARKA, ARKA_AKS]), 0.016, 8);
      y.ayar(ALU_R, M.ALU_MAT);
    }
    silindir(y, pv([-0.15, 0.43, -0.15]), pv([0.15, 0.43, -0.15]), 0.04, SEG + 2);
    y.yKutu(...pv([0, 0.40, -0.31]), 0.24, 0.045, 0.06, 0.015, 2); // ön köprü
    // zincir (sol, x = 0.092): ön dişli (gövdede) ile arka dişli arası üst ve alt kollar
    if (L >= 1) {
      const xz = 0.092, onD = [0.40, -0.07], rOn = 0.042, arD = [R_ARKA, ARKA_AKS], rAr = 0.103;
      const dz = arD[1] - onD[1], dy = arD[0] - onD[0], Ld = Math.hypot(dz, dy), u = [dy / Ld, dz / Ld];
      const nrm = [-u[1], u[0]]; // dik (y, z)
      const zincirKol = (s) => {
        const a = [onD[0] + nrm[0] * s * rOn, onD[1] + nrm[1] * s * rOn], b = [arD[0] + nrm[0] * s * rAr, arD[1] + nrm[1] * s * rAr];
        const n = L >= 2 ? 40 : 16;
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n;
          y.ayar(i % 2 ? '#3c3e42' : '#222326', M.ALU_MAT);
          const p0 = [xz, kar(a[0], b[0], t0), kar(a[1], b[1], t0)], p1 = [xz, kar(a[0], b[0], t1), kar(a[1], b[1], t1)];
          supur(y, [pv(p0), pv(p1)], () => [0.008, 0.0065, 4], 4, { yukari: [0, nrm[0] * s, nrm[1] * s], kapak: false });
        }
      };
      zincirKol(1); zincirKol(-1);
    }
    // arka kaliper (sağ, salıncağın altında) ve tork kolu
    y.ayar('#26282c', M.KALIPER);
    y.yKutu(...pv([-0.082, R_ARKA - 0.1, ARKA_AKS + 0.035]), 0.04, 0.05, 0.075, 0.012, 2);
    y.ayar('#1c1d20', M.ALU_MAT);
    supur(y, [pv([-0.09, R_ARKA - 0.08, ARKA_AKS + 0.06]), pv([-0.12, 0.36, -0.42])], () => [0.006, 0.012, 3], 4);
    // karbon arka çamurluk (teker önü ve üstü)
    y.ayar(KARBON_R, KARBON_M);
    const nA = [5, 8, 12][L];
    for (let i = 0; i < nA; i++) {
      const a0 = kar(0.55, 1.95, i / nA), a1 = kar(0.55, 1.95, (i + 1) / nA), rr = R_ARKA + 0.024, w = 0.105;
      const p = (a, x) => pv([x, R_ARKA + rr * Math.sin(a), ARKA_AKS + rr * Math.cos(a)]);
      const n0 = [0, Math.sin(a0), Math.cos(a0)], n1 = [0, Math.sin(a1), Math.cos(a1)];
      dortlu(y, p(a0, -w), p(a1, -w), p(a1, w), p(a0, w), n0, n1, n1, n0);
      const t0 = [-n0[0], -n0[1], -n0[2]], t1 = [-n1[0], -n1[1], -n1[2]];
      const q = (a, x) => { const pp = p(a, x); const nn = [0, Math.sin(a), Math.cos(a)]; return [pp[0], pp[1] - nn[1] * 0.003, pp[2] - nn[2] * 0.003]; };
      dortlu(y, q(a0, -w), q(a1, -w), q(a1, w), q(a0, w), t0, t1, t1, t0);
    }
  }
  // ön dişli (gövdede, sol) — zincirin ön ucu
  {
    govde.ayar('#2a2c30', M.ALU_MAT);
    silindir(govde, [0.086, 0.40, -0.07], [0.098, 0.40, -0.07], 0.045, SEG + 4);
  }

  // ============================ 7) YAN SEHPA (sol) ============================
  const sehpaPivot = [0.13, 0.285, -0.06];
  const sehpaY = new Yigin(); sehpaY.ince = L >= 2;
  {
    sehpaY.ayar('#1a1b1e', M.ALU_MAT);
    supur(sehpaY, [[0, 0, 0], [0, -0.27, 0]], (t) => [kar(0.011, 0.008, t), kar(0.011, 0.008, t), 2], 6);
    sehpaY.yKutu(0, -0.275, 0.012, 0.03, 0.01, 0.05, 0.004, 1);
  }

  // ============================ 8) TEKERLER ============================
  const onTekerY = tekerYigini(L, { R: R_ON, tac: TAC_ON, lastikEn: 0.122, jantEn: 0.089, on: true });
  const arkaTekerY = tekerYigini(L, { R: R_ARKA, tac: TAC_ARKA, lastikEn: 0.192, jantEn: 0.152, on: false });

  // ============================ 9) BİRLEŞTİRME VE HAREKET (ortak) ============================
  return motorBirlestir({
    ad: 'motor', sec, bilgi, mobil, sade, L, plakaYazi, mal: { lamba, boyaM, ayrM, camM },
    yigin: { boya, govde, ustY, altY, salY, onTekerY, arkaTekerY, sehpaY, camKose },
    olc: {
      onAks: ON_AKS, arkaAks: ARKA_AKS, rOn: R_ON, rArka: R_ARKA, rOrt: R_ORT, tirnak: TIRNAK, dirO: DIR_O, pivot: PIVOT, aksY, catalOfs: CATAL_OFS,
      tac: (TAC_ON + TAC_ARKA) / 2, goz: GOZ, sehpaPivot, sehpaAcik: [0.17, -0.221, 0.03], sehpaBoy: 0.28,
      plakaMerkez, plakaEgim, plakaBoyut: [0.18, 0.13], gostM: GOST_M, gostN: GOST_N, gostEbeveyn: 'govde',
      catalSinir: [-0.05, 0.115], salSinir: [-0.12, 0.18],
    },
    farNoktalari, stopNoktalari, elcikYerel, surusVarsayilan: MOTOR_SURUS,
  });
}

// =============================================================================================
// Spor ön takımı (Süper Sport, Hiper Sport): ters altın çatal, maşalar, elcik gidonlar, manetler, radyal kaliperler,
// fren hortumları, karbon çamurluk. ustY: dönen üst (ön takım yerelinde), altY: çatal altı (yaylanan). Ölçüler
// modül sabitleri (aks, tırnak, çatal ofseti) ile aynı.
// =============================================================================================
export function sporOnTakim(ustY, altY, L, SEG, { kaliperRenk = KIRMIZI, diskR = 0.16, elcikUc = [0.345, 0.886, 0.37] } = {}) {
  // ön takım çerçevesi: başlangıç DIR_O, yerel y = direksiyon ekseni, yerel z = N_EKSEN
  const dirMat = new THREE.Matrix4().compose(new THREE.Vector3(...DIR_O), new THREE.Quaternion().setFromEuler(new THREE.Euler(-TIRNAK, 0, 0)), new THREE.Vector3(1, 1, 1));
  const dirTers = dirMat.clone().invert();
  const aksY = -0.62; // eksen boyunca aks (yerel)
  const tp = (x, t, oz = CATAL_OFS) => [x, aksY + t, oz]; // çatal borusu ekseninde nokta (yerel), t: akstan uzaklık
  // üst: dış borular, maşalar, sele bağlantıları, gidon, elcikler, manetler
  const elcikYerel = [];
  {
    const y = ustY;
    y.ayar(ALTIN, M.SATEN);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.34), tp(s * CATAL_X, 0.745), 0.0285, SEG + 4);
    y.ayar('#d4b360', M.ALU);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.745), tp(s * CATAL_X, 0.768), 0.02, SEG + 2);
    y.ayar(KIRMIZI, M.ALU);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.768), tp(s * CATAL_X, 0.776), 0.011, 8);
    // alt ve üst maşa (alüminyum)
    y.ayar('#2a2c30', M.ALU_MAT);
    y.yKutu(0, aksY + 0.55, -0.005, 0.30, 0.035, 0.085, 0.015, 2);
    y.ayar('#8d9298', M.ALU);
    y.yKutu(0, aksY + 0.70, -0.005, 0.29, 0.028, 0.08, 0.012, 2);
    y.ayar('#1b1c1f', M.SIYAH);
    silindir(y, [0, aksY + 0.714, 0], [0, aksY + 0.728, 0], 0.02, 8); // mil somunu
    // gidon (elcik bağlantıları borulara, çubuk dışa-geriye-aşağı)
    for (const s of [1, -1]) {
      const taban = tp(s * CATAL_X, 0.66);
      // gövde koordinatında istenen elcik ucu → yerel
      const uc = new THREE.Vector3(s * elcikUc[0], elcikUc[1], elcikUc[2]).applyMatrix4(dirTers), uc2 = [uc.x, uc.y, uc.z];
      const ic2 = [kar(taban[0], uc2[0], 0.4), kar(taban[1], uc2[1], 0.4), kar(taban[2], uc2[2], 0.4)];
      y.ayar('#1e1f22', M.ALU_MAT);
      kutuM(y, taban, [0.05, 0.035, 0.05], 0.01, [0, 0, 0]); // kelepçe
      y.ayar('#9ca1a7', M.ALU);
      silindir(y, taban, uc2, 0.011, SEG);
      // elcik (lastik), uç ağırlığı
      const dir = birim(fark(uc2, ic2));
      y.ayar('#151618', M.DOKULU);
      silindir(y, ic2, ekle(ic2, dir, 0.125), 0.0175, SEG + 2);
      y.ayar('#c9ccd1', M.ALU);
      silindir(y, ekle(ic2, dir, 0.128), ekle(ic2, dir, 0.148), 0.016, SEG);
      elcikYerel.push(Object.assign(ekle(ic2, dir, 0.065), { eksen: dir })); // eksen: elciğin dış ucuna doğru (sürücünün eli buna göre döner)
      // şalter kutusu
      y.ayar('#131416', M.PLASTIK);
      kutuM(y, ekle(ic2, dir, -0.02), [0.05, 0.05, 0.055], 0.012, [0, 0, 0]);
      // manet (fren sağda, debriyaj solda): elciğin önünde ince kol
      const on = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(dirTers));
      const onY = birim([on.x, on.y, on.z]);
      y.ayar('#b9bdc2', M.ALU);
      supur(y, [ekle(ic2, onY, 0.035), ekle(ekle(ic2, onY, 0.055), dir, 0.06), ekle(ekle(ic2, onY, 0.045), dir, 0.135)], () => [0.008, 0.004, 3], 4);
      if (s < 0) { // fren merkez silindiri ve hazne
        y.ayar('#1a1b1e', M.ALU_MAT);
        silindir(y, ekle(ekle(ic2, onY, 0.028), dir, -0.05), ekle(ekle(ic2, onY, 0.028), dir, -0.012), 0.011, 6);
        kutuM(y, ekle(ekle(ic2, onY, 0.015), [0, 1, 0], 0.05), [0.035, 0.045, 0.035], 0.01, [0, 0, 0]);
      }
    }
  }
  // alt: iç borular (DLC), aks ayakları, kaliperler, fren hortumları, karbon çamurluk
  {
    const y = altY;
    y.ayar('#2a2722', M.SATEN);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.07), tp(s * CATAL_X, 0.43), 0.0215, SEG + 2);
    for (const s of [1, -1]) {
      y.ayar('#1c1d20', M.ALU_MAT);
      y.yKutu(s * CATAL_X, aksY + 0.04, CATAL_OFS - 0.004, 0.05, 0.17, 0.062, 0.016, 2);
      y.ayar('#c4c8cd', M.ALU);
      silindir(y, [s * (CATAL_X + 0.024), aksY, CATAL_OFS], [s * (CATAL_X + 0.03), aksY, CATAL_OFS], 0.016, 8);
      // radyal kaliper: diskin arka kenarında (teker düzleminde ~195°)
      const a = (195 * Math.PI) / 180, r = diskR - 0.021;
      // teker düzlemi yerel: aks çevresinde, gövdenin z/y'si yerelde döndürülmüş; açı gövde düzleminde ölçülür
      const gC = new THREE.Vector3(s * 0.085, R_ON + r * Math.sin(a), ON_AKS + r * Math.cos(a)).applyMatrix4(dirTers);
      const tg = [0, Math.cos(a), -Math.sin(a)]; // teğet (gövde)
      const tgY = new THREE.Vector3(...tg).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(dirTers));
      const gq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tgY);
      const ge = new THREE.Euler().setFromQuaternion(gq);
      y.ayar(kaliperRenk, M.KALIPER);
      kutuM(y, [gC.x, gC.y, gC.z], [0.046, 0.118, 0.05], 0.014, [ge.x, ge.y, ge.z], L >= 2 ? 3 : 2);
      y.ayar('#e8e8e8', M.KALIPER);
      kutuM(y, [gC.x + s * 0.0235, gC.y, gC.z], [0.002, 0.05, 0.016], 0.001, [ge.x, ge.y, ge.z]);
      // bağlantı kulağı (kaliperden çatal ayağına)
      y.ayar('#1c1d20', M.ALU_MAT);
      supur(y, [[gC.x, gC.y, gC.z], tp(s * CATAL_X, 0.05, CATAL_OFS - 0.02)], () => [0.008, 0.012, 3], 4);
      // fren hortumu (kaliperden yukarı, maşaya)
      y.ayar('#121315', M.SIYAH);
      supur(y, yumusakYol([[gC.x, gC.y + 0.05, gC.z - 0.01], tp(s * (CATAL_X - 0.035), 0.2, -0.03), tp(s * (CATAL_X - 0.04), 0.42, -0.035)], 8), () => [0.005, 0.005, 2], 5, { kapak: false });
    }
  }
  // karbon çamurluk (teker üstünde yay)
  {
    const y = altY;
    y.ayar(KARBON_R, KARBON_M);
    const nA = [6, 9, 14][L], nX = 4;
    const nok = [];
    for (let i = 0; i <= nA; i++) {
      const a = kar(0.62, 2.45, i / nA); // gövde düzleminde açı (öne 0)
      const sat = [];
      for (let j = 0; j <= nX; j++) {
        const u = -1 + (2 * j) / nX, rr = R_ON + 0.028 + 0.012 * (1 - u * u);
        const x = u * 0.066;
        const g = new THREE.Vector3(x, R_ON + rr * Math.sin(a), ON_AKS + rr * Math.cos(a)).applyMatrix4(dirTers);
        const gn = new THREE.Vector3(x * 2.5, Math.sin(a), Math.cos(a)).normalize().applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(dirTers));
        sat.push([[g.x, g.y, g.z], [gn.x, gn.y, gn.z]]);
      }
      nok.push(sat);
    }
    for (let i = 0; i < nA; i++) for (let j = 0; j < nX; j++) {
      const [a, na] = nok[i][j], [b, nb] = nok[i + 1][j], [c, nc] = nok[i + 1][j + 1], [d, nd] = nok[i][j + 1];
      dortlu(y, a, b, c, d, na, nb, nc, nd);
      const t = (n) => [-n[0], -n[1], -n[2]], q = (p, n) => [p[0] - n[0] * 0.003, p[1] - n[1] * 0.003, p[2] - n[2] * 0.003];
      dortlu(y, q(a, na), q(b, nb), q(c, nc), q(d, nd), t(na), t(nb), t(nc), t(nd));
    }
  }

  return { dirMat, dirTers, aksY, elcikYerel };
}

// =============================================================================================
// Ortak malzemeler: boya (gölgelendiricide keskin iki renk: kanal özniteliği > 0 → parlak siyah), ayrıntı, cam
// =============================================================================================
export function motorMalzemeleri(renk, sade, mobil, { siyah = [0.014, 0.015, 0.017], parlak = true } = {}) {
  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.6, 1.0) }; // gündüz ışığı (LED), ekran
  // parlak: vernikli boya (kaporta); değilse mat plastik (arazi motosikleti)
  const boyaM = !parlak ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.0, roughness: 0.48 })
    : sade && mobil
      ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.25, roughness: 0.34 })
      : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.22, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.05 });
  boyaM.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nvarying float vDesen;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDesen = kanal - 1.0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDesen;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float fw = max(fwidth(vDesen) * 0.8, 1e-5);
        float siyah = smoothstep(-fw, fw, vDesen);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${siyah.join(', ')}), siyah);
      }`);
  };
  boyaM.customProgramCacheKey = () => `agrida-motor-boya-v2-${siyah.join('-')}`;
  boyaM.userData.outlineParameters = { visible: false };
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.03, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
  camM.userData.outlineParameters = { visible: false };
  camM.onBeforeCompile = yerYansimasi;
  camM.customProgramCacheKey = () => 'agrida-motor-cam-v1';

  return { lamba, uSabit, boyaM, ayrM, camM };
}

// =============================================================================================
// Ortak birleştirme ve hareket (bütün motosikletler): çizimler, ön takım (tırnak ekseni), çatal altı, salıncak, yan
// sehpa, plaka, gösterge; viraja yatış, ön takım açısı, süspansiyon, durunca ayak, park duruşu; araç arayüzü
// =============================================================================================
export function motorBirlestir(p) {
  const { ad, sec, bilgi, mobil, sade, L, mal, yigin, olc, farNoktalari, stopNoktalari, elcikYerel } = p;
  let plakaYazi = p.plakaYazi;
  const { lamba, boyaM, ayrM, camM } = mal;
  const { boya, govde, ustY, altY, salY, onTekerY, arkaTekerY, sehpaY, camKose, ustBoya = null } = yigin;
  const ON_AKS = olc.onAks, ARKA_AKS = olc.arkaAks, R_ON = olc.rOn, R_ARKA = olc.rArka, R_ORT = olc.rOrt, TIRNAK = olc.tirnak;
  const DIR_O = olc.dirO, PIVOT = olc.pivot, aksY = olc.aksY, CATAL_OFS = olc.catalOfs, GOZ = olc.goz;
  const SAL_L = Math.hypot(PIVOT[1] - R_ARKA, PIVOT[2] - ARKA_AKS);
  const sehpaPivot = olc.sehpaPivot, plakaMerkez = olc.plakaMerkez, plakaEgim = olc.plakaEgim;
  const pv = (q) => [q[0] - PIVOT[0], q[1] - PIVOT[1], q[2] - PIVOT[2]];
  const dirMat = new THREE.Matrix4().compose(new THREE.Vector3(...DIR_O), new THREE.Quaternion().setFromEuler(new THREE.Euler(-TIRNAK, 0, 0)), new THREE.Vector3(1, 1, 1));
  const grup = new THREE.Group();
  grup.name = ad;
  const yatGrup = new THREE.Group(); yatGrup.name = `${ad}_yatis`;
  grup.add(yatGrup);
  let onTeker = null, arkaTeker = null;
  // ============================ 9) ÇİZİMLER VE HİYERARŞİ ============================
  const tekerler = [], onlar = [];
  const vekilGeo = new THREE.BufferGeometry();
  const vekilOn = new THREE.Mesh(vekilGeo, ayrM), vekilArka = new THREE.Mesh(vekilGeo, ayrM);
  vekilOn.visible = vekilArka.visible = false;
  grup.add(vekilOn, vekilArka);
  tekerler.push(vekilOn, vekilArka);

  if (sade && ustBoya && !ustBoya.bos) boya.ekle(ustBoya, dirMat); // sade: ön takımın boyalı parçaları gövdeye
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM);
  boyaMesh.name = `${ad}_boya`; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const camGeo = (() => {
    const P = new Float32Array(camKose.length * 3), N = new Float32Array(camKose.length * 3), Cc = new Float32Array(camKose.length * 4);
    camKose.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    g.computeBoundingSphere();
    return g;
  })();
  const camMesh = new THREE.Mesh(camGeo, camM);
  camMesh.name = `${ad}_cam`; camMesh.renderOrder = 2; camMesh.castShadow = false;

  // ön takım grupları
  const dirKok = new THREE.Group(); dirKok.name = `${ad}_on_takim`;
  dirKok.position.set(...DIR_O); dirKok.rotation.set(-TIRNAK, 0, 0);
  const dirGrup = new THREE.Group(); dirKok.add(dirGrup);
  const catalAlt = new THREE.Group(); dirGrup.add(catalAlt);
  const onTekerG = new THREE.Group(); onTekerG.position.set(0, aksY, CATAL_OFS); catalAlt.add(onTekerG);
  const salincak = new THREE.Group(); salincak.name = `${ad}_salincak`; salincak.position.set(...PIVOT);
  const arkaTekerG = new THREE.Group(); arkaTekerG.position.set(...pv([0, R_ARKA, ARKA_AKS])); salincak.add(arkaTekerG);
  const sehpa = new THREE.Group(); sehpa.position.set(...sehpaPivot);
  const elcikler = elcikYerel.map((p) => { const o = new THREE.Object3D(); o.position.set(...p); o.userData.eksen = new THREE.Vector3(...p.eksen); dirGrup.add(o); return o; }); // [sol, sağ]

  let gosterge = null, plakaMesh = null;
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0], [camM, 2.0]];
  if (sade) {
    // tek ayrıntı çizimi: ön takım, teker ve salıncak gövdeye taşınır (park duruşu)
    const top = new Yigin();
    top.ekle(govde);
    const mDir = dirMat.clone();
    top.ekle(ustY, mDir); top.ekle(altY, mDir);
    top.ekle(onTekerY, new THREE.Matrix4().makeTranslation(0, R_ON, ON_AKS));
    top.ekle(arkaTekerY, new THREE.Matrix4().makeTranslation(0, R_ARKA, ARKA_AKS));
    top.ekle(salY, new THREE.Matrix4().makeTranslation(...PIVOT));
    const ayrMesh = new THREE.Mesh(top.geometri(), ayrM);
    ayrMesh.name = `${ad}_ayrinti`; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
    yatGrup.add(boyaMesh, ayrMesh, camMesh, sehpa);
    const sehpaMesh = new THREE.Mesh(sehpaY.geometri(), ayrM); sehpa.add(sehpaMesh);
  } else {
    const govdeMesh = new THREE.Mesh(govde.geometri(), ayrM);
    govdeMesh.name = `${ad}_ayrinti`; govdeMesh.castShadow = true; govdeMesh.receiveShadow = true;
    const ustMesh = new THREE.Mesh(ustY.geometri(), ayrM); ustMesh.name = `${ad}_gidon`; ustMesh.castShadow = !mobil;
    const altMesh = new THREE.Mesh(altY.geometri(), ayrM); altMesh.name = `${ad}_catal`; altMesh.castShadow = !mobil;
    const salMesh = new THREE.Mesh(salY.geometri(), ayrM); salMesh.name = `${ad}_salincak`; salMesh.castShadow = !mobil;
    const onT = new THREE.Mesh(onTekerY.geometri(), ayrM); onT.name = `${ad}_on_teker`; onT.castShadow = true;
    const arT = new THREE.Mesh(arkaTekerY.geometri(), ayrM); arT.name = `${ad}_arka_teker`; arT.castShadow = true;
    dirGrup.add(ustMesh); catalAlt.add(altMesh); onTekerG.add(onT);
    if (ustBoya && !ustBoya.bos) { const ub = new THREE.Mesh(ustBoya.geometri(), boyaM); ub.name = `${ad}_on_boya`; ub.castShadow = !mobil; dirGrup.add(ub); }
    salincak.add(salMesh); arkaTekerG.add(arT);
    const sehpaMesh = new THREE.Mesh(sehpaY.geometri(), ayrM); sehpaMesh.castShadow = !mobil; sehpa.add(sehpaMesh);
    yatGrup.add(boyaMesh, govdeMesh, camMesh, dirKok, salincak, sehpa);
    // plaka
    const pg = new THREE.PlaneGeometry(...olc.plakaBoyut);
    pg.rotateY(Math.PI); pg.rotateX(plakaEgim); // arkaya bakar, üstü geriye yatık
    pg.translate(plakaMerkez[0], plakaMerkez[1], plakaMerkez[2] - 0.008);
    plakaMesh = new THREE.Mesh(pg, motorPlakaMalz(plakaYazi)); plakaMesh.name = `${ad}_plaka`;
    yatGrup.add(plakaMesh);
    // TFT gösterge
    gosterge = gostergeKur(L);
    gosterge.mesh.position.set(...olc.gostM);
    { const zx = new THREE.Vector3(...olc.gostN), xx = new THREE.Vector3(0, 1, 0).cross(zx).normalize(), yx = zx.clone().cross(xx);
      gosterge.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, yx, zx)); }
    if (olc.gostEbeveyn === 'dir') { gosterge.mesh.applyMatrix4(dirMat.clone().invert()); dirGrup.add(gosterge.mesh); }
    else yatGrup.add(gosterge.mesh);
    onTeker = onT; arkaTeker = arT;
  }
  ortamBagla(boyaMesh, ortamListe);

  // ============================ 10) DURUŞ VE HAREKET ============================
  let surucu = null; // sürücü (motor-surucu.js) — sonradan bağlanır: model.surucuBagla(s)
  const durum = { yatis: 0, dir: 0, on: 0, arka: 0, dalis: 0, surulmeyen: 99, park: null, sehpa: 0, sehpaHedef: 0 };
  let dyOn = 0, dyArka = 0;
  const sehpaAcikYon = new THREE.Vector3(...olc.sehpaAcik).normalize();
  const sehpaKapaliYon = new THREE.Vector3(0.02, 0.22, -0.97).normalize();
  const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(0, -1, 0);
  function sehpaAyarla(t) {
    _q1.setFromUnitVectors(_a, sehpaKapaliYon); _q2.setFromUnitVectors(_a, sehpaAcikYon);
    sehpa.quaternion.slerpQuaternions(_q1, _q2, t);
  }
  // yatış: gövde lastik tacının merkezi etrafında döner (taç yere oturur)
  const TAC = olc.tac;
  function yatisUygula(yat, arabaYatis = 0) {
    yatGrup.rotation.z = yat - arabaYatis;
    yatGrup.position.set(TAC * Math.sin(yat), TAC * (1 - Math.cos(yat)), 0);
  }
  function parkDurusu() {
    durum.park = true;
    // sehpa ayağı yere değsin: sola yatış (yaklaşık 12°)
    const ayak = [sehpaPivot[0] + sehpaAcikYon.x * olc.sehpaBoy, sehpaPivot[1] + sehpaAcikYon.y * olc.sehpaBoy];
    let yat = -0.2;
    for (let i = 0; i < 6; i++) { const yy = TAC * (1 - Math.cos(yat)) + ayak[0] * Math.sin(yat) + ayak[1] * Math.cos(yat); yat -= yy / Math.max(0.1, ayak[0]); }
    yatisUygula(yat);
    sehpaAyarla(1);
    dirGrup.rotation.y = sade ? 0 : 0.42; // park: gidon sola kırık
    catalAlt.position.y = 0; salincak.rotation.x = 0;
    surucu?.gizle?.();
  }
  parkDurusu();
  // sürülmüyorsa (guncelle gelmeden birkaç kare çizilirse) park duruşu
  boyaMesh.onBeforeRender = ((onceki) => function (...a) { onceki?.apply(this, a); if (++durum.surulmeyen > 4 && !durum.park) parkDurusu(); })(boyaMesh.onBeforeRender);

  let sonS = null;
  function guncelle(dt, s) {
    sonS = s;
    dt = Math.min(0.05, Math.max(0, dt || 0));
    durum.surulmeyen = 0;
    if (durum.park) { durum.park = false; sehpaAyarla(0); }
    const v = s.hiz ?? 0, av = Math.abs(v), yaw = s.yawHiz ?? 0;
    // yatış: tan = v·ω/g; dururken sol ayak yerde (hafif sola)
    let hedef = -Math.atan((v * yaw) / 9.81);
    hedef = sinir(hedef, -0.93, 0.93);
    const dur = 1 - yumusak(0.5, 2.5, av);
    hedef = hedef * (1 - dur) + -0.055 * dur;
    durum.yatis += (hedef - durum.yatis) * (1 - Math.exp(-dt * 6.5));
    yatisUygula(durum.yatis, s.yatis ?? 0);
    // ön takım: düşükte direksiyon girdisi, hızda kinematik açı
    const geo = Math.atan(((ON_AKS - ARKA_AKS) * yaw) / Math.max(av, 0.6));
    const dirHedef = sinir(kar((s.dir ?? 0) * 1.25, geo, yumusak(1.5, 7, av)), -0.55, 0.55);
    durum.dir += (dirHedef - durum.dir) * (1 - Math.exp(-dt * 12));
    dirGrup.rotation.y = durum.dir;
    // süspansiyon: teker teması + frende dalış, gazda arka çöker
    const ivme = s.ivmeSon ?? 0;
    durum.dalis += (sinir(-ivme * 0.0055, -0.025, 0.055) - durum.dalis) * (1 - Math.exp(-dt * 8));
    catalAlt.position.y = sinir(dyOn / Math.cos(TIRNAK) + durum.dalis, olc.catalSinir[0], olc.catalSinir[1]);
    salincak.rotation.x = Math.asin(sinir((dyArka - durum.dalis * 0.3) / SAL_L, olc.salSinir[0], olc.salSinir[1]));
    // tekerler (vekillerin dönüşü; yarıçap farkı)
    if (onTeker) onTeker.rotation.x = vekilOn.rotation.x * (R_ORT / R_ON);
    if (arkaTeker) arkaTeker.rotation.x = vekilArka.rotation.x * (R_ORT / R_ARKA);
    surucu?.guncelle?.(dt, { s, yatis: durum.yatis, dur, dir: durum.dir, elcikler });
    gosterge?.guncelle(dt);
  }

  // ---- arayüz ----
  const _gv = new THREE.Vector3();
  const arayuz = {
    grup,
    tekerler,
    onlar,
    motosiklet: true,
    tekerNoktalari: sade ? undefined : [[0.02, ON_AKS], [-0.02, ON_AKS], [0.02, ARKA_AKS], [-0.02, ARKA_AKS]],
    tekerYaricap: R_ORT,
    tekerOfsetAyarla: sade ? undefined : (dy) => { dyOn = ((dy[0] ?? 0) + (dy[1] ?? 0)) / 2; dyArka = ((dy[2] ?? 0) + (dy[3] ?? 0)) / 2; },
    farNoktalari,
    stopNoktalari,
    elcikler,
    yatGrup,
    dirGrup,
    GOZ,
    ibreler: gosterge ? { hiz: (k) => gosterge.deger('hiz', k), devir: (r) => gosterge.deger('devir', sonS?.motoRpm ?? r), vites: (v) => gosterge.deger('vites', sonS?.motoVites ?? v) } : undefined,
    kabinGoz(v) {
      v ??= _gv;
      yatGrup.updateWorldMatrix(true, false);
      return v.set(...GOZ).applyMatrix4(yatGrup.matrixWorld);
    },
    icGorunum(acik) { surucu?.icGorunum?.(acik); },
    surucuBagla(s) { surucu = s; if (durum.park) s?.gizle?.(); },
    guncelle,
    surusAyar: { ...(bilgi?.surusAyar ?? p.surusVarsayilan), tekerYaricap: R_ORT, aks: ON_AKS - ARKA_AKS },
    surucuDuzen: p.surucuDuzen,
    sesProfili: p.sesProfili ?? 'sport',
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) {
      if (!plakaMesh) return;
      plakaYazi = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = motorPlakaMalz(plakaYazi);
    },
    lambalar(d) { lamba.guncelle(d); },
    farlar(gece) { lamba.guncelle({ far: gece ? 1 : 0 }); },
  };
  if (!sade && sec.surucu !== false) { surucu = motorSurucuKur(arayuz, { mobil }); surucu.gizle(); }
  return arayuz;
}

// =============================================================================================
// TFT gösterge (CanvasTexture; değer değişince ve en çok 8 kez/sn yeniden çizilir)
// =============================================================================================
export function gostergeKur(L) {
  const W = L >= 2 ? 384 : 256, H = Math.round(W * 0.58);
  const geo = new THREE.PlaneGeometry(0.128, 0.074);
  if (typeof document === 'undefined') {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#111' }));
    return { mesh, deger() {}, guncelle() {} };
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'motor_gosterge';
  const d = { hiz: 0, devir: 1200, vites: 'N' };
  let son = '', bekle = 0;
  function ciz() {
    const s = W / 384;
    x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H);
    // devir çubuğu (üstte yay gibi yükselen bölmeler)
    const n = 30, oran = Math.min(1, Math.max(0, (d.devir - 800) / 13200));
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), bx = 16 * s + i * (W - 32 * s) / n, bw = (W - 32 * s) / n - 2 * s, bh = (10 + 26 * t * t) * s;
      const yan = t <= oran;
      x.fillStyle = yan ? (t > 0.85 ? '#ff3b30' : t > 0.65 ? '#ffb020' : '#e8f1ff') : '#1a2029';
      x.fillRect(bx, 50 * s - bh, bw, bh);
    }
    x.fillStyle = '#7f8a99'; x.font = `600 ${12 * s}px Barlow SC, system-ui, Arial`; x.textAlign = 'left';
    for (let k = 0; k <= 14; k += 2) x.fillText(String(k), 16 * s + (k / 14) * (W - 40 * s), 66 * s);
    // hız
    x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.font = `700 ${78 * s}px Barlow C, system-ui, Arial`;
    x.fillText(String(Math.round(d.hiz)), W * 0.66, H * 0.80);
    x.fillStyle = '#8fa0b4'; x.font = `600 ${15 * s}px Barlow SC, system-ui, Arial`; x.textAlign = 'left';
    x.fillText('km/sa', W * 0.68, H * 0.80);
    // vites
    x.strokeStyle = '#3a4656'; x.lineWidth = 2 * s; x.strokeRect(W * 0.80, H * 0.46, W * 0.15, H * 0.38);
    x.fillStyle = d.vites === 'N' ? '#3ddc84' : '#ffffff'; x.textAlign = 'center'; x.font = `700 ${50 * s}px Barlow C, system-ui, Arial`;
    x.fillText(String(d.vites), W * 0.875, H * 0.80);
    // alt bilgi
    x.fillStyle = '#5d6b7c'; x.font = `600 ${12 * s}px Barlow SC, system-ui, Arial`; x.textAlign = 'left';
    x.fillText('SPOR', 16 * s, H - 10 * s);
    tex.needsUpdate = true;
  }
  ciz();
  return {
    mesh,
    deger(k, v) {
      if (k === 'vites') d.vites = v === -1 || v === 'R' ? 'N' : v === 0 || v == null ? 'N' : v;
      else d[k] = v;
    },
    guncelle(dt) {
      bekle -= dt;
      if (bekle > 0) return;
      const a = `${Math.round(d.hiz)}|${Math.round(d.devir / 250)}|${d.vites}`;
      if (a === son) return;
      son = a; bekle = 0.125; ciz();
    },
  };
}
