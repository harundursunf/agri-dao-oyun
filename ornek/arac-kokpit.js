// Kokpit (markasız, özgün): bütün gerçekçi araçların ortak iç mekânı; sürücü gözünden görünüş gerçek bir kabine benzesin diye:
//  · torpido: ön cam tabanından sürücüye uzanan yumuşak üst (dikişli dudak, buğu yarıkları), altında oyuk süs bandı ve çıtalı
//    havalandırmalar, kabaran alt ped, torpido gözü; uçları kapı döşemesine oturur
//  · gösterge yuvası: direksiyonun üst açıklığından görünecek yükseklik gözden hesaplanır (simit hızı örtmez); kavisli siperlik
//  · göstergeler (arac-ekran.js): dijital ya da ibreli; hız, devir, vites, yakıt gerçek sürüşten; orta ekranda oyunun haritası
//  · orta konsol: düz ya da otomatik vites, el freni kolu ya da düğmesi, bardaklık, kolçak; döner klima düğmeleri ya da panel
//  · ön kapı döşemeleri: katmanlı (yumuşak üst, süs çıtası, kumaş/deri panel, içe kabaran kolçak, cep, hoparlör), cam düğmeleri
//  · koltuklar: yanakları kabaran, dikişli, ayrı ya da tümleşik başlıklı; emniyet kemeri ve tokası
//  · iç dikiz aynası, güneşlikler, tavan konsolu, pedallar, halı
// Kullanım (araç dosyasında, aracIciKur'dan önce; çoğu araç arac-ic-kur.js üstünden çağırır):
//   const kok = kokpitKur({ ic, grup, korunan, mobil, az, cfg });
//   kok.direksiyonuGiydir(icSon.direksiyon);
// cfg: goz [ex, ey, ez], yTaban, zCamAlt (ön cam tabanı z), camTabanY(x) (ön cam tabanında kaporta y), duvarX(z, y) (kabin iç
//   duvarı yarı genişliği; belin üstünde cam), yBel(z), zKapiArka (B direği), zZeminArka, yTavan, zOnCamUst, direksiyonR,
//   direksiyonIleri, direksiyonAsagi, kolonEgim, maxKmh, maxRpm, torpidoAsagi, torpidoDerin, onCamY(z), uL (lamba kanalları),
//   ekran { gW, gH, gY, oW, oH, oX, oY, oZ, oDon, siperlikYok }, aynaYok, koltukX [sürücü, yolcu], koltukYok, konsolYok, kapiYok,
//   tema { vurgu, ortam, dikis, koltukYan, koltukOrta, desen, tavan, torpido, kumas, duzTaban, surusKipi, ekranVurgu,
//     stil: 'modern' | 'klasik' | 'ticari', gosterge: 'dijital' | 'analog', kadran, orta: 'genis' | 'tablet', vites: 'oto' | 'manuel',
//     elFreni: 'dugme' | 'kol', baslik: 'tumlesik' | 'ayri', sus: [renk, malzeme, aMalz], susKapi }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import * as THREE from './lib/three.module.js';
import { M, K, izgaraNormal, hucreYaz } from './arac-ortak.js';
import { gercekciDireksiyonGeometrisi, MALZ } from './arac-ic.js';
import { ekranKur } from './arac-ekran.js';

const smax = (a, b, k) => k * Math.log(Math.exp(a / k) + Math.exp(b / k));
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tekdüze Catmull-Rom: noktalar arası her parçaya n örnek → [{ p: [z, y], seg }]
function yumusakYol(nok, n) {
  const out = [];
  for (let i = 0; i < nok.length - 1; i++) {
    const p0 = nok[Math.max(0, i - 1)], p1 = nok[i], p2 = nok[i + 1], p3 = nok[Math.min(nok.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ p: [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])], seg: i });
    }
  }
  out.push({ p: [...nok[nok.length - 1]], seg: nok.length - 2 });
  return out;
}

// Yumuşak normalli yüzey: satir × sutun nokta (fn(r, c) → [x, y, z]); kapali: sütunlar halka (yüz dışa bakar); açık yüzeyde bak:
// yüzün döndüğü nokta. boya(r, c) her hücreden önce çağrılır; mat isteğe bağlı dönüşüm; uc: halka uçlarını kapat ('son': yalnız son ucu); iki: iki yüzlü.
export function yuzeyOr(ic, satir, sutun, fn, { kapali = false, bak = null, icbukey = false, boya = null, mat = null, uc = false, iki = false } = {}) {
  const P = [], v = new THREE.Vector3(), nc = kapali ? sutun : sutun - 1;
  for (let r = 0; r < satir; r++) for (let c = 0; c < sutun; c++) { const q = fn(r, c); if (mat) { v.set(q[0], q[1], q[2]).applyMatrix4(mat); P.push([v.x, v.y, v.z]); } else P.push(q); }
  const N = P.map(() => [0, 0, 0]), ix = (r, c) => r * sutun + (kapali ? (c + sutun) % sutun : c), orta = [];
  for (let r = 0; r < satir; r++) { const m = [0, 0, 0]; for (let c = 0; c < sutun; c++) for (let k = 0; k < 3; k++) m[k] += P[ix(r, c)][k] / sutun; orta.push(m); }
  let yon = 0;
  const ekle = (a, b, c, r) => {
    const A = P[a], B = P[b], C = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i][k] += n[k];
    const q = kapali ? orta[r] : bak; // kapalı: eksenden dışa; açık: bak noktasına doğru
    if (q) yon += (n[0] * (q[0] - A[0]) + n[1] * (q[1] - A[1]) + n[2] * (q[2] - A[2])) * (kapali ? -1 : 1);
  };
  for (let r = 0; r < satir - 1; r++) for (let c = 0; c < nc; c++) { const a = ix(r, c), b = ix(r, c + 1), d = ix(r + 1, c), e = ix(r + 1, c + 1); ekle(a, b, e, r); ekle(a, e, d, r); }
  const ters = (yon < 0) !== icbukey;
  for (const n of N) { const L = (Math.hypot(...n) || 1) * (ters ? -1 : 1); n[0] /= L; n[1] /= L; n[2] /= L; }
  const e_ = (n) => [-n[0], -n[1], -n[2]];
  const yaz = (a, b, c) => {
    if (ters) ic.ucgen(P[a], P[c], P[b], N[a], N[c], N[b]); else ic.ucgen(P[a], P[b], P[c], N[a], N[b], N[c]);
    if (iki) { if (ters) ic.ucgen(P[a], P[b], P[c], e_(N[a]), e_(N[b]), e_(N[c])); else ic.ucgen(P[a], P[c], P[b], e_(N[a]), e_(N[c]), e_(N[b])); }
  };
  for (let r = 0; r < satir - 1; r++) for (let c = 0; c < nc; c++) { boya?.(r, c); const a = ix(r, c), b = ix(r, c + 1), d = ix(r + 1, c), e = ix(r + 1, c + 1); yaz(a, b, e); yaz(a, e, d); }
  if (uc) for (const r of uc === 'son' ? [satir - 1] : [0, satir - 1]) { // uç kapakları (halka kesitli parçalarda)
    const m = orta[r], q = orta[r === 0 ? 1 : satir - 2], n = [m[0] - q[0], m[1] - q[1], m[2] - q[2]], L = Math.hypot(...n) || 1; n[0] /= L; n[1] /= L; n[2] /= L;
    boya?.(Math.min(r, satir - 2), 0);
    for (let c = 0; c < sutun; c++) {
      const a = P[ix(r, c)], b = P[ix(r, c + 1)], ux = a[0] - m[0], uy = a[1] - m[1], uz = a[2] - m[2], vx = b[0] - m[0], vy = b[1] - m[1], vz = b[2] - m[2];
      const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      if (d < 0) ic.ucgen(m, b, a, n); else ic.ucgen(m, a, b, n);
    }
  }
}

// Sürücüye bakan düzlem tabanı: n (sürücüye doğru), u (sürücünün gözünde sağa), v (yukarı)
// yatay / dikey: göze doğru dönmenin oranı (0: düz arkaya bakar, 1: tam göze)
export function ekranTabani(merkez, goz, yatay = 1, dikey = 1) {
  const d = new THREE.Vector3().subVectors(goz, merkez).normalize();
  const n = new THREE.Vector3(d.x * yatay, d.y * dikey, d.z).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  return { n, u, v };
}
const tabanMatris = (c, t, geri = 0) => new THREE.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(c.clone().addScaledVector(t.n, -geri));

