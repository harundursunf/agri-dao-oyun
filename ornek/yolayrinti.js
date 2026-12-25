// Yol ayrıntısı: Doğu Anadolu kasaba yolları gibi çukurlar, yama asfalt, rögar kapakları, kasisler, toprak yolda
// tekerlek izi ve su birikintisi. Konumlar her açılışta aynı (konuma bağlı sayı). Çukur ve kasis araca hissettirilir:
// duzensizlik(x, z) → yüzeye eklenecek yükseklik farkı (m).
import * as THREE from './lib/three.module.js';

const H = (x, z, t) => {
  let h = Math.imul((Math.floor(x * 3.7) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 5.3) | 0) + t * 977, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
// sınıf başına 3 m'de bir olasılıklar: [çukur, yama, rögar]
const OLASILIK = { ana: [0.006, 0.012, 0.012], ara: [0.018, 0.02, 0.012], sokak: [0.03, 0.022, 0.01], servis: [0.035, 0.015, 0], toprak: [0.07, 0, 0] };
// kasaba içindeki toprak sokak: uyduda çevresindeki sıkışmış toprakla aynı, grimsi bej (köy yolunun kızılı değil)
export const kasabaToprak = (c) => { const r = new THREE.Color(c), h = r.getHSL({}); return r.setHSL(h.h, h.s * 0.48, h.l * 0.97); };
const PARCA = 640; // küçük ve çok sayıda: az çizim çağrısı için büyük parçalar

export function yolAyrintiKur(yollar, zemin, malzeme, { yolUst = 0.45, payi = {}, toprakRenk = null, kim = null } = {}) { // kim(x, z): orada üstte görünen yolun sırası (sahne.js kavşak kesmesi)
  const C = (h) => new THREE.Color(h);
  const CUKUR = C('#24262a'), CUKUR_KENAR = C('#55575b'), YAMA = [C('#303338'), C('#4d5056'), C('#3a3d42')], ROGAR = C('#2c2e30'), ROGAR_IC = C('#45474a');
  const KASIS_S = C('#e3b62c'), KASIS_K = C('#1e1e1e'), CAMUR = C('#6b5a44'), SU = C('#5f7378');
  const parcalar = new Map(), duzen = new Map(), D = 8;
  const top = (x, z) => {
    const k = Math.floor(x / PARCA) + ',' + Math.floor(z / PARCA);
    let t = parcalar.get(k);
    if (!t) parcalar.set(k, (t = { p: [], c: [], b: [], i: [], n: 0 }));
    return t;
  };
  let yTur = 1; // yol-malzeme.js niteliği (o, s, tur, w=0: yalnız doku ve ıslaklık; çizgi, iz ve büyük maske yok)
  const nokta = (t, x, y, z, c) => { t.p.push(x, y, z); t.c.push(c.r, c.g, c.b); t.b.push(0, 0, yTur, 0); return t.n++; };
  const kaydet = (x, z, r, f) => { // yükseklik farkı kaydı (kovaya)
    for (let a = Math.floor((x - r) / D); a <= Math.floor((x + r) / D); a++) for (let b = Math.floor((z - r) / D); b <= Math.floor((z + r) / D); b++) {
      const k = a + ',' + b; if (!duzen.has(k)) duzen.set(k, []); duzen.get(k).push(f);
    }
  };
  const yuzey = (x, z, s) => zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + (payi[s] ?? yolUst); // çizilen kaplamanın üstü
  // düzensiz çokgen (yelpaze): merkez + n köşe
  const leke = (x, z, r, yukseklik, renk, kenar, tohum, s, n = 9) => {
    const t = top(x, z), y0 = yuzey(x, z, s) + yukseklik, m = nokta(t, x, y0, z, renk), ilk = t.n;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r * (0.65 + 0.55 * H(x + i, z, tohum));
      const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
      nokta(t, px, yuzey(px, pz, s) + yukseklik, pz, kenar);
    }
    for (let i = 0; i < n; i++) t.i.push(m, ilk + ((i + 1) % n), ilk + i); // yukarı bakan sıra
  };
  const dortgen = (x, z, tx, tz, uz, en, yukseklik, renk, s) => { // yola hizalı dikdörtgen
    const t = top(x, z), nx = -tz, nz = tx, P = (a, b) => { const px = x + tx * a + nx * b, pz = z + tz * a + nz * b; return nokta(t, px, yuzey(px, pz, s) + yukseklik, pz, renk); };
    const a = P(-uz / 2, -en / 2), b = P(uz / 2, -en / 2), c = P(uz / 2, en / 2), d = P(-uz / 2, en / 2);
    t.i.push(a, c, b, a, d, c);
  };
  // toprak yolun teker izi: ortası koyu, kenarı yolun renginde eriyen kesintisiz şerit (uçlarda koyuluk ortak: basamak yok)
  const TOPRAK = toprakRenk ?? C('#97805d'), koyuluk = (x, z) => 0.8 - 0.34 * H(x, z, 12), izRenk = new THREE.Color();
  const iz = (x, z, tx, tz, b, u0, u1, k0, k1, s) => {
    const t = top(x, z), ilk = t.n, nx = -tz, nz = tx;
    for (const [u, k] of [[u0, k0], [u1, k1]]) for (const e of [-0.42, 0, 0.42]) { const px = x + tx * u + nx * (b + e), pz = z + tz * u + nz * (b + e); nokta(t, px, yuzey(px, pz, s) + 0.012, pz, e ? TOPRAK : izRenk.copy(TOPRAK).multiplyScalar(k)); }
    for (const a of [ilk, ilk + 1]) t.i.push(a, a + 1, a + 4, a, a + 4, a + 3);
  };
  let sayi = { cukur: 0, yama: 0, rogar: 0, kasis: 0, iz: 0 };
  for (const [no, y] of yollar.entries()) {
    if (y.k || y.s === 'yaya' || y.s === 'tas' || !OLASILIK[y.s]) continue;
    const [pC, pY, pR] = OLASILIK[y.s], yari = y.g / 2;
    yTur = y.s === 'toprak' ? 5 : 1;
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
          leke(cx, cz, r, 0.02, toprak ? (H(cx, cz, 6) < 0.5 ? SU : CAMUR) : CUKUR, toprak ? CAMUR : CUKUR_KENAR, 7, y.s);
          kaydet(cx, cz, r, (qx, qz) => { const d = Math.hypot(qx - cx, qz - cz); return d < r ? -der * (1 - (d / r) ** 2) : 0; });
          sayi.cukur++;
        } else if (r1 < pC + pY) { // yama asfalt
          dortgen(cx, cz, tx, tz, 1.5 + r2 * 3, 1 + H(cx, cz, 8) * 1.4, 0.015, YAMA[Math.floor(r2 * YAMA.length)], y.s);
          sayi.yama++;
        } else if (r1 < pC + pY + pR) { // rögar kapağı
          leke(cx, cz, 0.38, 0.018, ROGAR, ROGAR_IC, 9, y.s, 12);
          sayi.rogar++;
        }
        // mahalle aralarında kasis (yaklaşık 250–400 m'de bir, kavşak ortası değil)
        if (y.s === 'sokak' && s - sonKasis > 250 + r2 * 150 && u > 6 && u < L - 6 && H(x, z, 11) < 0.08) {
          sonKasis = s;
          const parca = Math.max(2, Math.round(y.g / 0.5));
          for (let k = 0; k < parca; k++) {
            const b0 = -yari + (k * y.g) / parca, b1 = b0 + y.g / parca;
            dortgen(x - tz * ((b0 + b1) / 2), z + tx * ((b0 + b1) / 2), tx, tz, 0.7, b1 - b0, 0.07, k % 2 ? KASIS_K : KASIS_S, y.s);
          }
          kaydet(x, z, yari + 0.5, (qx, qz) => { const a = (qx - x) * tx + (qz - z) * tz; return Math.abs(a) < 0.6 ? 0.07 * Math.cos((a / 0.6) * Math.PI * 0.5) : 0; });
          sayi.kasis++;
        }
        // toprak yolda iki tekerlek izi
        if (y.s === 'toprak') { const u1 = Math.min(1.5, L - u), son = u + 3 >= L, k0 = u < 2 ? 0.72 : koyuluk(Math.round(x - tx * 1.5), Math.round(z - tz * 1.5)), k1 = son ? 0.72 : koyuluk(Math.round(x + tx * 1.5), Math.round(z + tz * 1.5)); for (const b of [-0.8, 0.8]) iz(x, z, tx, tz, b, -1.5, u1, k0, k1, y.s); }
      }
    }
  }
  const meshler = [...parcalar.values()].filter((t) => t.n).map((t) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3));
    if (malzeme.userData?.yolCizgiGolgelendirici) g.setAttribute('yolB', new THREE.Float32BufferAttribute(t.b, 4));
    g.setIndex(t.i); g.computeVertexNormals(); g.computeBoundingSphere();
    return Object.assign(new THREE.Mesh(g, malzeme), { receiveShadow: true, name: 'yol_ayrinti' });
  });
  parcalar.clear(); // ham köşe listeleri bırakılır (duzensizlik kapanışı onları bellekte tutuyordu: telefonda ~35 MB)
  const duzensizlik = (x, z) => { let dy = 0; for (const f of duzen.get(Math.floor(x / D) + ',' + Math.floor(z / D)) ?? []) dy += f(x, z); return dy; };
  return { meshler, duzensizlik, sayi };
}
