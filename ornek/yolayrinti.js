// Yol ayrıntısı: Doğu Anadolu kasaba yolları gibi çukurlar, yama asfalt, rögar kapakları, kasisler, toprak yolda
// tekerlek izi ve su birikintisi. Konumlar her açılışta aynı (konuma bağlı sayı). Çukur ve kasis araca hissettirilir:
// duzensizlik(x, z) → yüzeye eklenecek yükseklik farkı (m).
import * as THREE from './lib/three.module.js';
import { YolToplayici, tonRenk, ETEK_TOZ } from './yol-malzeme.js';
import { YENI } from './ilce.js';

const H = (x, z, t) => {
  let h = Math.imul((Math.floor(x * 3.7) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 5.3) | 0) + t * 977, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
// sınıf başına 3 m'de bir olasılıklar: [çukur, yama, rögar]
const OLASILIK = { ana: [0.006, 0.006, 0.012], ara: [0.018, 0.01, 0.012], sokak: [0.03, 0.011, 0.01], servis: [0.035, 0.008, 0], toprak: [0.07, 0, 0] };
// kasaba içindeki toprak sokak: uyduda çevresindeki sıkışmış toprakla aynı, grimsi bej (köy yolunun kızılı değil)
export const kasabaToprak = (c) => { const r = new THREE.Color(c), h = r.getHSL({}); return r.setHSL(h.h, h.s * 0.48, h.l * 0.97); };
const PARCA = 640; // küçük ve çok sayıda: az çizim çağrısı için büyük parçalar

export function yolAyrintiKur(yollar, zemin, malzeme, { yolUst = 0.45, payi = {}, toprakRenk = null, kim = null, cizik = null, desen = null } = {}) { // kim(x, z): orada üstte görünen yolun sırası (sahne.js kavşak kesmesi) · cizik: asfalta çekilmiş bant ve oklar (cevre-yolu.js sehir.yolCizik) · desen(y, x, z): yolun o yerdeki { tur, s } niteliği
  const C = (h) => new THREE.Color(h);
  const CUKUR = C('#24262a'), CUKUR_KENAR = C('#55575b'), YAMA = [C('#303338'), C('#4d5056'), C('#3a3d42')], ROGAR = C('#2c2e30'), ROGAR_IC = C('#45474a');
  const KASIS_S = C('#e3b62c'), KASIS_K = C('#1e1e1e'), CAMUR = C('#6b5a44'), SU = C('#5f7378');
  const parcalar = new Map(), duzen = new Map(), D = 8;
  const top = (x, z) => {
    const k = Math.floor(x / PARCA) + ',' + Math.floor(z / PARCA);
    let t = parcalar.get(k);
    if (!t) parcalar.set(k, (t = new YolToplayici()));
    return t;
  };
  let yTur = 1, kur = 0; // yol-malzeme.js niteliği (o, s, tur, w=0: yalnız doku ve ıslaklık; çizgi, iz ve büyük maske yok); kur = 1: kışın kürenen ana yolun üstünde (Doğubayazıt), kar örtmez
  const nokta = (t, x, y, z, c) => t.nokta(x, y, z, c, kur, 0, yTur, 0);
  const kaydet = (x, z, r, f) => { // yükseklik farkı kaydı (kovaya)
    for (let a = Math.floor((x - r) / D); a <= Math.floor((x + r) / D); a++) for (let b = Math.floor((z - r) / D); b <= Math.floor((z + r) / D); b++) {
      const k = a + ',' + b; if (!duzen.has(k)) duzen.set(k, []); duzen.get(k).push(f);
    }
  };
  const yuzey = (x, z, s) => zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + (payi[s] ?? yolUst); // çizilen kaplamanın üstü
  // düzensiz çokgen (yelpaze): merkez + n köşe
  const leke = (x, z, r, yukseklik, renk, kenar, tohum, s, n = 9, daire = false) => {
    const t = top(x, z), y0 = yuzey(x, z, s) + yukseklik, m = nokta(t, x, y0, z, renk), ilk = t.n;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = daire ? r * 0.9 : r * (0.65 + 0.55 * H(x + i, z, tohum));
      const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
      nokta(t, px, yuzey(px, pz, s) + yukseklik, pz, kenar);
    }
    for (let i = 0; i < n; i++) t.ucgen(m, ilk + ((i + 1) % n), ilk + i); // yukarı bakan sıra
  };
  const dortgen = (x, z, tx, tz, uz, en, yukseklik, renk, s) => { // yola hizalı dikdörtgen
    const t = top(x, z), nx = -tz, nz = tx, P = (a, b) => { const px = x + tx * a + nx * b, pz = z + tz * a + nz * b; return nokta(t, px, yuzey(px, pz, s) + yukseklik, pz, renk); };
    const a = P(-uz / 2, -en / 2), b = P(uz / 2, -en / 2), c = P(uz / 2, en / 2), d = P(-uz / 2, en / 2);
    t.ucgen(a, c, b); t.ucgen(a, d, c);
  };
  // yama: köşesi iyice yuvarlak, kenarı eğri büğrü dolu alan (cetvelle kesilmiş dikdörtgen gibi duruyordu)
  const YAMA_K = Array.from({ length: 12 }, (_, k) => { const a = ((k + 0.5) / 12) * Math.PI * 2, us = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.55); return [us(Math.cos(a)), us(Math.sin(a))]; });
  const yamaCiz = (x, z, tx, tz, uz, en, yukseklik, renk, s) => {
    const t = top(x, z), N = YAMA_K.map(([i, j], k) => { const a = (i * uz) / 2 + (H(x + k, z, 21) - 0.5) * 0.3, b = (j * en) / 2 + (H(x, z + k, 22) - 0.5) * 0.2, px = x + tx * a - tz * b, pz = z + tz * a + tx * b; return nokta(t, px, yuzey(px, pz, s) + yukseklik, pz, renk); });
    for (let k = 1; k < 11; k++) t.ucgen(N[0], N[k + 1], N[k]);
  };
  // toprak yolun teker izi: ortası koyu, kenarı yolun renginde eriyen kesintisiz şerit (uçlarda koyuluk ortak: basamak yok)
  const TOPRAK = toprakRenk ?? C('#97805d'), koyuluk = (x, z) => 0.8 - 0.34 * H(x, z, 12), izRenk = new THREE.Color();
  const iz = (x, z, tx, tz, b, u0, u1, k0, k1, s) => {
    const t = top(x, z), ilk = t.n, nx = -tz, nz = tx;
    for (let q = 0; q < 2; q++) for (let j = -1; j < 2; j++) { const u = q ? u1 : u0, k = q ? k1 : k0, e = j * 0.42, px = x + tx * u + nx * (b + e), pz = z + tz * u + nz * (b + e); nokta(t, px, yuzey(px, pz, s) + 0.012, pz, e ? TOPRAK : izRenk.copy(TOPRAK).multiplyScalar(k)); }
    for (let a = ilk; a <= ilk + 1; a++) { t.ucgen(a, a + 1, a + 4); t.ucgen(a, a + 4, a + 3); }
  };
  // Doğubayazıt kasisi: asfalttan, kesiti yuvarlak (araca hissettirilen eğriyle aynı), uçları yola iner; sarı boyası soluk ve tozlu, tekerlek izinde silinmiş
  const KASIS_D = C('#c2a052'), KASIS_TOZ = new THREE.Color(...ETEK_TOZ), _k = new THREE.Color();
  const kasisPay = (b, w) => Math.max(0, Math.min(1, (w - Math.abs(b)) / 0.4)), kasisKot = (a) => (Math.abs(a) < 0.6 ? 0.07 * Math.cos((a / 0.6) * Math.PI * 0.5) : 0);
  const kasisCiz = (x, z, tx, tz, w, kok) => { // w: kasisin yarı eni; iki dilim (~0,5 m) bir şerit: sarı, çıplak asfalt
    const t = top(x, z), N = Math.max(4, Math.round(w * 4)) * 2, teker = w < 2.9 ? [0.8] : [w / 2 - 0.78, w / 2 + 0.78];
    for (let k = 0; k < N; k++) {
      const ilk = t.n;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
        const b = -w + ((k + j) * 2 * w) / N, a = (i - 2) * 0.3, px = x + tx * a - tz * b, pz = z + tz * a + tx * b, n = H(px, pz, 31), dip = i % 4 === 0;
        let e = 0; for (const m of teker) e = Math.max(e, Math.exp(-(((Math.abs(b) - m) / 0.34) ** 2)));
        _k.copy(kok).multiplyScalar(0.9 + 0.14 * n - 0.1 * e);
        if ((k >> 1) & 1) _k.lerp(KASIS_D, (0.5 + 0.35 * n) * (1 - 0.92 * e) * (dip ? 0.45 : 1));
        _k.lerp(KASIS_TOZ, dip ? 0.4 : 0.1 + 0.12 * n * (1 - e));
        nokta(t, px, yuzey(px, pz, 'sokak') + 0.014 + kasisKot(a) * kasisPay(b, w), pz, _k);
      }
      for (let i = ilk; i < ilk + 4; i++) { t.ucgen(i, i + 6, i + 1); t.ucgen(i, i + 5, i + 6); }
    }
  };
  let sayi = { cukur: 0, yama: 0, rogar: 0, kasis: 0, iz: 0 };
  // rengi ölçülmüş yolda (y.ton) yama ve çukur yolun kendi tonundan koyulur: açık, tozlu sokakta kapkara leke durmuyor
  const _t = {}, _r = new THREE.Color(), tonda = (y, s, k, koyu, pay) => { if (!y.ton) return null; tonRenk(y.ton, s, _t); const c = _r.clone(); c.r = (_t.r * (1 - pay) + koyu * pay) * k; c.g = (_t.g * (1 - pay) + koyu * 0.98 * pay) * k; c.b = Math.min(c.r * 0.97, (_t.b * (1 - pay) + koyu * 0.95 * pay) * k); return c; };
  for (const [no, y] of yollar.entries()) {
    if (y.k || y.s === 'yaya' || y.s === 'tas' || !OLASILIK[y.s]) continue;
    const [pC, pY, pR] = y.yt >= 16 ? [0, 0, OLASILIK[y.s][2]] : OLASILIK[y.s], yari = y.g / 2;
    yTur = y.s === 'toprak' ? 5 : 1; kur = YENI && (y.yt ? y.yt >= 2 && y.yt !== 15 : y.s === 'ana' || y.s === 'ara') ? 1 : 0; // yol-malzeme.js YOL_TUR (15: kaldırımsız ara sokak)
    let s = 0, sonKasis = -200;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let u = 1.5; u < L; u += 3, s += 3) {
        const x = ax + tx * u, z = az + tz * u, r1 = H(x, z, 1), r2 = H(z, x, 2), yan = (H(x, z, 3) * 2 - 1) * Math.max(0, yari - 0.9);
        const cx = x - tz * yan, cz = z + tx * yan;
        if (kim && (y.s === 'toprak' || r1 < pC + pY + pR) && kim(cx, cz) !== no) continue; // kavşakta üstün yolun altında kalan yer: öbür yolun yaması, çukuru, teker izi üstüne binmesin
        if (r1 < pC) { // çukur (toprak yolda çamurlu birikinti)
          const r = 0.35 + H(cx, cz, 4) * 0.6, der = 0.05 + H(cx, cz, 5) * 0.07, toprak = y.s === 'toprak';
          if (toprak && YENI) { const kok = tonda(y, s, 1, 0, 0) ?? TOPRAK; leke(cx, cz, r, 0.02, kok.clone().multiplyScalar(0.7 + 0.12 * H(cx, cz, 6)), kok, 7, y.s); } // kuru çukur: ortası koyu, kenarı yolun renginde erir (köşeli çamur lekesi yamaya benziyordu)
          else leke(cx, cz, r, 0.02, toprak ? (H(cx, cz, 6) < 0.5 ? SU : CAMUR) : tonda(y, s, 0.62, 0.03, 0.35) ?? CUKUR, toprak ? CAMUR : tonda(y, s, 0.86, 0.05, 0.12) ?? CUKUR_KENAR, 7, y.s);
          kaydet(cx, cz, r, (qx, qz) => { const d = Math.hypot(qx - cx, qz - cz); return d < r ? -der * (1 - (d / r) ** 2) : 0; });
          sayi.cukur++;
        } else if (r1 < pC + pY) { // yama asfalt
          yamaCiz(cx, cz, tx, tz, 1.5 + r2 * 3, 1 + H(cx, cz, 8) * 1.4, 0.015, tonda(y, s, 1, 0.045, 0.16 + 0.2 * H(cz, cx, 14)) ?? YAMA[Math.floor(r2 * YAMA.length)], y.s);
          sayi.yama++;
        } else if (r1 < pC + pY + pR) { // rögar kapağı
          leke(cx, cz, 0.38, 0.018, ROGAR, ROGAR_IC, 9, y.s, 12, y.yt >= 16); // Tutak'ın parke sokağında tam yuvarlak: eğri kenarlısı toprak yığını gibi duruyordu
          sayi.rogar++;
        }
        // mahalle aralarında kasis (yaklaşık 250–400 m'de bir, kavşak ortası değil)
        if (YENI) {
          if (y.s === 'sokak' && s - sonKasis > 300 + r2 * 200 && u > 6 && u < L - 6 && H(x, z, 11) < 0.08 && (!kim || [-5, 0, 5].every((e) => kim(x + tx * e, z + tz * e) === no))) {
            sonKasis = s; sayi.kasis++;
            const w = yari - (y.duz ? 0.45 : 0.1);
            kasisCiz(x, z, tx, tz, w, tonda(y, s, 0.84, 0.05, 0.12) ?? C('#6a665d'));
            kaydet(x, z, yari + 0.5, (qx, qz) => kasisKot((qx - x) * tx + (qz - z) * tz) * kasisPay((qz - z) * tx - (qx - x) * tz, w));
          }
        } else if (y.s === 'sokak' && s - sonKasis > 250 + r2 * 150 && u > 6 && u < L - 6 && H(x, z, 11) < 0.08) {
          sonKasis = s;
          const parca = Math.max(2, Math.round(y.g / 0.5));
          for (let k = 0; k < parca; k++) {
            const b0 = -yari + (k * y.g) / parca, b1 = b0 + y.g / parca;
            dortgen(x - tz * ((b0 + b1) / 2), z + tx * ((b0 + b1) / 2), tx, tz, 0.7, b1 - b0, 0.07, k % 2 ? KASIS_K : KASIS_S, y.s);
          }
          kaydet(x, z, yari + 0.5, (qx, qz) => { const a = (qx - x) * tx + (qz - z) * tz; return Math.abs(a) < 0.6 ? 0.07 * Math.cos((a / 0.6) * Math.PI * 0.5) : 0; });
          sayi.kasis++;
        }
        // toprak yolda iki tekerlek izi (Doğubayazıt'ta gölgelendirici çizer: yol-malzeme.js tür 5)
        if (y.s === 'toprak' && !YENI) { const u1 = Math.min(1.5, L - u), son = u + 3 >= L, k0 = u < 2 ? 0.72 : koyuluk(Math.round(x - tx * 1.5), Math.round(z - tz * 1.5)), k1 = son ? 0.72 : koyuluk(Math.round(x + tx * 1.5), Math.round(z + tz * 1.5)); for (const b of [-0.8, 0.8]) iz(x, z, tx, tz, b, -1.5, u1, k0, k1, y.s); }
      }
    }
  }
  // asfalta çekilmiş boya: { x, z, tx, tz, uz, en, r } yola hizalı dikdörtgen (yüzeyin kırığına uysun diye en çok 1,6 × 2,6 m'lik gözlerle) ya da { p: [x, z, …], r } dışbükey çokgen
  if (cizik) { yTur = 1; kur = YENI ? 1 : 0; const BOYA_Y = 0.018; for (const c of cizik) {
    _r.setRGB(c.r[0], c.r[1], c.r[2]);
    if (c.p) { const t = top(c.p[0], c.p[1]), n = c.p.length / 2, N = []; let alan = 0; for (let i = 0; i < n; i++) { const x = c.p[i * 2], z = c.p[i * 2 + 1], j = ((i + 1) % n) * 2; alan += x * c.p[j + 1] - c.p[j] * z; N.push(nokta(t, x, yuzey(x, z, 'ana') + BOYA_Y, z, _r)); } if (alan > 0) N.reverse(); for (let i = 2; i < n; i++) t.ucgen(N[0], N[i - 1], N[i]); continue; }
    const t = top(c.x, c.z), nu = Math.max(1, Math.ceil(c.uz / 1.6)), nv = Math.max(1, Math.ceil(c.en / 2.6)), ilk = t.n, ds = c.y && desen ? desen(c.y, c.x, c.z) : null; // ds: bant yolun kendi köşe niteliğini taşır
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = (i / nu - 0.5) * c.uz, b = (j / nv - 0.5) * c.en, x = c.x + c.tx * a - c.tz * b, z = c.z + c.tz * a + c.tx * b, y = yuzey(x, z, 'ana') + BOYA_Y; if (ds) t.nokta(x, y, z, _r, b, ds.s + a, ds.tur, c.y.g / 2); else nokta(t, x, y, z, _r); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = ilk + i * (nv + 1) + j, b = a + nv + 1; t.ucgen(a, b + 1, b); t.ucgen(a, a + 1, b + 1); }
  } }
  const meshler = [...parcalar.values()].filter((t) => t.n).map((t) => {
    const g = t.geometri(!!malzeme.userData?.yolCizgiGolgelendirici);
    return Object.assign(new THREE.Mesh(g, malzeme), { receiveShadow: true, name: 'yol_ayrinti' });
  });
  parcalar.clear(); // ham köşe listeleri bırakılır (duzensizlik kapanışı onları bellekte tutuyordu: telefonda ~35 MB)
  const duzensizlik = (x, z) => { let dy = 0; for (const f of duzen.get(Math.floor(x / D) + ',' + Math.floor(z / D)) ?? []) dy += f(x, z); return dy; };
  return { meshler, duzensizlik, sayi };
}