// ---------------------------------------------------------------------------------------------
// Koltuk: oturak ve sırtlık kapalı kesitlerden örülür; ön yüzde yanaklar kabarır, orta bölüm ayrı kumaş, aralarında dikiş oluğu
// ---------------------------------------------------------------------------------------------
export function koltukKur(ic, { x, yT, zS, az = false, renk, orta, desen, dikis, vurgu, baslik = 'ayri', genis = 0.50, sirtBoy = 0.62, oturakBoy = 0.52, yanak = 1, egim = -0.22, yukselti = 0.06, ray = true, ortaMalz = null }) {
  const ON = az ? [-1, -0.8, -0.6, 0, 0.6, 0.8, 1] : [-1, -0.94, -0.84, -0.74, -0.633, -0.625, -0.617, -0.42, -0.21, 0, 0.21, 0.42, 0.617, 0.625, 0.633, 0.74, 0.84, 0.94, 1];
  const ARKA = az ? [0.7, -0.7] : [0.96, 0.7, 0.25, -0.25, -0.7, -0.96], n = ON.length + ARKA.length;
  const kabar = (u) => yum(0.58, 0.86, Math.abs(u)) * (1 - 0.45 * yum(0.9, 1, Math.abs(u)));
  const oluk = (u) => (Math.abs(Math.abs(u) - 0.625) < 0.012 ? 1 : 0);
  const yO = yT + yukselti, boya = (c) => {
    if (c < ON.length - 1) { const u = (ON[c] + ON[c + 1]) / 2, a = Math.abs(u); if (Math.abs(a - 0.625) < 0.021 && !az) ic.ayar(dikis, M.DERI); else if (a < 0.61) ic.ayar(orta, ortaMalz?.[0] ?? M.KUMAS, K.YOK, ortaMalz?.[1]); else ic.ayar(renk, M.DERI); } else ic.ayar(renk, M.DERI);
  };
  // oturak: z boyunca; ön ucu aşağı kıvrılır
  const nz = az ? 4 : 11, B = oturakBoy;
  yuzeyOr(ic, nz, n, (r, c) => {
    const t = r / (nz - 1), uc = Math.pow(Math.abs(2 * t - 1), 7), hw = genis * 0.5 * (0.97 + 0.05 * Math.sin(t * Math.PI)) * (1 - uc * 0.05), z = zS - 0.02 + B * t;
    const ust = yO + 0.135 + 0.022 * t - 0.055 * Math.pow(t, 9) - 0.02 * uc - (az ? 0 : 0.0022 * (0.5 + 0.5 * Math.cos(t * Math.PI * 10)));
    if (c < ON.length) { const u = ON[c]; return [x - u * hw, ust + kabar(u) * 0.052 * yanak * (0.75 + 0.25 * Math.sin(t * Math.PI)) - oluk(u) * 0.006 - 0.018 * Math.cos(u * 1.5) * (1 - t * 0.5) - 0.03 * Math.pow(Math.abs(u), 14), z]; }
    const u = ARKA[c - ON.length]; return [x - u * hw * 0.96, yO + 0.012 + 0.012 * Math.pow(t, 6), z];
  }, { kapali: true, uc: true, boya: (r, c) => boya(c) });
  // sırtlık: yukarı doğru; omuzda daralır
  const kok = new THREE.Matrix4().makeTranslation(x, yO + 0.13, zS + 0.0).multiply(new THREE.Matrix4().makeRotationX(egim)), ny = az ? 5 : 15, S = sirtBoy, tum = baslik === 'tumlesik';
  yuzeyOr(ic, ny, n, (r, c) => {
    const t = r / (ny - 1), y = S * t, uc = Math.pow(t, 10), hw = genis * 0.5 * (0.93 + 0.09 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.62)) * (1 - 0.16 * yum(0.62, 1, t)) * (1 - uc * 0.10);
    const bel = 0.016 * Math.exp(-((t - 0.28) ** 2) / 0.03), kal = 0.115 - 0.03 * t;
    if (c < ON.length) { const u = ON[c]; return [-u * hw, y - 0.03 * uc * Math.abs(u) ** 3, 0.02 + bel * (1 - u * u) + kabar(u) * 0.078 * yanak * (1 - 0.72 * yum(0.55, 0.95, t)) * yum(-0.12, 0.16, t) - oluk(u) * 0.006 - uc * 0.03 - 0.02 * Math.pow(Math.abs(u), 14) - (az ? 0 : 0.0024 * (0.5 + 0.5 * Math.cos(t * Math.PI * 12)))]; }
    const u = ARKA[c - ON.length]; return [-u * hw * 0.95, y - 0.012 * uc, 0.02 - kal * (1 - 0.35 * uc)];
  }, { kapali: true, mat: kok, uc: true, boya: (r, c) => boya(c) });
  // başlık
  const bm = kok.clone().multiply(new THREE.Matrix4().makeTranslation(0, S + (tum ? 0.075 : 0.125), -0.035)), nb = az ? 4 : 9, kb = az ? 8 : 18, bw = tum ? 0.135 : 0.128, bh = tum ? 0.115 : 0.088, bd = 0.052;
  ic.ayar(renk, M.DERI);
  yuzeyOr(ic, nb, kb, (r, c) => {
    const t = -1 + 2 * r / (nb - 1), s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 4.5)), 1 / 3), f = (c / kb) * Math.PI * 2, ex = 0.42, pw = (q) => Math.sign(q) * Math.pow(Math.abs(q), ex);
    return [bw * (0.35 + 0.65 * s) * pw(Math.cos(f)) * (1 - (tum ? 0.14 * t : 0)), bh * t, bd * (0.45 + 0.55 * s) * pw(Math.sin(f)) + (Math.sin(f) > 0 ? 0.008 * (1 - t * t) : 0)];
  }, { kapali: true, mat: bm, uc: true });
  if (!tum) { ic.ayar('#b4b9bf', M.KROM); for (const s of [-1, 1]) { const a = new THREE.Vector3(s * 0.062, S - 0.02, -0.035).applyMatrix4(kok), b = new THREE.Vector3(s * 0.062, S + 0.06, -0.035).applyMatrix4(kok); ic.boru(a.toArray(), b.toArray(), 0.0055, az ? 5 : 8); } }
  else if (!az && vurgu) { ic.ayar(vurgu, M.DERI); ic.yKutu(0, 0, 0, 0.15, 0.006, 0.004, 0.0018, 1, kok.clone().multiply(new THREE.Matrix4().makeTranslation(0, S - 0.028, 0.012))); }
  if (!az) {
    void desen;
    // yan plastik kapak, ayar kolu, raylar
    ic.ayar('#17181a', M.PLASTIK);
    for (const s of [-1, 1]) ic.yKutu(x + s * (genis * 0.5 - 0.004), yO + 0.055, zS + 0.16, 0.024, 0.075, 0.36, 0.01, 2);
    if (ray) for (const s of [-1, 1]) ic.kutu(x + s * 0.17 - 0.016, x + s * 0.17 + 0.016, yT, yO + 0.03, zS - 0.04, zS + 0.46);
  }
  return { kok, S, yO };
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function kokpitKur({ ic, grup, korunan, mobil = false, az = false, cfg }) {
  const [ex, ey, ez] = cfg.goz, goz = new THREE.Vector3(ex, ey, ez), yT = cfg.yTaban, tema = cfg.tema ?? {};
  const stil = tema.stil ?? 'modern', klasik = stil === 'klasik', ticari = stil === 'ticari', duzYuz = klasik || ticari;
  const VURGU = tema.vurgu ?? '#c8141e', ORTAM = tema.ortam ?? null, DIKIS = tema.dikis ?? '#b3121b';
  const TORP = tema.torpido ?? '#2a2b2f', TORP_ORTA = tema.torpidoOrta ?? '#272727', TORP_ALT = tema.torpidoAlt ?? '#242424', SERT = tema.sert ?? '#1e1e1e', HALI = tema.hali ?? '#161616';
  const KUMAS = tema.kumas ?? '#39393a', GUMUS = '#aeb3b9', SUS = tema.sus ?? ['#0a0b0d', M.PARLAK_SIYAH, MALZ.DUZ], SUS_KAPI = tema.susKapi ?? SUS;
  const R = cfg.direksiyonR ?? 0.185, kolon = cfg.kolonEgim ?? 0.40, manuel = tema.vites === 'manuel';
  const sx = ex, sy = ey - (cfg.direksiyonAsagi ?? 0.32), sz = ez + (cfg.direksiyonIleri ?? 0.60);
  const zL = sz + (cfg.torpidoDerin ?? 0.25); // torpido dudağı (sürücüye en yakın üst kenar); dik ön camlı araçta daha yakın
  const yD = ey - (cfg.torpidoAsagi ?? 0.135); // dudak yüksekliği (SUV'da göz torpidodan daha yüksekte)
  const zW = cfg.zCamAlt - 0.03;     // ön cam tabanının hemen altı
  const duvar = (z, y) => Math.max(0.3, cfg.duvarX(z, y));
  const duvarAlt = (z, y) => (cfg.havuz && z > cfg.havuz.z ? Math.min(duvar(z, y), cfg.havuz.x) : duvar(z, y)); // havuz { z, x }: ayak boşluğuna taşan jant havuzunun başladığı z ve iç yanı
  const zKapiArka = cfg.zKapiArka ?? (ez - 0.25);
  const ayar = (r, m, k = K.YOK, mz = null) => ic.ayar(r, m, k, mz);

  // ============================ TORPİDO GÖVDESİ ============================
  // kesit: dikişli üst ped dudaktan taşar, altında süs bandının oturduğu oyuk, sonra kabaran alt ped ve diz bölgesi
  const PROF = (x) => {
    const yw = cfg.camTabanY(x) - 0.012, zo = Math.max(zL + (zW - zL) * 0.45, Math.min(zL + 0.06, zW - 0.012)), yo = Math.min(Math.max(yw, yD + 0.004), cfg.onCamY ? cfg.onCamY(zo) - 0.03 : 9);
    if (duzYuz) return [
      [zW, yw], [zo, yo], [zL + 0.045, yD + 0.003], [zL - 0.004, yD - 0.016], [zL + 0.010, yD - 0.046],
      [zL + 0.016, yD - 0.135], [zL + 0.004, yD - 0.158], [zL + 0.012, yD - 0.245], [zL + 0.075, yD - 0.325], [zL + 0.200, yD - 0.390], [zL + 0.330, yT + 0.10],
    ];
    return [
      [zW, yw], [zo, yo], [zL + 0.05, yD + 0.002], [zL - 0.006, yD - 0.022], [zL + 0.012, yD - 0.050],
      [zL + 0.020, yD - 0.122], [zL + 0.002, yD - 0.150], [zL + 0.014, yD - 0.222], [zL + 0.075, yD - 0.300], [zL + 0.190, yD - 0.375], [zL + 0.330, yT + 0.10],
    ];
  };
  const ns = az ? 2 : 5, nx = az ? 12 : 30;
  const hwTaban = duvar(zW, cfg.camTabanY(0) - 0.05) - 0.01;
  const satirlar = [];
  let ornek0 = null;
  for (let j = 0; j <= nx; j++) {
    const yol = yumusakYol(PROF((-1 + 2 * j / nx) * hwTaban), ns);
    if (j === Math.round(nx / 2)) ornek0 = yol;
    satirlar.push(yol);
  }
  const nr = satirlar[0].length, sutun = nx + 1;
  const pos = new Float32Array(nr * sutun * 3);
  for (let r = 0; r < nr; r++) for (let j = 0; j <= nx; j++) {
    const u = -1 + 2 * j / nx, [z, y] = satirlar[j][r].p, o = (r * sutun + j) * 3;
    pos[o] = u * (duvar(z, y) - 0.004); pos[o + 1] = y; pos[o + 2] = z;
  }
  const hucreler = [];
  for (let r = 0; r < nr - 1; r++) for (let j = 0; j < nx; j++) hucreler.push([r, j]);
  let ters = false;
  { const nT = izgaraNormal(pos, nr, sutun, hucreler, false), o = ((ns * 4 + Math.floor(ns / 2)) * sutun + Math.round(nx / 2)) * 3; if (nT[o + 2] > 0) ters = true; } // dudağın altındaki yüz sürücüye bakar (üst yüz kısa torpidoda güvenilmez)
  const nor = izgaraNormal(pos, nr, sutun, hucreler, ters);
  const dik = Math.round(ns * 3) - 1; // dudağın hemen üstündeki satır: dikiş
  for (const [r, j] of hucreler) {
    const seg = satirlar[j][r].seg;
    if (seg <= 2) ayar(TORP, tema.torpidoDeri ? M.DERI : M.YUMUSAK); else if (seg <= 4) ayar(TORP_ORTA, M.YUMUSAK); else if (seg <= 7) ayar(TORP_ALT, tema.torpidoDeri ? M.DERI : M.PLASTIK); else ayar(SERT, M.DOKULU);
    hucreYaz(ic, pos, nor, sutun, r, j, ters);
  }
  void dik;
  // ön cam dibi dudağı: torpidonun ön kenarından kaportanın altına; alçak oturuşta kaputun altından dışarısı görünmesin
  ayar(SERT, M.DOKULU);
  for (let j = 0; j < nx; j++) {
    const a = j * 3, b = (j + 1) * 3, zO = cfg.zCamAlt + 0.012, u = (x) => [x, cfg.camTabanY(x) - 0.0008, zO], A = [pos[a], pos[a + 1], pos[a + 2]], B = [pos[b], pos[b + 1], pos[b + 2]];
    const nq = az ? 4 : 1, ara = (q) => [A[0] + (B[0] - A[0]) * q / nq, A[1] + (B[1] - A[1]) * q / nq, A[2] + (B[2] - A[2]) * q / nq]; // sade ağda sütun seyrek: kaputun kavisi ayrıca izlenir
    for (let q = 0; q < nq; q++) { const p = ara(q), r = ara(q + 1); ic.dortgen(p, u(p[0]), u(r[0]), r); ic.dortgen(r, u(r[0]), u(p[0]), p); }
  }
  // uç kapaklar (kapıya oturan profil yüzü)
  for (const j of [0, nx]) {
    const sgn = j === 0 ? -1 : 1, pts = []; for (let r = 0; r < nr; r++) { const o = (r * sutun + j) * 3; pts.push([pos[o], pos[o + 1], pos[o + 2]]); }
    const or = (k) => pts.reduce((a, p) => a + p[k], 0) / pts.length, mx = or(0) + sgn * 0.01, my = or(1), mz = or(2);
    ayar(SERT, M.DOKULU);
    for (let r = 0; r < nr - 1; r++) { if (sgn > 0) ic.ucgen([mx, my, mz], pts[r + 1], pts[r], [1, 0, 0]); else ic.ucgen([mx, my, mz], pts[r], pts[r + 1], [-1, 0, 0]); }
  }
  // yüzün z'si (y'ye göre; orta sütun; dudaktan aşağısı)
  const yuzZ = (y) => {
    for (let r = 3 * ns - 1; r < ornek0.length - 1; r++) { const [za, ya] = ornek0[r].p, [zb, yb] = ornek0[r + 1].p; if ((ya - y) * (yb - y) <= 0 && ya !== yb) return za + (zb - za) * (y - ya) / (yb - ya); }
    return zL;
  };
  const ustY = (z) => { for (let r = 0; r < 3 * ns; r++) { const [za, ya] = ornek0[r].p, [zb, yb] = ornek0[r + 1].p; if ((za - z) * (zb - z) <= 0 && za !== zb) return ya + (yb - ya) * (z - za) / (zb - za); } return yD; };
  const hwYuz = (y) => duvar(yuzZ(y), y) - 0.01;
  const yuzQuad = (x0, x1, y0, y1, ofs) => { // sürücüye bakan yüzde dörtgen
    if (x0 < x1) [x0, x1] = [x1, x0];
    const z0 = yuzZ(y0) - ofs, z1 = yuzZ(y1) - ofs;
    ic.dortgen([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]);
  };
  // üst ped ayrıntısı: çift dikiş, buğu yarığı, hava yastığı kapağının ince çizgisi
  if (!az) {
    const hD = hwYuz(yD - 0.02) - 0.03;
    ayar(DIKIS, M.DERI, K.YOK, MALZ.DUZ);
    for (const dz of [0.016, 0.026]) { const y = ustY(zL + dz) + 0.0012, n = Math.round(hD * 2 / 0.014); for (let i = 0; i < n; i++) { const x = hD - (i + 0.2) * (2 * hD / n), w = 2 * hD / n * 0.62; ic.dortgen([x, y, zL + dz - 0.0009], [x, y + 0.0002, zL + dz + 0.0009], [x - w, y + 0.0002, zL + dz + 0.0009], [x - w, y, zL + dz - 0.0009], [0, 1, 0]); } }
    ayar('#070708', M.SIYAH, K.YOK, MALZ.DUZ);
    const zb = zW - 0.045, hb = hwTaban - 0.12;
    for (let i = 0; i < 12; i++) { const xa = hb - i * (2 * hb / 12), xb = xa - 2 * hb / 12 + 0.012, ya = cfg.camTabanY(xa) - 0.006, yb = cfg.camTabanY(xb) - 0.006; ic.dortgen([xa, Math.max(ya, ustY(zb) + 0.002), zb - 0.012], [xa, Math.max(ya, ustY(zb) + 0.002), zb + 0.006], [xb, Math.max(yb, ustY(zb) + 0.002), zb + 0.006], [xb, Math.max(yb, ustY(zb) + 0.002), zb - 0.012], [0, 1, 0]); }
    const z0 = zL + 0.075, z1 = Math.min(zW - 0.10, zL + 0.24), x0 = -0.17, x1 = -Math.min(0.56, hD - 0.08), cz = (xa, za, xb, zc) => { const w = 0.0014, dx = xb - xa, dz = zc - za, L = Math.hypot(dx, dz), nx_ = -dz / L * w, nz_ = dx / L * w, h = (z) => ustY(z) + 0.0016; ic.dortgen([xa + nx_, h(za), za + nz_], [xb + nx_, h(zc), zc + nz_], [xb - nx_, h(zc), zc - nz_], [xa - nx_, h(za), za - nz_], [0, 1, 0]); ic.dortgen([xa - nx_, h(za), za - nz_], [xb - nx_, h(zc), zc - nz_], [xb + nx_, h(zc), zc + nz_], [xa + nx_, h(za), za + nz_], [0, 1, 0]); };
    if (z1 > z0 + 0.05) { cz(x0, z0, x1, z0); cz(x0, z1, x1, z1); cz(x0, z0, x0, z1); cz(x1, z0, x1, z1); }
  }

  // ============================ SÜS BANDI, HAVALANDIRMALAR ============================
  const yB0 = yD - 0.122, yB1 = yD - 0.056;
  {
    const hb = hwYuz((yB0 + yB1) / 2) - 0.012, n = az ? 2 : 10;
    for (let i = 0; i < n; i++) {
      const xa = hb - 2 * hb * i / n, xb = hb - 2 * hb * (i + 1) / n;
      ayar(SUS[0], SUS[1], K.YOK, SUS[2]); yuzQuad(xa, xb, yB0 + 0.006, yB1 - 0.004, 0.003);
      ayar(GUMUS, M.SATEN); yuzQuad(xa, xb, yB0 + 0.003, yB0 + 0.006, 0.0042); yuzQuad(xa, xb, yB1 - 0.004, yB1 - 0.0015, 0.0042);
      if (ORTAM) { ayar(ORTAM, M.LED, K.IC); yuzQuad(xa, xb, yB0 - 0.001, yB0 + 0.0022, 0.0046); }
    }
  }
  // havalandırma: çerçeve + koyu kuyu + derinliği olan yatay çıtalar + dikey kanat + ayar topuzu
  const izgara = (xc, yc, w, h, z = null) => {
    const zf = (z ?? yuzZ(yc)) - 0.012, x0 = xc + w / 2, x1 = xc - w / 2, y0 = yc - h / 2, y1 = yc + h / 2;
    ayar('#040405', M.SIYAH, K.YOK, MALZ.DUZ); ic.dortgen([x0, y0, zf + 0.0095], [x1, y0, zf + 0.0095], [x1, y1, zf + 0.0095], [x0, y1, zf + 0.0095]);
    ayar(tema.izgaraCerceve ?? '#8b9097', M.SATEN);
    const k = 0.0045; ic.yKutu(xc, y1, zf + 0.003, w + k * 2, k, 0.014, 0.0018, 1); ic.yKutu(xc, y0, zf + 0.003, w + k * 2, k, 0.014, 0.0018, 1); for (const x of [x0, x1]) ic.yKutu(x, yc, zf + 0.003, k, h, 0.014, 0.0018, 1);
    ayar('#1b1c1f', M.PLASTIK); const nC = Math.max(2, Math.round(h / 0.0125));
    for (let q = 1; q < nC; q++) ic.yKutu(0, 0, 0, w - 0.004, 0.0022, 0.011, 0.0008, 1, new THREE.Matrix4().makeRotationX(-0.28).setPosition(xc, y0 + h * q / nC, zf + 0.003));
    if (!az) { ayar('#101114', M.PLASTIK); const nK = Math.round(w / 0.02); for (let q = 1; q < nK; q++) ic.kutu(x1 + w * q / nK - 0.0007, x1 + w * q / nK + 0.0007, y0, y1, zf + 0.006, zf + 0.0092); }
    ayar(GUMUS, M.KROM); ic.yKutu(xc, yc, zf - 0.004, 0.017, 0.0075, 0.008, 0.002, 1);
  };
  const yV = (yB0 + yB1) / 2, hV = Math.min(0.058, yB1 - yB0 - 0.01), xV = hwYuz(yV) - 0.095;
  izgara(xV, yV, duzYuz ? 0.115 : 0.135, hV); izgara(-xV, yV, duzYuz ? 0.115 : 0.135, hV);

  // ============================ GÖSTERGE YUVASI ============================
  const E = cfg.ekran ?? {}, analog = (tema.gosterge ?? 'dijital') === 'analog';
  const ekr = ekranKur({ mobil, tema, maxKmh: cfg.maxKmh ?? 240, maxRpm: cfg.maxRpm ?? 7000, tarz: analog ? 'analog' : 'dijital', orta: tema.orta ?? 'genis', uL: cfg.uL ?? null });
  // simidin üst iç kenarı ile göbeğin üstü arasındaki açıklıktan bakan göz, gösterge düzleminde hangi yükseklikleri görür
  const zG = zL - (E.siperlikYok ? 0.02 : 0.012), ck = Math.cos(kolon), sk = Math.sin(kolon);
  const egim = (d) => (ey - (sy + d * ck)) / (sz + d * sk - ez), ustT = egim(R - 0.026), altT = egim(0.050), acik = (altT - ustT) * (zG - ez);
  const gH = E.gH ?? Math.min(0.126, acik * 0.90), gW = E.gW ?? gH * (1024 / 384);
  const gC = new THREE.Vector3(sx, E.gY !== undefined ? yD + E.gY : ey - ustT * (zG - ez) - acik * 0.05 - gH / 2, zG);
  const gTab = ekranTabani(gC, goz, 0, 1);
  if (!E.siperlikYok) {
    // kavisli siperlik: dış kabuk torpidonun üstünden öne taşar, iç kabuk göstergeye iner; ağız üstte öne daha çok çıkar
    const hw = gW / 2 + 0.022, yU = Math.max(gC.y + gH / 2 + 0.030, yD + 0.014), yA = gC.y - gH / 2 - 0.018, nA = az ? 9 : 25, e = 0.30;
    const kemer = (t, w, u, a) => { const f = Math.PI * t, c = Math.cos(f), s = Math.sin(f), cy = a + (u - a) * 0.42; return [sx + w * Math.sign(c) * Math.pow(Math.abs(c), e), t < 0.001 || t > 0.999 ? a : cy + (u - cy) * Math.pow(Math.max(0, s), 0.42) - (Math.abs(c) > 0.985 ? (cy - a) * yum(0.985, 1, Math.abs(c)) : 0)]; };
    const zO = (y) => zL - 0.030 - 0.050 * yum(yA, yU, y), kes = [ // [genişlik payı, üst pay, alt pay, z(y)]
      [0.012, 0.004, 0.006, () => zL + 0.115], [0.013, 0.004, 0.006, (y) => zL + 0.03 + (zO(y) - zL) * 0.4], [0.012, 0.002, 0.006, zO], [0.007, -0.003, 0.003, (y) => zO(y) - 0.0055], [0.001, -0.009, 0.0, (y) => zO(y) + 0.001], [-0.004, -0.013, 0.0, (y) => (zO(y) + zG) / 2], [-0.008, -0.016, -0.001, () => zG + 0.004],
    ];
    ayar(TORP, tema.torpidoDeri ? M.DERI : M.YUMUSAK);
    yuzeyOr(ic, kes.length, nA, (r, c) => { const [dw, du, da, z] = kes[r], [x, y] = kemer(c / (nA - 1), hw + dw, yU + du, yA - da); return [x, y, z(y)]; }, { bak: [sx, yU + 0.6, zL], boya: (r) => { if (r >= 3) ayar('#121316', M.DOKULU); else ayar(TORP, tema.torpidoDeri ? M.DERI : M.YUMUSAK); } });
    // alt dudak ve göstergenin çevresindeki koyu yüz
    ayar('#0c0d0f', M.DOKULU); ic.dortgen([sx + hw + 0.012, yA - 0.004, zL + 0.06], [sx - hw - 0.012, yA - 0.004, zL + 0.06], [sx - hw - 0.012, yA - 0.004, zO(yA)], [sx + hw + 0.012, yA - 0.004, zO(yA)], [0, -1, 0]);
    ic.dortgen([sx + hw, yA, zO(yA)], [sx - hw, yA, zO(yA)], [sx - hw, yA, zG + 0.006], [sx + hw, yA, zG + 0.006], [0, 1, 0]);
    ic.dortgen([sx + hw + 0.01, yA - 0.006, zG + 0.006], [sx - hw - 0.01, yA - 0.006, zG + 0.006], [sx - hw - 0.01, yU, zG + 0.012], [sx + hw + 0.01, yU, zG + 0.012], [0, 0, -1]);
    if (analog) { // kadran bilezikleri
      ayar(tema.kadranCerceve ?? '#b9bec4', M.KROM);
      const p = (px, py, on) => gC.clone().addScaledVector(gTab.u, (px / 1024 - 0.5) * gW).addScaledVector(gTab.v, (0.5 - py / 384) * gH).addScaledVector(gTab.n, on), o = gW / 1024;
      for (const [px, py, r] of [[232, 196, 171], [792, 196, 171], [512, 122, 78]]) ic.geo(new THREE.TorusGeometry(r * o, r * o * 0.035, az ? 4 : 8, az ? 20 : 48).applyMatrix4(new THREE.Matrix4().makeBasis(gTab.u, gTab.v, gTab.n)).translate(...p(px, py, 0.003).toArray()));
    }
  }

  // ============================ ORTA EKRAN ============================
  const tablet = (tema.orta ?? 'genis') === 'tablet';
  const oW = E.oW ?? (tablet ? 0.205 : 0.27), oH = E.oH ?? oW * 0.5625;
  const oC = new THREE.Vector3(E.oX ?? -0.004, yD + (E.oY ?? (tablet ? -0.118 : -0.030)), zL + (E.oZ ?? (tablet ? -0.022 : -0.052)));
  const oTab = ekranTabani(oC, goz, E.oDon ?? (tablet ? 0.09 : 0.45), tablet ? 0.35 : 0.8);
  const cerceve = (c, t, w, h, kal = 0.016) => {
    ayar('#0a0b0d', M.PARLAK_SIYAH); ic.yKutu(0, 0, 0, w + 0.016, h + 0.016, kal, 0.006, az ? 1 : 3, tabanMatris(c, t, kal / 2 + 0.0005));
    if (!az) { ayar('#5d6168', M.SATEN); ic.yKutu(0, 0, 0, w + 0.0195, h + 0.0195, 0.006, 0.007, 3, tabanMatris(c, t, kal - 0.002)); }
  };
  if (E.siperlikYok) cerceve(gC, gTab, gW, gH);
  const yKon0 = yD - (tablet ? 0.045 : 0.128), yKon1 = yD - 0.345;
  if (tablet) { // klasik orta yüz: üstte iki havalandırma, ortada ekran, altında klima düğmeleri; torpidodan 2-3 cm öne çıkar
    const w = oW / 2 + 0.030, z = (y) => Math.min(yuzZ(y), zL + 0.03) - 0.024 + 0.02 * yum(yKon0, yKon1, y), nY = az ? 3 : 8, y0 = yD - 0.030;
    ayar(tema.konsolYuz ?? '#1b1c1f', M.PLASTIK);
    yuzeyOr(ic, nY, 6, (r, c) => { const y = y0 + (yKon1 - y0) * r / (nY - 1), s = [1, 1, 0.94, -0.94, -1, -1][c]; return [s * w * (1 - 0.10 * yum(yKon0, yKon1, y)), y, [zL + 0.10, z(y) + 0.012, z(y), z(y), z(y) + 0.012, zL + 0.10][c]]; }, { bak: [0, y0 - 0.1, ez] });
    ic.dortgen([w, y0, z(y0) + 0.012], [w, y0, zL + 0.10], [-w, y0, zL + 0.10], [-w, y0, z(y0) + 0.012], [0, 1, 0]);
    ic.dortgen([w * 0.9, yKon1, z(yKon1) + 0.012], [-w * 0.9, yKon1, z(yKon1) + 0.012], [-w * 0.9, yKon1, zL + 0.12], [w * 0.9, yKon1, zL + 0.12], [0, -1, 0]);
    oC.z = Math.min(z(oC.y), z(oC.y + oH / 2), z(oC.y - oH / 2)) - 0.020; const yk = oC.y - oH / 2 - 0.050, zk = z(yk);
    for (const s of [1, -1]) izgara(s * (oW / 4 + 0.006), y0 - 0.024, oW / 2 - 0.008, 0.028, z(y0 - 0.024) - 0.0005);
    // döner klima düğmeleri + üstünde küçük düğme sırası
    for (const s of [-1, 0, 1]) {
      ayar('#0b0c0e', M.PARLAK_SIYAH); ic.geo(new THREE.CylinderGeometry(0.0235, 0.0235, 0.004, az ? 12 : 32).rotateX(Math.PI / 2).translate(s * 0.066, yk, zk - 0.001));
      ayar('#26272b', M.YUMUSAK); ic.geo(new THREE.CylinderGeometry(0.0165, 0.0185, 0.018, az ? 12 : 28).rotateX(Math.PI / 2).translate(s * 0.066, yk, zk - 0.010));
      ayar(GUMUS, M.KROM); ic.geo(new THREE.TorusGeometry(0.0168, 0.0013, 5, az ? 12 : 32).translate(s * 0.066, yk, zk - 0.0185));
      ayar('#f2f4f7', M.PLASTIK, K.IC); ic.kutu(s * 0.066 - 0.0009, s * 0.066 + 0.0009, yk + 0.004, yk + 0.0145, zk - 0.0196, zk - 0.0188);
      if (!az) { ayar('#c9cfd6', M.PLASTIK, K.IC); for (let q = 0; q < 9; q++) { const a = -2.2 + q * 0.55; ic.geo(new THREE.CircleGeometry(0.0009, 5).rotateY(Math.PI).translate(s * 0.066 - Math.sin(a) * 0.0208, yk + Math.cos(a) * 0.0208, zk - 0.0034)); } }
    }
    const yb = yk - 0.043; for (let q = 0; q < 6; q++) { const x = (q - 2.5) * 0.031; ayar(q === 2 || q === 3 ? '#2a1012' : '#222327', M.PLASTIK); ic.yKutu(x, yb, z(yb) - 0.003, 0.028, 0.016, 0.010, 0.003, 2); ayar(q === 2 ? '#ff4a3a' : '#cfd5dc', M.PLASTIK, K.IC); ic.kutu(x - 0.005, x + 0.005, yb - 0.001, yb + 0.001, z(yb) - 0.0086, z(yb) - 0.0080); }
  } else {
    // modern: ekranın altında dar havalandırmalar ve dokunmatik klima paneli
    izgara(0.072, yV, 0.125, hV); izgara(-0.072, yV, 0.125, hV);
    const y0 = yD - 0.197, y1 = yD - 0.155; ayar('#08090a', M.PARLAK_SIYAH); ic.yKutu(0, (y0 + y1) / 2, yuzZ((y0 + y1) / 2) - 0.004, 0.28, y1 - y0, 0.012, 0.005, 2);
    if (!az) {
      const z = yuzZ((y0 + y1) / 2) - 0.0106, ym = (y0 + y1) / 2, q = (xa, xb, ya, yb) => ic.dortgen([xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z]);
      ayar('#d7dde4', M.PLASTIK, K.IC); for (const s of [1, -1]) { q(s * 0.112 + 0.009, s * 0.112 - 0.009, ym - 0.005, ym + 0.006); for (let i = 0; i < 4; i++) q(s * 0.062 + 0.016 - i * 0.0085, s * 0.062 + 0.012 - i * 0.0085, ym - 0.004, ym - 0.004 + 0.003 * (i + 1)); }
      ayar('#e0262b', M.LED, K.IC); q(0.008, 0.0045, ym - 0.006, ym + 0.006); q(-0.0045, -0.008, ym - 0.006, ym + 0.006); q(0.008, -0.008, ym + 0.004, ym + 0.006); q(0.008, -0.008, ym - 0.006, ym - 0.004);
    }
    if (!E.siperlikYok) { ayar('#111214', M.PLASTIK); const a = oC.clone().addScaledVector(oTab.n, -0.03).addScaledVector(oTab.v, -oH * 0.2); ic.yKutu(a.x, a.y, a.z + 0.02, oW * 0.5, oH * 0.55, 0.06, 0.01, 1); }
  }
  cerceve(oC, oTab, oW, oH, tablet ? 0.012 : 0.013);
  if (!az && tablet) { ayar(GUMUS, M.KROM); const m = tabanMatris(oC, oTab, -0.004); for (const s of [1, -1]) ic.geo(new THREE.CylinderGeometry(0.0075, 0.0085, 0.010, 20).rotateX(Math.PI / 2), m.clone().multiply(new THREE.Matrix4().makeTranslation(s * (oW / 2 + 0.018), -oH * 0.3, 0))); }
  // dış görünüm için durağan ekranlar (her zaman yanık ekran kanalı; kabinde canlı ekran önüne biner)
  for (const [c, t, w, h] of [[gC, gTab, gW, gH], [oC, oTab, oW, oH]]) {
    ayar('#0b1626', M.EKRAN, K.EKRAN); const k = (su, sv) => c.clone().addScaledVector(t.u, su * w / 2).addScaledVector(t.v, sv * h / 2).addScaledVector(t.n, 0.0004).toArray();
    ic.dortgen(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1), t.n.toArray());
  }
  let ekranMesh = null;
  if (ekr) {
    const ileri = (c, t) => c.clone().addScaledVector(t.n, 0.0016);
    ekranMesh = ekr.yerlestir({ c: ileri(gC, gTab), t: gTab, w: gW, h: gH }, { c: ileri(oC, oTab), t: oTab, w: oW, h: oH });
    grup.add(ekranMesh); korunan?.add?.(ekranMesh);
  }

  // ============================ DİREKSİYON KOLONU ============================
  {
    const eks = new THREE.Vector3(0, -sk, ck), nB = az ? 8 : 20, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, ck, sk), eks).setPosition(sx, sy, sz); // yerel z: kolon boyunca ileri
    // kabuk: göbeğin arkasından göstergenin altına; yuvarlatılmış dikdörtgen kesit, arkaya doğru genişler
    ayar('#17181a', M.DOKULU);
    const KS = [[0.030, 0.040, 0.034], [0.036, 0.050, 0.042], [0.075, 0.056, 0.047], [0.125, 0.058, 0.050], [0.20, 0.062, 0.052], [0.30, 0.066, 0.056]];
    yuzeyOr(ic, KS.length, nB, (r, c) => { const [z, a, b] = KS[r], f = c / nB * Math.PI * 2, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.6); return [a * p(Math.cos(f)), b * p(Math.sin(f)) - 0.010 - z * 0.05, z]; }, { kapali: true, mat: m, uc: true });
    // sinyal ve silecek kolları: konik gövde, döner uç halkası, simge çizgileri
    for (const s of [1, -1]) {
      const yer = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray();
      ayar('#141518', M.PLASTIK); ic.boru(yer(s * 0.050, 0.000, 0.082), yer(s * 0.080, 0.006, 0.080), 0.0095, az ? 6 : 12, 0.0085); ic.boru(yer(s * 0.080, 0.006, 0.080), yer(s * 0.150, 0.022, 0.066), 0.0078, az ? 6 : 12, 0.0068);
      ayar('#24262a', M.YUMUSAK); ic.boru(yer(s * 0.150, 0.022, 0.066), yer(s * 0.186, 0.031, 0.059), 0.0092, az ? 6 : 14, 0.0084);
      if (!az) { ayar('#c4c9cf', M.PLASTIK, K.IC); ic.boru(yer(s * 0.1535, 0.0229, 0.0653), yer(s * 0.1555, 0.0234, 0.0649), 0.0094, 14); }
    }
    if (!az) { ayar('#0b0c0d', M.SIYAH); ic.geo(new THREE.CylinderGeometry(0.012, 0.013, 0.010, 18).rotateZ(Math.PI / 2), m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.060, -0.022, 0.13))); ayar(GUMUS, M.KROM); ic.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.013, 18).rotateZ(Math.PI / 2), m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.061, -0.022, 0.13))); }
  }

  // ============================ ORTA KONSOL ============================
  const yTun = yT + (cfg.konsolYuk ?? 0.30), zV = ez + (cfg.vitesZ ?? 0.42);
  if (!cfg.konsolYok) {
    const yA = tablet ? yKon1 + 0.03 : yD - 0.205, zA = tablet ? Math.min(yuzZ(yKon1), zL + 0.03) - 0.004 : yuzZ(yA) - 0.004, yB = yTun + 0.02, zB = zL - 0.12, w = 0.125;
    const nE = az ? 2 : 7, kenar = (t) => [zA + (zB - zA) * t + Math.sin(t * Math.PI) * -0.018, yA + (yB - yA) * t];
    ayar(tema.konsolYuz ?? '#1a1b1e', M.PLASTIK);
    yuzeyOr(ic, nE, 8, (r, c) => { const [z, y] = kenar(r / (nE - 1)), x = [1, 1, 0.985, 0.94, -0.94, -0.985, -1, -1][c]; return [x * w, y, z + [0.30, 0.016, 0.005, 0, 0, 0.005, 0.016, 0.30][c]]; }, { bak: [0, yA + 0.3, ez] });
    // ön yüz: iki tırtıllı sıcaklık düğmesi (üstü piyano siyahı, ışıklı işaret), altında telefon rafı (kauçuk tabanlı, saten dudaklı)
    const yuzM = (x, t, ileri = 0) => { const [z, y] = kenar(t), V = new THREE.Vector3(0, yA - yB, zA - zB).normalize(), X = new THREE.Vector3(-1, 0, 0), Nn = new THREE.Vector3().crossVectors(X, V); return new THREE.Matrix4().makeBasis(X, V, Nn).setPosition(new THREE.Vector3(x, y, z).addScaledVector(Nn, ileri)); };
    if (tablet) { // klima düğmeleri zaten ekranın altında: burada iki priz ve USB yuvaları
      ayar('#0b0c0d', M.DOKULU, K.YOK, MALZ.DUZ); ic.yKutu(0, 0, 0, 0.170, 0.046, 0.006, 0.0028, az ? 1 : 2, yuzM(0, 0.34, 0.0005));
      if (!az) for (const s of [1, -1]) { const m = yuzM(s * 0.052, 0.34, 0.0038); ayar(GUMUS, M.KROM); ic.geo(new THREE.TorusGeometry(0.0125, 0.0016, 6, 32), m); ayar('#1b1c1e', M.PLASTIK); ic.geo(new THREE.CylinderGeometry(0.0118, 0.0118, 0.005, 28).rotateX(Math.PI / 2), m); ayar('#c9cfd6', M.PLASTIK, K.IC); ic.geo(new THREE.PlaneGeometry(0.0070, 0.0012).translate(0, 0, 0.0027), m); }
      if (!az) for (const s of [1, -1]) { const m = yuzM(s * 0.013, 0.34, 0.0036); ayar('#5d6268', M.SATEN); ic.yKutu(0, 0, 0, 0.0150, 0.0070, 0.0022, 0.001, 1, m); ayar('#050506', M.SIYAH, K.YOK, MALZ.DUZ); ic.geo(new THREE.PlaneGeometry(0.0118, 0.0040).translate(0, 0, 0.0013), m); }
    } else {
    ayar('#08090a', M.PARLAK_SIYAH); ic.yKutu(0, 0, 0, 0.196, 0.066, 0.010, 0.0045, az ? 1 : 3, yuzM(0, 0.34, 0.001));
    if (!az) { ayar(tema.konsolCerceve ?? '#6c7178', M.SATEN); ic.yKutu(0, 0, 0, 0.2005, 0.0705, 0.006, 0.0028, 2, yuzM(0, 0.34, 0.0005)); }
    for (const s of [1, -1]) {
      const m = yuzM(s * 0.060, 0.34, 0.006), n = az ? 14 : 64, tir = (c) => (az || c % 2 ? 0 : 0.0007), R_ = 0.0215;
      ayar(tema.konsolCerceve ?? '#6c7178', M.SATEN); yuzeyOr(ic, 4, n, (r, c) => { const f = c / n * Math.PI * 2, q = [R_ + 0.0008, R_, R_ - 0.0006, R_ - 0.0024][r] + (r === 1 || r === 2 ? tir(c) : 0); return [Math.cos(f) * q, Math.sin(f) * q, [0, 0.0015, 0.0150, 0.0165][r]]; }, { kapali: true, mat: m });
      ayar('#0a0b0c', M.PARLAK_SIYAH); ic.geo(new THREE.CircleGeometry(R_ - 0.0022, az ? 12 : 40).translate(0, 0, 0.0163), m);
      if (!az) {
        ayar('#eef1f5', M.PLASTIK, K.IC); ic.geo(new THREE.PlaneGeometry(0.0016, 0.0070).translate(0, 0.0128, 0.0166), m); // işaret
        for (const [x, y, w, h] of s > 0 ? [[-0.0040, 0, 0.0028, 0.0016], [0.0032, 0.0028, 0.0030, 0.0016], [0.0032, -0.0028, 0.0030, 0.0016]] : [[-0.0032, 0.0028, 0.0030, 0.0016], [-0.0032, -0.0028, 0.0030, 0.0016], [0.0040, 0, 0.0028, 0.0016]]) ic.geo(new THREE.PlaneGeometry(w, h).translate(x, y - 0.002, 0.0166), m);
        for (let q = 0; q < 11; q++) { const f = Math.PI / 2 + (q - 5) * 0.42; ayar(q < 4 ? '#4aa3ff' : q > 6 ? '#ff5a3c' : '#d7dde4', M.LED, K.IC); ic.geo(new THREE.CircleGeometry(0.0010, 6).translate(-Math.cos(f) * 0.0262, Math.sin(f) * 0.0262, -0.0002), m); }
      }
    }
    if (!az) for (let q = 0; q < 3; q++) { const m = yuzM(0, 0.34 + (q - 1) * 0.075, 0.0068); ayar('#1a1b1e', M.PLASTIK); ic.yKutu(0, 0, 0, 0.044, 0.0145, 0.005, 0.002, 2, m); ayar(q === 1 ? '#ff7a4a' : '#d7dde4', M.PLASTIK, K.IC); ic.geo(new THREE.PlaneGeometry(q === 1 ? 0.010 : 0.014, 0.0014).translate(0, 0.0012, 0.0027), m); ic.geo(new THREE.PlaneGeometry(0.006, 0.0014).translate(0, -0.0018, 0.0027), m); }
    }
    { // telefon rafı
      const [zr, yr] = kenar(0.80); ayar(tema.konsolYuz ?? '#1a1b1e', M.PLASTIK); ic.yKutu(0, yr - 0.008, zr - 0.020, 0.190, 0.016, 0.075, 0.006, az ? 1 : 3);
      ayar('#0c0d0e', M.DOKULU, K.YOK, MALZ.DUZ); ic.yKutu(0, yr + 0.0005, zr - 0.018, 0.168, 0.004, 0.058, 0.0018, 1); ayar(GUMUS, M.SATEN); ic.yKutu(0, yr - 0.001, zr - 0.0575, 0.176, 0.0075, 0.0030, 0.0012, 1);
      if (!az) { ayar('#26282b', M.DOKULU, K.YOK, MALZ.DUZ); for (let q = 0; q < 7; q++) ic.yKutu((q - 3) * 0.022, yr + 0.0029, zr - 0.018, 0.004, 0.0014, 0.050, 0.0006, 1); if (ORTAM) { ayar(ORTAM, M.LED, K.IC); ic.yKutu(0, yr + 0.014, zr - 0.0005, 0.170, 0.0022, 0.0022, 0.0008, 1); } }
    }
    // tünel: yanları yuvarlatılmış gövde + üst panel (süs malzemesi) + ince saten kenar
    const zK0 = zB + 0.005, zK1 = ez - 0.10, zO = (zK0 + zK1) / 2, boy = zK0 - zK1;
    ayar(tema.konsolYan ?? '#1c1d20', M.PLASTIK); ic.yKutu(0, (yT + 0.02 + yTun) / 2, zO, 0.24, yTun - yT - 0.02, boy, 0.022, az ? 1 : 4);
    const ust = tema.konsolUst ?? SUS; ayar(ust[0], ust[1], K.YOK, ust[2]); ic.yKutu(0, yTun + 0.001, zO + 0.02, 0.186, 0.007, boy - 0.08, 0.0032, 2);
    ayar(GUMUS, M.SATEN); for (const s of [1, -1]) ic.yKutu(s * 0.0945, yTun + 0.0015, zO + 0.02, 0.0028, 0.0075, boy - 0.078, 0.0012, 1);
    const yU = yTun + 0.0047;
    if (manuel) {
      // düz vites: krom çerçeveli deri körük, metal kol, desenli topuz
      ayar(GUMUS, M.SATEN); ic.geo(new THREE.TorusGeometry(0.050, 0.0028, 6, az ? 14 : 32).scale(1, 1.18, 1).rotateX(Math.PI / 2).translate(0, yU, zV));
      ayar('#141518', M.DERI); const n = az ? 8 : 24, m = az ? 4 : 9, tx = 0.010, tz = -0.012;
      yuzeyOr(ic, m, n, (r, c) => { const t = r / (m - 1), f = c / n * Math.PI * 2, q = (0.050 * Math.pow(1 - t, 1.5) + 0.0125) * (1 + 0.10 * Math.sin(t * Math.PI * 3.2) * (1 - t * 0.6) + 0.05 * Math.cos(f * 6) * (1 - t)); return [Math.cos(f) * q + tx * t, yU + 0.088 * t, zV + Math.sin(f) * q * (1.18 - 0.18 * t) + tz * t]; }, { kapali: true });
      ayar('#c3c8ce', M.ALU); ic.boru([tx, yU + 0.080, zV + tz], [tx * 1.9, yU + 0.150, zV + tz * 1.9], 0.0062, az ? 6 : 12);
      const T = [tx * 2.1, yU + 0.168, zV + tz * 2.1]; ayar(tema.topuz ?? '#17181a', M.DERI);
      yuzeyOr(ic, az ? 5 : 12, az ? 8 : 24, (r, c) => { const k = r / ((az ? 5 : 12) - 1), f = c / (az ? 8 : 24) * Math.PI * 2, q = [0.0095, 0.024][0] + 0.0165 * Math.pow(Math.sin(Math.min(1, k * 1.02) * Math.PI), 0.55) * (0.72 + 0.4 * k); return [T[0] + Math.cos(f) * q, T[1] - 0.030 + 0.062 * k, T[2] + Math.sin(f) * q * 1.06]; }, { kapali: true, uc: true });
      ayar(GUMUS, M.KROM); ic.geo(new THREE.CylinderGeometry(0.0145, 0.0155, 0.0024, az ? 12 : 28).translate(T[0], T[1] + 0.0315, T[2])); ayar('#0a0b0c', M.PARLAK_SIYAH); ic.geo(new THREE.CircleGeometry(0.0125, az ? 12 : 28).rotateX(-Math.PI / 2).translate(T[0], T[1] + 0.0331, T[2]));
      if (!az) { ayar('#f0f2f5', M.PLASTIK, K.YOK, MALZ.DUZ); const y = T[1] + 0.0334, c = (x0, x1, z0, z1) => ic.dortgen([T[0] + x0, y, T[2] + z0], [T[0] + x0, y, T[2] + z1], [T[0] + x1, y, T[2] + z1], [T[0] + x1, y, T[2] + z0], [0, 1, 0]); for (const x of [-0.006, 0, 0.006]) c(x - 0.0005, x + 0.0005, -0.0055, 0.0055); c(-0.006, 0.006, -0.0005, 0.0005); }
    } else {
      // otomatik: kısa deri kol, yanında ışıklı P R N D harf çizgileri
      ayar('#0a0b0c', M.PARLAK_SIYAH); ic.yKutu(0.004, yU + 0.002, zV - 0.004, 0.066, 0.006, 0.118, 0.0028, 2);
      ayar('#121315', M.DERI); const nk = az ? 8 : 20, mk = az ? 4 : 9; yuzeyOr(ic, mk, nk, (r, c) => { const t = r / (mk - 1), f = c / nk * Math.PI * 2, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.55), a = 0.013 + 0.007 * yum(0.3, 0.9, t), b = 0.020 + 0.012 * yum(0.35, 0.95, t); return [0.005 + a * p(Math.cos(f)), yU + 0.004 + 0.066 * t, zV + b * p(Math.sin(f)) - 0.010 * t]; }, { kapali: true, uc: true });
      ayar('#b4b9bf', M.ALU_MAT); ic.yKutu(0.005, yU + 0.0705, zV - 0.010, 0.036, 0.0045, 0.060, 0.002, az ? 1 : 2);
      if (!az) {
        ayar('#e6ebf0', M.LED, K.IC); const y = yU + 0.0058, g = { P: [[0, 0, 1, 5], [1, 4, 3, 5], [1, 2, 3, 3], [2, 3, 3, 4]], R: [[0, 0, 1, 5], [1, 4, 3, 5], [1, 2, 3, 3], [2, 3, 3, 4], [2, 0, 3, 2]], N: [[0, 0, 1, 5], [2, 0, 3, 5], [1, 2, 2, 4]], D: [[0, 0, 1, 5], [1, 4, 2, 5], [1, 0, 2, 1], [2, 1, 3, 4]] }, b = 0.0015;
        ['P', 'R', 'N', 'D'].forEach((h, q) => { if (h === 'D') ayar('#ff5a3a', M.LED, K.IC); for (const [x0, y0, x1, y1] of g[h]) { const X = (v) => -0.0225 - v * b, Z = (v) => zV + 0.030 - q * 0.020 + v * b; ic.dortgen([X(x0), y, Z(y0)], [X(x0), y, Z(y1)], [X(x1), y, Z(y1)], [X(x1), y, Z(y0)], [0, 1, 0]); } });
      }
      ayar('#b4b9bf', M.KROM); ic.geo(new THREE.CylinderGeometry(0.0165, 0.0170, 0.007, az ? 12 : 32).translate(0.060, yU + 0.0025, zV + 0.030)); ayar('#120507', M.PARLAK_SIYAH); ic.geo(new THREE.CylinderGeometry(0.0140, 0.0140, 0.0015, az ? 12 : 32).translate(0.060, yU + 0.0068, zV + 0.030));
      if (!az) { ayar('#ff4a3a', M.LED, K.IC); ic.geo(new THREE.RingGeometry(0.0040, 0.0052, 20, 1, 0.5, Math.PI * 2 - 1).rotateX(-Math.PI / 2).translate(0.060, yU + 0.0078, zV + 0.030)); }
    }
    if ((tema.elFreni ?? (manuel ? 'kol' : 'dugme')) === 'kol') { // el freni kolu: körük + deri kavrama + düğme
      const x = -0.030, a = [x, yU + 0.012, ez + 0.09], b = [x, yU + 0.062, ez + 0.262]; ayar('#0c0d0e', M.DOKULU); ic.yKutu(x, yU + 0.001, ez + 0.15, 0.040, 0.006, 0.17, 0.003, 1);
      ayar('#17181a', M.PLASTIK); ic.boru(a, b, 0.0105, az ? 6 : 14, 0.0110); ayar('#1c1d21', M.DERI); const q = (t) => a.map((v, i) => v + (b[i] - v) * t); ic.boru(q(0.36), q(0.97), 0.0150, az ? 8 : 18, 0.0142); ayar(GUMUS, M.KROM); ic.boru(q(0.97), q(1.0), 0.0146, az ? 8 : 18, 0.0125); ic.boru(q(1.0), q(1.05), 0.0055, 10);
    } else { ayar('#25262a', M.PLASTIK); for (const s of [1, -1]) { ic.yKutu(s * 0.030, yU + 0.004, zV - 0.105, 0.028, 0.008, 0.034, 0.003, 2); if (!az) { ayar(s > 0 ? '#e0262b' : '#dfe4ea', M.PLASTIK, K.IC); ic.geo(new THREE.RingGeometry(0.0042, 0.0056, 16).rotateX(-Math.PI / 2).translate(s * 0.030, yU + 0.0083, zV - 0.105)); ayar('#25262a', M.PLASTIK); } } }
    // bardaklıklar: gerçek derinlikli kuyu görüntüsü (koyu disk + iç halka gölgesi) ve krom bilezik
    for (const q of [0, 1]) { const z = zV - 0.19 - q * 0.088, x = manuel ? 0.052 : 0; if (manuel && q) continue; ayar('#070708', M.SIYAH, K.YOK, MALZ.DUZ); ic.geo(new THREE.CircleGeometry(0.0355, az ? 12 : 32).rotateX(-Math.PI / 2).translate(x, yU + 0.0006, z)); if (!az) { ayar('#17181b', M.DOKULU); ic.geo(new THREE.RingGeometry(0.0255, 0.0350, 32).rotateX(-Math.PI / 2).translate(x, yU + 0.0009, z)); } ayar(GUMUS, M.KROM); ic.geo(new THREE.TorusGeometry(0.0365, 0.0018, 5, az ? 14 : 36).rotateX(Math.PI / 2).translate(x, yU + 0.0012, z)); }
    // kolçak: kabarık deri kapak, çift dikiş
    if (!cfg.kolcakYok) {
      const zA0 = ez - 0.02, zA1 = ez - 0.42, yK = yT + (cfg.kolcakYuk ?? 0.42), nz = az ? 4 : 12, nc = az ? 8 : 20;
      ayar('#1a1b1e', M.PLASTIK); ic.yKutu(0, (yTun + yK) / 2 - 0.02, (zA0 + zA1) / 2, 0.222, yK - yTun, zA0 - zA1, 0.02, az ? 1 : 3);
      yuzeyOr(ic, nz, nc, (r, c) => { const t = -1 + 2 * r / (nz - 1), s = Math.pow(1 - Math.pow(Math.abs(t), 6), 1 / 3), f = c / nc * Math.PI * 2, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.42); return [0.108 * (0.86 + 0.14 * s) * p(Math.cos(f)), yK + 0.012 + (0.030 * (0.5 + 0.5 * s)) * p(Math.sin(f)) + (Math.sin(f) > 0 ? 0.006 * (1 - t * t) : 0), (zA0 + zA1) / 2 + (zA0 - zA1) / 2 * t]; }, { kapali: true, uc: true, boya: () => ayar(tema.kolcak ?? tema.koltukYan ?? '#141518', M.DERI) });
      if (!az) { ayar(DIKIS, M.DERI, K.YOK, MALZ.DUZ); for (const s of [1, -1]) for (let i = 0; i < 22; i++) { const z = zA1 + 0.05 + i * (zA0 - zA1 - 0.10) / 22; ic.kutu(s * 0.0735 - 0.0009, s * 0.0735 + 0.0009, yK + 0.0455, yK + 0.0478, z, z + 0.0092); } }
    }
  }

  // ============================ ALT TORPİDO: torpido gözü, diz paneli, pedallar, taban ============================
  {
    const yG1 = yD - 0.176, yG0 = yD - 0.312, xg0 = -hwYuz(yG1) + 0.075, xg1 = -0.165, n = az ? 1 : 5;
    ayar('#050506', M.SIYAH, K.YOK, MALZ.DUZ); // kapak çevresi: ince derz
    for (const yy of [yG0, yG1]) yuzQuad(xg1, xg0, yy - 0.0012, yy + 0.0012, 0.0022);
    for (let i = 0; i < n; i++) for (const x of [xg0, xg1]) yuzQuad(x + 0.0012, x - 0.0012, yG0 + (yG1 - yG0) * i / n, yG0 + (yG1 - yG0) * (i + 1) / n, 0.0022);
    if (!az) { const xm = (xg0 + xg1) / 2, yk = yG1 - 0.020, z = yuzZ(yk); ayar('#0c0d0f', M.SIYAH); ic.yKutu(xm, yk, z - 0.001, 0.090, 0.020, 0.006, 0.004, 2); ayar(GUMUS, M.SATEN); ic.yKutu(xm, yk + 0.003, z - 0.006, 0.082, 0.010, 0.006, 0.0025, 2); }
    if (!az) { // sürücü tarafı: far/yükseklik düğmeleri, kaput kolu
      const yk = yD - 0.205, xk = hwYuz(yk) - 0.075, z = yuzZ(yk); ayar('#0e0f11', M.PARLAK_SIYAH); ic.yKutu(xk, yk, z - 0.003, 0.074, 0.050, 0.010, 0.004, 2); ayar('#24262a', M.YUMUSAK); ic.geo(new THREE.CylinderGeometry(0.0165, 0.0180, 0.014, 26).rotateX(Math.PI / 2).translate(xk + 0.010, yk, z - 0.013)); ayar(GUMUS, M.KROM); ic.geo(new THREE.TorusGeometry(0.0172, 0.0010, 5, 28).translate(xk + 0.010, yk, z - 0.0165)); ayar('#e9edf2', M.PLASTIK, K.IC); ic.kutu(xk + 0.0093, xk + 0.0107, yk + 0.005, yk + 0.0145, z - 0.0206, z - 0.0200);
    }
  }
  { // pedallar: metal kollu, lastik çizgili
    const zP = zL + 0.09, ped = (x, y, z, w, h, e) => { const m = new THREE.Matrix4().makeRotationX(e).setPosition(x, y, z); ayar('#17181a', M.DOKULU); ic.yKutu(0, 0, 0, w, h, 0.013, 0.005, az ? 1 : 2, m); if (!az) { ayar(tema.pedal ?? '#7f858c', M.ALU_MAT); ic.yKutu(0, 0, -0.0055, w * 0.88, h * 0.9, 0.004, 0.0015, 1, m); ayar('#0d0e0f', M.DOKULU); const nq = Math.max(3, Math.round(h / 0.017)); for (let q = 0; q < nq; q++) ic.yKutu(0, (q - (nq - 1) / 2) * h * 0.84 / nq, -0.0085, w * 0.74, 0.0055, 0.004, 0.0015, 1, m); } };
    const kol = (x, y, z) => { ayar('#26282c', M.SATEN); ic.boru([x, yT + 0.42, zP + 0.11], [x, y + 0.01, z + 0.006], 0.0075, az ? 5 : 8); };
    if (manuel) { kol(ex + 0.135, yT + 0.165, zP); ped(ex + 0.135, yT + 0.165, zP, 0.066, 0.066, -0.28); kol(ex + 0.015, yT + 0.165, zP); ped(ex + 0.015, yT + 0.165, zP, 0.066, 0.066, -0.28); }
    else { kol(ex + 0.01, yT + 0.165, zP); ped(ex + 0.01, yT + 0.165, zP, 0.112, 0.068, -0.25); }
    ped(ex - 0.115, yT + 0.115, zP + 0.035, 0.052, 0.175, -0.42);
    if (!az) ped(Math.min(ex + 0.235, duvar(zP, yT + 0.1) - 0.06), yT + 0.095, zP + 0.05, 0.062, 0.19, -0.62); // ayak dayama
  }
  { // taban halısı + sürücü ve yolcu paspasları
    const hw = duvar(ez, yT + 0.1) - 0.02;
    ayar(HALI, M.HALI); { const zH = Math.min(cfg.havuz?.z ?? 99, zL + 0.34); ic.kutu(-hw, hw, yT, yT + 0.012, cfg.zZeminArka ?? (ez - 1.0), zH); if (zH < zL + 0.33) ic.kutu(-Math.min(hw, cfg.havuz.x), Math.min(hw, cfg.havuz.x), yT, yT + 0.012, zH, Math.min(zL + 0.34, cfg.zCamAlt + 0.012)); }
    if (!az) for (const s of [1, -1]) { const x = (s > 0 ? ex : -ex) + s * 0.01, z = zL - 0.10; ayar(tema.paspas ?? '#0e0f10', M.HALI); ic.yKutu(x, yT + 0.015, z, 0.46, 0.008, 0.62, 0.004, 1); ayar(DIKIS, M.DERI, K.YOK, MALZ.DUZ); for (const q of [-1, 1]) { ic.kutu(x + q * 0.222 - 0.0025, x + q * 0.222 + 0.0025, yT + 0.0185, yT + 0.0200, z - 0.30, z + 0.30); ic.kutu(x - 0.222, x + 0.222, yT + 0.0185, yT + 0.0200, z + q * 0.30 - 0.0025, z + q * 0.30 + 0.0025); } }
  }

  // ayak bölmesi yan duvarları (torpido ile kapı döşemesinin önü arasında) ve ön taban perdesi: torpidonun alt kavisi tabana
  // inerken yanlarda kapı döşemesinin önüyle arasında üçgen bir açıklık, önde tabanla arasında ~10 cm aralık kalıyordu;
  // kabin kamerasında oradan yol görünüyordu (kullanıcı: "arabayı sürerken yer gözüküyor"). Parçalar iki yüzlü çizilir.
  {
    const altY = (z) => { // torpidonun alt profilinde (orta sütun) z'deki y; dudaktan aşağı inen kısım
      for (let r = 3 * ns; r < ornek0.length - 1; r++) {
        const [za, ya] = ornek0[r].p, [zb, yb] = ornek0[r + 1].p;
        if (ya < yD - 0.16 && (za - z) * (zb - z) <= 0 && za !== zb) return ya + (yb - ya) * (z - za) / (zb - za);
      }
      return z > ornek0[ornek0.length - 1].p[0] ? yT + 0.10 : yD - 0.15;
    };
    const ikiYuz = (a, b, c, d) => { ic.dortgen(a, b, c, d); ic.dortgen(d, c, b, a); };
    ayar(SERT, M.DOKULU);
    const zB = Math.min(zL + 0.345, cfg.zCamAlt + 0.012), zA = Math.min(zL + 0.10, zB - 0.12), n = az ? 4 : 10; // ön perde gövdenin ön bölmesinin önünde kalır
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) {
      const za = zA + (zB - zA) * i / n, zb = zA + (zB - zA) * (i + 1) / n;
      const ya = Math.min(yD - 0.12, altY(za) + 0.02), yb = Math.min(yD - 0.12, altY(zb) + 0.02); // üstü torpidonun içinde kalır
      const xa = sg * (duvarAlt(za, yT + 0.1) - 0.006), xb = sg * (duvarAlt(zb, yT + 0.1) - 0.006);
      ikiYuz([xa, yT - 0.005, za], [xb, yT - 0.005, zb], [xb, yb, zb], [xa, ya, za]);
    }
    const hw = duvarAlt(zB, yT + 0.1) - 0.004;
    ayar(HALI, M.HALI); // ön taban perdesi (halı tabandan torpidonun alt ucuna kıvrılır)
    const yP = Math.max(yT + 0.14, Math.min(yD - 0.12, altY(zB) + 0.03)); ikiYuz([-hw, yT - 0.005, zB], [hw, yT - 0.005, zB], [hw, yP, zB], [-hw, yP, zB]);
    // kapı eşiği: duvar boyunca dikey eşik + duvara kadar halı şeridi (gövde duvarı z'ye göre daralıp genişler)
    const hwHali = duvar(ez, yT + 0.1) - 0.02, z0 = cfg.zZeminArka ?? (ez - 1.0), m = az ? 6 : 16;
    for (const sg of [1, -1]) for (let i = 0; i < m; i++) {
      const za = z0 + (zB - z0) * i / m, zb = z0 + (zB - z0) * (i + 1) / m;
      const wa = duvarAlt((za + zb) / 2, yT + 0.05) - 0.005, wb = duvarAlt((za + zb) / 2 + 1e-4, yT + 0.05) - 0.005;
      ayar(SERT, M.DOKULU);
      ikiYuz([sg * wa, yT - 0.005, za], [sg * wb, yT - 0.005, zb], [sg * wb, yT + 0.075, zb], [sg * wa, yT + 0.075, za]);
      if (Math.max(wa, wb) > hwHali) { ayar(HALI, M.HALI); ikiYuz([sg * (hwHali - 0.01), yT + 0.011, za], [sg * (hwHali - 0.01), yT + 0.011, zb], [sg * wb, yT + 0.011, zb], [sg * wa, yT + 0.011, za]); }
    }
  }

  // ============================ ÖN KAPI DÖŞEMELERİ ============================
  if (!cfg.kapiYok) {
    const z0 = zL + 0.12, z1 = zKapiArka + 0.01, nz = az ? 6 : 26;
    const kol = (z) => yum(ez - 0.36, ez - 0.26, z) * (1 - yum(ez + 0.24, ez + 0.36, z)); // kolçak bölgesi
    // satırlar: [y, içe çekilme]; renkler hücre hücre
    const SAT = (yb, k) => [
      [yb - 0.002, 0.002], [yb - 0.007, 0.015], [yb - 0.020, 0.025], [yb - 0.050, 0.028], [yb - 0.060, 0.018], [yb - 0.066, 0.017],
      [yb - 0.094, 0.0185], [yb - 0.099, 0.012], [yb - 0.106, 0.020], [yb - 0.165, 0.025], [yb - 0.216, 0.030 + 0.004 * k], [yb - 0.226, 0.030 + 0.052 * k], [yb - 0.236, 0.030 + 0.062 * k], [yb - 0.262, 0.030 + 0.062 * k], [yb - 0.278, 0.026 + 0.034 * k], [yb - 0.292, 0.020 + 0.004 * k],
      [Math.min(yb - 0.30, yT + 0.215), 0.020], [Math.min(yb - 0.31, yT + 0.20), 0.036], [yT + 0.07, 0.034], [yT + 0.03, 0.008],
    ];
    const KAPI = tema.kapiRenk ?? TORP, PANEL = tema.kapiPanel ?? KUMAS;
    const boya = (r, z) => {
      if (r <= 4) ayar(KAPI, tema.torpidoDeri ? M.DERI : M.YUMUSAK); else if (r === 5) ayar(SUS_KAPI[0], SUS_KAPI[1], K.YOK, SUS_KAPI[2]); else if (r === 6) { if (ORTAM) ayar(ORTAM, M.LED, K.IC); else ayar('#0c0d0e', M.SIYAH); }
      else if (r <= 9) ayar(PANEL, tema.kapiPanelMalz ?? M.KUMAS, K.YOK, tema.kapiPanelDeri ? MALZ.DERI : null); else if (r <= 14) { if (kol(z) > 0.3 && r <= 12) ayar(tema.kolcak ?? tema.koltukYan ?? '#18191c', M.DERI); else ayar(KAPI, M.YUMUSAK); } else if (r <= 16) ayar(TORP_ALT, M.PLASTIK); else ayar(SERT, M.DOKULU);
    };
    for (const s of [1, -1]) {
      yuzeyOr(ic, SAT(1, 0).length, nz + 1, (r, i) => { const z = z0 + (z1 - z0) * i / nz, yb = Math.min(cfg.yBel(z), yD + 0.02), [y, q] = SAT(yb, kol(z))[r]; return [s * (duvar(z, Math.min(y, yb - 0.01)) - q), y, z]; }, { bak: [0, yT + 0.45, (z0 + z1) / 2], boya: (r, i) => boya(r, z0 + (z1 - z0) * (i + 0.5) / nz) });
      const yb = Math.min(cfg.yBel(ez), yD + 0.02), yA = yb - 0.228, xIc = (z, y, q) => s * (duvar(z, Math.min(y, yb - 0.01)) - q);
      if (!az) {
        // cam düğmeleri (sürücüde 4 + ayna ayarı, yolcuda 1), kolçağın üstünde eğimli panel
        const zP = ez + 0.17, xP = xIc(zP, yA, 0.060), ust = yA + 0.0052;
        ayar('#0a0b0c', M.PARLAK_SIYAH); ic.yKutu(xP, ust, zP, 0.052, 0.007, 0.155, 0.003, 2);
        for (let q = 0; q < (s > 0 ? 4 : 1); q++) { const zq = zP + (s > 0 ? 0.030 - Math.floor(q / 2) * 0.034 : 0), xq = xP + (s > 0 ? (q % 2 ? -0.011 : 0.011) : 0); ayar('#2a2c30', M.PLASTIK); ic.yKutu(xq, ust + 0.0060, zq, 0.0175, 0.0075, 0.024, 0.003, 2); ayar(GUMUS, M.SATEN); ic.yKutu(xq, ust + 0.0100, zq + 0.0085, 0.0165, 0.0018, 0.005, 0.0008, 1); }
        if (s > 0) { ayar('#26282c', M.YUMUSAK); ic.geo(new THREE.CylinderGeometry(0.0095, 0.0105, 0.010, 22).translate(xP, ust + 0.0075, zP + 0.062)); ayar(GUMUS, M.KROM); ic.geo(new THREE.TorusGeometry(0.0100, 0.0010, 5, 24).rotateX(Math.PI / 2).translate(xP, ust + 0.0085, zP + 0.062)); }
        // çekme kolu: kolçağın önünde yukarı kıvrılan saten tutamak
        const T = []; for (let i = 0; i <= 10; i++) { const t = i / 10, z = ez + 0.10 - t * 0.21, y = yb - 0.150 - 0.062 * Math.pow(Math.abs(2 * t - 1), 2.4); T.push([xIc(z, y, 0.026 + 0.034 * Math.sin(t * Math.PI)), y, z]); }
        ayar(tema.tutamak ?? '#8f959c', M.SATEN); yuzeyOr(ic, 11, 10, (r, c) => { const f = c / 10 * Math.PI * 2; return [T[r][0] + Math.cos(f) * 0.0065, T[r][1] + Math.sin(f) * 0.0105, T[r][2]]; }, { kapali: true, uc: true });
      }
      // iç kapı kolu: koyu yuva içinde krom mandal + kilit düğmesi
      const zH = Math.min(zL - 0.06, ez + 0.52), yH = Math.min(cfg.yBel(zH), yD + 0.02) - 0.135, xH = xIc(zH, yH, 0.020);
      ayar('#08080a', M.SIYAH, K.YOK, MALZ.DUZ); ic.yKutu(xH, yH, zH, 0.010, 0.046, 0.128, 0.004, az ? 1 : 3);
      ayar(GUMUS, M.SATEN); ic.yKutu(xH, yH, zH, 0.007, 0.050, 0.132, 0.003, az ? 1 : 3);
      ayar('#d3d7dc', M.KROM); ic.yKutu(xH - s * 0.0095, yH + 0.003, zH + 0.004, 0.0065, 0.019, 0.098, 0.003, az ? 1 : 3);
      if (!az) { // hoparlör: delikli ızgara + bilezik
        const zS = zL - 0.045, yS = yT + 0.150, xS = xIc(zS, yS, 0.036), mt = new THREE.Matrix4().makeRotationY(-s * Math.PI / 2).setPosition(xS - s * 0.0015, yS, zS);
        ayar('#15161a', M.DOKULU); ic.geo(new THREE.CircleGeometry(0.073, 36), mt); ayar(tema.hoparlor ?? '#5d6269', M.SATEN); ic.geo(new THREE.TorusGeometry(0.075, 0.0022, 6, 40), mt);
        ayar('#020203', M.SIYAH, K.YOK, MALZ.DUZ); const ust2 = mt.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0008)); for (let h = 1; h <= 6; h++) for (let q = 0; q < h * 6; q++) { const f = q / (h * 6) * Math.PI * 2; ic.geo(new THREE.CircleGeometry(0.0030, 6).translate(Math.cos(f) * h * 0.0112, Math.sin(f) * h * 0.0112, 0), ust2); }
      }
    }
  }

  // ============================ KOLTUKLAR, EMNİYET KEMERLERİ ============================
  if (!cfg.koltukYok) {
    const YAN = tema.koltukYan ?? '#141518', ORTA = tema.koltukOrta ?? '#2d2e33';
    for (const cx of cfg.koltukX ?? [ex, -ex]) {
      const kl = koltukKur(ic, { x: cx, yT, zS: ez - 0.20 + (cfg.koltukGeri ?? 0), az, renk: YAN, orta: ORTA, desen: tema.desen, dikis: DIKIS, vurgu: VURGU, baslik: tema.baslik ?? (stil === 'modern' ? 'tumlesik' : 'ayri'), yanak: tema.yanak ?? (duzYuz ? 0.65 : 1), genis: cfg.koltukGenis ?? 0.50, sirtBoy: cfg.sirtBoy ?? 0.60, egim: cfg.koltukEgim ?? -0.22, yukselti: cfg.koltukYuksek ?? 0.06, ortaMalz: tema.koltukOrtaMalz ?? null });
      const s = Math.sign(cx) || 1;
      if (!az && !cfg.kemerYok) {
        // kemer: B direğindeki halkadan omuz arkasına ve koltuk dibine; toka konsol yanında
        const zB = zKapiArka - 0.02, yB = Math.min((cfg.yTavan ?? 1.3) - 0.14, cfg.yBel(zKapiArka) + 0.30), xB = s * (duvar(zB, yB) - 0.030), yA = yT + 0.10, xA = s * (duvar(zB, yA) - 0.045);
        const P0 = [xB, yB, zB], P1 = [xA, yA, zB + 0.02], serit = (A, B, g = 0.047) => { const n = 8, nk = [], nm = []; for (let i = 0; i <= n; i++) { const t = i / n; nk.push([A[0] + (B[0] - A[0]) * t - s * 0.012 * Math.sin(t * Math.PI), A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); nm.push([-s, 0, 0]); } ic.serit(nk, nm, g, 0, 0.0014); };
        ayar(tema.kemer ?? '#1c1d20', M.KUMAS, K.YOK, MALZ.ALCANTARA); serit(P0, P1);
        ayar('#17181a', M.PLASTIK); ic.yKutu(xB + s * 0.004, yB, zB, 0.014, 0.075, 0.062, 0.006, 2); ayar(GUMUS, M.KROM); ic.yKutu(xB - s * 0.006, yB - 0.004, zB, 0.004, 0.018, 0.056, 0.0018, 1);
        ayar('#cfd3d8', M.KROM); ic.yKutu((P0[0] * 0.45 + P1[0] * 0.55) - s * 0.016, yB * 0.45 + yA * 0.55, zB + 0.012, 0.003, 0.052, 0.034, 0.0012, 1);
        const xT = cx - s * 0.262; ayar('#141518', M.PLASTIK); ic.boru([xT, kl.yO + 0.02, ez + 0.02], [xT, kl.yO + 0.145, ez + 0.05], 0.011, 8); ic.yKutu(xT, kl.yO + 0.168, ez + 0.055, 0.024, 0.060, 0.034, 0.005, 2); ayar('#c4161c', M.PLASTIK, K.YOK, MALZ.DUZ); ic.yKutu(xT, kl.yO + 0.1985, ez + 0.057, 0.015, 0.004, 0.022, 0.0015, 1);
      }
    }
  }

  // ============================ TAVAN: dikiz aynası, güneşlikler, konsol ============================
  let icAyna = null;
  if (cfg.yTavan) {
    const yTv = cfg.yTavan, zU = cfg.zOnCamUst, onY = (z) => (cfg.onCamY ? Math.min(yTv, cfg.onCamY(z)) : yTv);
    // iç ayna: sürücünün görüş alanında kalsın diye göze göre konur (ön cam gözün çok önünde değilse camın boyunca aşağı iner)
    if (!cfg.aynaYok) {
      const A = cfg.icAyna ?? {}; let zA = Math.max(zU + 0.02, ez + 0.40); let yA = Math.min(onY(zA + 0.03) - 0.075, ey + 0.17); if (A.z !== undefined) zA = A.z; if (A.y !== undefined) yA = A.y;
      const c = new THREE.Vector3(A.x ?? 0, yA, zA), n = new THREE.Vector3().subVectors(goz, c).normalize().add(new THREE.Vector3(0, -0.03, -1).normalize()).normalize(), u = new THREE.Vector3(0, 1, 0).cross(n).normalize(), v = new THREE.Vector3().crossVectors(n, u);
      const m = new THREE.Matrix4().makeBasis(u, v, n).setPosition(c), aw = A.w ?? 0.246, ah = A.h ?? 0.066;
      // yuvarlak köşeli gövde (arkası bombeli) + ayna yüzü + ayak
      ayar('#101114', M.PLASTIK); const nb = az ? 12 : 40, kes = [[0.0036, 0.935], [0.0066, 0.955], [0.0068, 0.985], [0.0030, 1.022], [-0.012, 1.02], [-0.026, 0.86], [-0.034, 0.5]], ko = (f, k, w, h) => { const p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.36); return [w / 2 * k * p(Math.cos(f)), h / 2 * k * p(Math.sin(f))]; };
      yuzeyOr(ic, kes.length, nb, (r, i) => { const [z, k] = kes[r], [x, y] = ko(i / nb * Math.PI * 2, k, aw + 0.010, ah + 0.010); return [x, y, z]; }, { kapali: true, mat: m, uc: 'son' });
      ayar('#8fa1b2', M.KROM); const kn = []; for (let i = 0; i < nb; i++) kn.push(ko(i / nb * Math.PI * 2, 1, aw, ah)); const w0 = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray();
      for (let i = 0; i < nb; i++) { const a = kn[i], b = kn[(i + 1) % nb]; ic.ucgen(w0(0, 0, 0.0038), w0(a[0], a[1], 0.0038), w0(b[0], b[1], 0.0038), n.toArray()); }
      if (!az) { ayar('#0b0c0e', M.PLASTIK); ic.yKutu(0, -ah / 2 - 0.006, 0.0, 0.030, 0.008, 0.010, 0.003, 1, m); }
      const zT = zA + 0.05, yT2 = onY(zT) - 0.004; ayar('#111214', M.PLASTIK); ic.yKutu(c.x, yT2 - 0.012, zT, 0.052, 0.030, 0.060, 0.010, az ? 1 : 3); ic.boru([c.x, yT2 - 0.02, zT - 0.012], [c.x, yA + 0.004, zA + 0.026], 0.0075, az ? 6 : 12); ic.geo(new THREE.SphereGeometry(0.0125, az ? 8 : 16, az ? 6 : 10).translate(c.x, yA + 0.004, zA + 0.026));
      icAyna = { c: c.clone().addScaledVector(n, 0.0044), u, v, n, w: aw, h: ah, kose: 0.36 };
    }
    // güneşlikler (tavan döşemesi rengi), menteşe ve makyaj aynası kapağı
    if (!cfg.ustuAcik) for (const s of [1, -1]) {
      const x = s * Math.min(0.345, duvar(zU - 0.05, yTv - 0.05) - 0.24), vm = new THREE.Matrix4().makeRotationX(0.10).setPosition(x, yTv - 0.020, zU - 0.115);
      ayar(tema.tavan ?? '#2c2d30', M.KUMAS); ic.yKutu(0, 0, 0, 0.36, 0.017, 0.165, 0.0078, az ? 1 : 4, vm);
      if (!az) { ayar('#24262a', M.PLASTIK); ic.boru([x + s * 0.185, yTv - 0.018, zU - 0.040], [x - s * 0.17, yTv - 0.018, zU - 0.040], 0.0045, 8); ayar(tema.tavanAlt ?? '#8d8a84', M.PLASTIK); ic.yKutu(0, -0.0088, -0.005, 0.15, 0.003, 0.085, 0.0014, 1, vm); }
    }
    // tavan konsolu (iki okuma lambası + düğmeler)
    if (!cfg.ustuAcik) { ayar(tema.tavanKonsol ?? '#1b1c1f', M.PLASTIK); ic.yKutu(0, yTv - 0.014, zU - 0.19, 0.205, 0.028, 0.130, 0.010, az ? 1 : 3); }
    if (!az && !cfg.ustuAcik) {
      ayar('#ece6d6', M.LENS, K.IC); for (const s of [1, -1]) ic.yKutu(s * 0.058, yTv - 0.0285, zU - 0.195, 0.052, 0.004, 0.056, 0.0018, 2);
      ayar('#2b2d31', M.PLASTIK); for (const q of [-1, 0, 1]) ic.yKutu(q * 0.0165, yTv - 0.0290, zU - 0.165, 0.0140, 0.005, 0.020, 0.002, 1);
    }
    if (!az && !cfg.tutamakYok && !cfg.ustuAcik) for (const [s, z] of [[-1, ez + 0.10], [1, ez - 0.62], [-1, ez - 0.62]]) { // tavan tutamakları
      if (z < (cfg.zZeminArka ?? ez - 1) + 0.15 || cfg.tekSira && z < ez) continue; const y = yTv - 0.055, x = s * (duvar(z, y) - 0.035), x2 = s * (duvar(z, y) - 0.012); if (Math.abs(x) < 0.35) continue;
      ayar(tema.tavanAlt ?? '#8d8a84', M.PLASTIK); const T = []; for (let i = 0; i <= 8; i++) { const t = i / 8, k = Math.pow(Math.abs(2 * t - 1), 6); T.push([x + (x2 - x) * k, y - 0.012 * (1 - k), z - 0.085 + 0.17 * t]); }
      yuzeyOr(ic, 9, 8, (r, c) => { const f = c / 8 * Math.PI * 2; return [T[r][0] + Math.cos(f) * 0.0075, T[r][1] + Math.sin(f) * 0.0085, T[r][2]]; }, { kapali: true, uc: true });
    }
  }

  // ============================ ARAYÜZ ============================
  const ibreler = {
    hiz(kmh) { if (ekr) { ekr.deger('kmh', Number(kmh) || 0); ekr.guncelle(); } },
    devir(rpm) { ekr?.deger('rpm', Number(rpm) || 0); },
    vites(v) { ekr?.deger('vites', v === 'R' ? 'R' : v === 'N' || v === 0 ? 'N' : typeof v === 'number' ? (manuel ? String(v) : `D${v}`) : String(v ?? 'P')); },
  };
  return {
    ibreler,
    icGorunum(acik) {
      if (ekranMesh) ekranMesh.visible = !!acik;
      if (acik) ekr?.guncelle(true);
    },
    // arac-ic.js simidinin geometrisini aracın direksiyonuyla değiştir (eller, dönme ve kollar aynı kalır)
    direksiyonuGiydir(simit) {
      if (!simit?.geometry) return;
      simit.geometry.dispose();
      simit.geometry = gercekciDireksiyonGeometrisi(R, mobil ? 1 : 2, { ...tema, duzTaban: tema.duzTaban !== false });
      // düz taban: ellerin tuttuğu kenar (glb-surucu.js), simit ekseninde açıya göre yarıçap
      if (tema.duzTaban !== false) simit.userData.yaricap = (a) => Math.hypot(R * Math.cos(a), smax(R * Math.sin(a), -R * 0.84, 0.012));
    },
    ekranMesh, icAyna,
    olcu: { zL, yD, sz, sy },
    ekranYer: { g: { c: gC, t: gTab, w: gW, h: gH }, o: { c: oC, t: oTab, w: oW, h: oH } }, // ekranların yeri (araç ek cam/ışık kurabilsin)
  };
}
