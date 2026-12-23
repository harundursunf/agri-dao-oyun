// Ağrı Dağı'nın yakın arazisi: veri/dag.bin'in (498×371, 45 m) aynı üçgenleri; Izgara.yukseklik ile fark yok.
// Ağ ekran kartında kurulur: 16 hücrelik karolar, yükseklik dokudan (R32F) okunur; sıklık başına bir çizim, belleği ~2 MB. KAZI kutusunun içi boş kalır.
//
// ORTAK YÜZEY (buzul, uçurum ve ötekiler için):
//   import { agriYuzeyi } from './agridagi-arazi.js';      // ya da T.parca.arazi.yuzey(malzeme, secenek)
//   const m = agriYuzeyi(AYAR.malzeme?.('arazi', { vertexColors: false }, THREE), { mobil: T.mobil, agNormal: true });
//     malzeme  : 'arazi' malzemesi (dokuEkle'li). Köşe rengi GEREKMEZ, konum dünya ekseninden okunur (ağın position'ı serbest; döndürme ve ölçek yok sayılmaz).
//     agNormal : true → ağın kendi normali (ince ağ, dik duvar); false → 45 m'lik arazinin normali (araziyle birebir aynı ışık)
//     kar      : false → kalan kar ve buz çizilmez (çıplak kaya)      kenar: false → kutu kenarında genel araziye karışmaz
//   T.parca.arazi.kar(x, z) 0..1: yazın da karlı yer (T.buz + 3.900 m üstündeki kayak yamacı)      T.parca.arazi.tas(x, z) 0..1: taşlık payı (lav akıntısının sırtı, kenarı)
// Renk: uydudaki yaz sonu yüzeyi (agridagi-renk.jpg), yakında fotoğraf dokularının aydınlığı ve yükseklik kuşakları. Rölyef eğimi gürültü dokusunun kendi türevinden (dFdx yok).
import * as THREE from './lib/three.module.js';
import { AYAR, karistir } from './sahne.js';
import { doku } from './varlik.js';
import { TARLA_U } from './tarla-ortu.js';
import { AGRIDAGI, AGRIDAGI_KUTU as B, KAZI, KORU, KAR_SINIRI, MEVSIM_KAR, gurultu, smo, kutuUzak } from './agridagi-yer.js';
import { mevsimKarGLSL } from './agridagi-uzak.js';

const NX = B.nx, NZ = B.nz, DX = B.dx, DZ = B.dz, KARO = 16;
export const MERKEZ = { x: B.x0 + (NX - 1) * DX / 2, y: 3000, z: B.z0 + (NZ - 1) * DZ / 2 }; // ağ buna göre: dünya kökünden 25 km uzakta titremesin
const nefes = () => new Promise((r) => setTimeout(r, 0));
const dilimleyici = (ms) => { let t = performance.now(); return () => { if (performance.now() - t < ms) return null; return nefes().then(() => { t = performance.now(); }); }; }; // kare donmasın: ms dolunca sırayı bırak

// ---------- ortak değerler ----------
// ölçekler: [metre x, metre z, dönüş]. Birbirinin katı değil: yineleme üst üste binmez
const OLCEK = { gB: [416, 416, 0.37], gO: [78, 78, 1.1], gI: [13.6, 13.6, 2.3], d1: [3.3, 3.3, 0], d2: [23.7, 23.7, 0.64], d3: [171, 171, 1.9], ruz: [57, 23, 0.35], m1: [4.7, 4.7, 0.9], m2: [21, 21, 2.7], ott: [3.9, 3.9, 1.6] }, OAD = Object.keys(OLCEK), YAN = 7.1;
export const AGRI_U = { tAgH: { value: null }, tAgY: { value: null }, tAgK: { value: null }, tAgR: { value: null }, tAgG: { value: null }, tAgDet: { value: null }, tAgDetN: { value: null }, tAgMol: { value: null }, uAgFoto: { value: 0 }, uAgO: { value: new THREE.Vector2() }, uAgOfs: { value: OAD.map(() => new THREE.Vector2()) }, uAgYan: { value: new THREE.Vector2() }, uAgGir: { value: 1 }, uAgKat: { value: 1.5 }, uAgOt: { value: new THREE.Vector3(1, 1, 1) }, uAgOtY: { value: 1 } };
// otun uydudaki yaz sonu rengine oranı ve kapladığı yer, mevsime göre (TARLA_U sırası: ilkbahar, yaz, sonbahar, kış)
const OT = [[[0.70, 0.98, 0.52], 1.18], [[1.07, 1.02, 0.72], 1.0], [[1.14, 1.0, 0.72], 0.92], [[1.02, 0.96, 0.86], 0.85]];
// döşeme koordinatının başlangıcı kameraya yakın durur (40 m'lik adım): 25 km ötede float 2 mm'ye yuvarlanıyor, doku basamaklanıyordu
function yerelBaslangic(x, z) {
  const ox = Math.round(x / 40) * 40, oz = Math.round(z / 40) * 40, o = AGRI_U.uAgO.value; if (ox === o.x && oz === o.y) return; o.set(ox, oz);
  OAD.forEach((ad, i) => { const [mx, mz, a] = OLCEK[ad], c = Math.cos(a), s = Math.sin(a), u = (c * ox + s * oz) / mx, v = (-s * ox + c * oz) / mz; AGRI_U.uAgOfs.value[i].set(u - Math.floor(u), v - Math.floor(v)); });
  AGRI_U.uAgYan.value.set(ox / YAN - Math.floor(ox / YAN), oz / YAN - Math.floor(oz / YAN));
}

// ---------- hazır dokular ----------
// Döşenebilir gürültü (Perlin, 5 kat): R değer (sapma ~0,25), GB türevi (döşeme birimi başına), A ayrı, yumuşak gürültü. Uzakta mip ortalaması kendiliğinden sıfıra gider: titremez
async function gurultuDokusu(dilim) {
  const N = 256, V = new Float32Array(N * N * 4), kat = async (ilk, n, tohum, kanal, turev) => {
    for (let o = 0, a = 1; o < n; o++, a *= 0.5) {
      const h = ilk << o, G = new Float32Array(h * h * 2); let t = tohum + o * 101; for (let i = 0; i < h * h; i++) { t = (t + 0x6d2b79f5) >>> 0; let q = Math.imul(t ^ (t >>> 15), 1 | t); q ^= q + Math.imul(q ^ (q >>> 7), 61 | q); const w = (((q ^ (q >>> 14)) >>> 0) / 4294967296) * Math.PI * 2; G[i * 2] = Math.cos(w); G[i * 2 + 1] = Math.sin(w); }
      for (let y = 0; y < N; y++) { const fy = ((y + 0.5) / N) * h, j = Math.floor(fy), v = fy - j, j1 = (j + 1) % h, sv = v * v * v * (v * (v * 6 - 15) + 10), dv = 30 * v * v * (v * (v - 2) + 1);
        for (let x = 0; x < N; x++) {
          const fx = ((x + 0.5) / N) * h, i = Math.floor(fx), u = fx - i, i1 = (i + 1) % h, su = u * u * u * (u * (u * 6 - 15) + 10), a0 = (j * h + i) * 2, b0 = (j * h + i1) * 2, c0 = (j1 * h + i) * 2, d0 = (j1 * h + i1) * 2;
          const va = G[a0] * u + G[a0 + 1] * v, vb = G[b0] * (u - 1) + G[b0 + 1] * v, vc = G[c0] * u + G[c0 + 1] * (v - 1), vd = G[d0] * (u - 1) + G[d0 + 1] * (v - 1), k = va - vb - vc + vd, p = (y * N + x) * 4;
          V[p + kanal] += a * (va + su * (vb - va) + sv * (vc - va) + su * sv * k); if (!turev) continue; const du = 30 * u * u * (u * (u - 2) + 1);
          for (let e = 0; e < 2; e++) V[p + 1 + e] += a * h * (G[a0 + e] + su * (G[b0 + e] - G[a0 + e]) + sv * (G[c0 + e] - G[a0 + e]) + su * sv * (G[a0 + e] - G[b0 + e] - G[c0 + e] + G[d0 + e]) + (e ? dv * (su * k + vc - va) : du * (sv * k + vb - va)));
        } if ((y & 15) === 15) { const b = dilim(); if (b) await b; } }
    }
  };
  await kat(8, 5, 11, 0, true); await kat(8, 2, 4242, 3, false); let b = dilim(); if (b) await b;
  let sR = 0, sA = 0; for (let k = 0; k < V.length; k += 4) { sR += V[k] ** 2; sA += V[k + 3] ** 2; } sR = 0.25 / Math.sqrt(sR / (N * N)); sA = 0.25 / Math.sqrt(sA / (N * N)); for (let k = 0; k < V.length; k += 4) { V[k] *= sR; V[k + 1] *= sR; V[k + 2] *= sR; V[k + 3] *= sA; } b = dilim(); if (b) await b;
  const M = []; for (let n = N, D = V; ; n >>= 1) { // mipler elle: yarım duyarlıklı dokuda generateMipmap her telefonda yok
    const H = new Uint16Array(D.length); for (let k = 0; k < D.length; k++) H[k] = THREE.DataUtils.toHalfFloat(D[k]); M.push({ data: H, width: n, height: n }); if (n === 1) break; b = dilim(); if (b) await b;
    const m = n >> 1, E = new Float32Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let e = 0; e < 4; e++) { const k = (y * 2 * n + x * 2) * 4 + e; E[(y * m + x) * 4 + e] = (D[k] + D[k + 4] + D[k + n * 4] + D[k + n * 4 + 4]) / 4; } D = E;
  }
  const t = new THREE.DataTexture(M[0].data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.mipmaps = M; t.generateMipmaps = false; return { t: ayarla(t, 'agri_gurultu', 4), V };
}
// Döşenebilir moloz: kenarları kırık, çok köşeli, boy boy taşlar (ağırlıklı Voronoi). R kabarıklık, GB eğim (±2), A taşın numarası (kaçının görüneceğini gölgelendirici seçer)
async function molozDokusu(G, mobil, dilim) { // G: gurultuDokusu'nun ham değerleri (256², 4 kanal)
  const N = mobil ? 256 : 512, C = 18, H = new Float32Array(N * N), I = new Uint8Array(N * N), D = new Uint8Array(N * N * 4), S = new Float32Array(C * C * 7); let t = 77; const r = () => { t = (t + 0x6d2b79f5) >>> 0; let q = Math.imul(t ^ (t >>> 15), 1 | t); q ^= q + Math.imul(q ^ (q >>> 7), 61 | q); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < C * C; k++) { const a = r() * 6.283, e = r() * 0.5, b = r(); S.set([r(), r(), b * b * 0.85, Math.cos(a) * e, Math.sin(a) * e, 0.35 + 0.45 * b + 0.2 * r(), r()], k * 7); }
  const g = (x, z) => { const u = x * 256 - 0.5, v = z * 256 - 0.5, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, A = G[((j & 255) * 256 + (i & 255)) * 4], B = G[((j & 255) * 256 + ((i + 1) & 255)) * 4], E = G[(((j + 1) & 255) * 256 + (i & 255)) * 4], F = G[(((j + 1) & 255) * 256 + ((i + 1) & 255)) * 4]; return (A * (1 - p) + B * p) * (1 - q) + (E * (1 - p) + F * p) * q; };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N, v = (y + 0.5) / N, n1 = g(u, v), n2 = g(v + 0.37, u + 0.61), px = u * C + n1 * 0.85, py = v * C + n2 * 0.85, ci = Math.floor(px), cj = Math.floor(py); let f1 = 1e9, f2 = 1e9, k1 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = (((cj + b + C + C) % C) * C + ((ci + a + C + C) % C)) * 7, sx = ci + a + S[k], sy = cj + b + S[k + 1], q = (px - sx) * (px - sx) + (py - sy) * (py - sy) - S[k + 2]; if (q < f1) { f2 = f1; x2 = x1; y2 = y1; f1 = q; k1 = k; x1 = sx; y1 = sy; } else if (q < f2) { f2 = q; x2 = sx; y2 = sy; } }
      const e = (f2 - f1) / (2 * Math.hypot(x1 - x2, y1 - y2) + 0.05), w = Math.min(1, Math.max(0, e - 0.04) / 0.30), o = y * N + x; H[o] = w * (2 - w) * (S[k1 + 5] + (px - x1) * S[k1 + 3] + (py - y1) * S[k1 + 4] + n2 * 0.35); I[o] = Math.min(255, S[k1 + 6] * 256); // e: iki taşın sınırına uzaklık (hücre)
    }
    const b = dilim(); if (b) await b;
  }
  const K = (N / C) / 2, kod = (q) => Math.max(0, Math.min(255, Math.round((q * K * 0.42 * 0.25 + 0.5) * 255))); // 0,42: taşlar yayvan
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) { const o = y * N + x; D[o * 4] = Math.max(0, Math.min(255, H[o] * 255)); D[o * 4 + 1] = kod(H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)]); D[o * 4 + 2] = kod(H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]); D[o * 4 + 3] = I[o]; } if ((y & 31) === 31) { const b = dilim(); if (b) await b; } }
  const w = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); w.generateMipmaps = true; return ayarla(w, 'agri_moloz', mobil ? 2 : 8);
}
function ayarla(t, ad, aniso) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.name = ad; t.needsUpdate = true; return t; }
// Fotoğraf dokuları (CC0) tek dokuda: R çakıllı toprak (ambientCG Ground081), G kaya (Poly Haven rock_face_03), B kısa ot (forrest_ground_01): ortalaması 1 olan aydınlık, karekökü / 2;
// A: toprağın sıcaklığı. İkinci doku: RG toprağın, BA kayanın eğimi (x doğu, z güney). Bir okumada üçü birden gelir
let fotoIstek = null;
const fotoYukle = (mobil) => (fotoIstek ??= (async () => {
  const L = await Promise.all([doku('toprak_yol_renk'), doku('saray_kaya_renk'), doku('cayir_renk'), doku('toprak_yol_normal', { renk: false }), doku('saray_kaya_normal', { renk: false })]); if (!L.every((t) => t?.image)) return;
  const n = mobil ? 512 : 1024, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), q = c.getContext('2d', { willReadFrequently: true }), R = new Uint8Array(n * n * 4), S = new Uint8Array(n * n * 4), DOG = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const oku = async (t) => { await t.image.decode?.().catch(() => {}); await nefes(); q.drawImage(t.image, 0, 0, n, n); return q.getImageData(0, 0, n, n).data; }, PAY = 1 << 18;
  for (let e = 0; e < 3; e++) {
    const p = await oku(L[e]); let o = 0, w = 0, s = 0; for (let k = 0; k < p.length; k += 4 * 61) { o += 0.3 * DOG[p[k]] + 0.59 * DOG[p[k + 1]] + 0.11 * DOG[p[k + 2]]; w += p[k] - p[k + 2]; s++; } o /= s; w /= s;
    for (let k = 0; k < p.length; k += 4) { R[k + e] = Math.min(255, Math.sqrt((0.3 * DOG[p[k]] + 0.59 * DOG[p[k + 1]] + 0.11 * DOG[p[k + 2]]) / (4 * o)) * 255); if (e === 0) R[k + 3] = Math.max(0, Math.min(255, 128 + (p[k] - p[k + 2] - w) * 1.5)); if ((k >> 2) % PAY === PAY - 1) await nefes(); }
  }
  for (let e = 0; e < 2; e++) { const p = await oku(L[3 + e]); for (let k = 0; k < p.length; k += 4) { S[k + e * 2] = p[k]; S[k + e * 2 + 1] = 255 - p[k + 1]; } await nefes(); }
  c.width = c.height = 1; const kur = (D, ad) => { const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.generateMipmaps = true; return ayarla(t, ad, mobil ? 2 : 8); };
  AGRI_U.tAgDet.value = kur(R, 'agri_detay'); AGRI_U.tAgDetN.value = kur(S, 'agri_detay_egim'); AGRI_U.uAgFoto.value = 1;
})().catch((h) => console.warn('ağrı dağı dokuları', h)));

// ---------- araziden çıkan haritalar ----------
const kik = (v, n) => (v < 0 ? 0 : v > n ? n : v);
// 2r+1 genişlikte kutu ortalaması (iki geçiş)
function kutuOrt(h, r) {
  const A = new Float32Array(NX * NZ), C = new Float32Array(NX * NZ), n = 2 * r + 1;
  for (let j = 0; j < NZ; j++) { let s = 0; const o = j * NX; for (let e = -r; e <= r; e++) s += h[o + kik(e, NX - 1)]; for (let i = 0; i < NX; i++) { A[o + i] = s / n; s += h[o + kik(i + r + 1, NX - 1)] - h[o + kik(i - r, NX - 1)]; } }
  for (let i = 0; i < NX; i++) { let s = 0; for (let e = -r; e <= r; e++) s += A[kik(e, NZ - 1) * NX + i]; for (let j = 0; j < NZ; j++) { C[j * NX + i] = s / n; s += A[kik(j + r + 1, NZ - 1) * NX + i] - A[kik(j - r, NZ - 1) * NX + i]; } }
  return C;
}
// yazın da karlı kalan kayak yamacı: zirve → zirveYakin → kayak → en dik iniş (slalom ve pist bu hatta) 3.900 m'ye kadar. (x, z, y) → 0..1
export function kayakKari(yuk) {
  const N = Object.fromEntries(KORU.map((k) => [k.ad, k])), H = [[N.zirve.x, N.zirve.z], [N.zirveYakin.x, N.zirveYakin.z], [N.kayak.x, N.kayak.z]]; let [x, z] = H[2];
  for (let i = 0; i < 80 && yuk(x, z) > KAR_SINIRI - 90; i++) { const gx = yuk(x + 45, z) - yuk(x - 45, z), gz = yuk(x, z + 45) - yuk(x, z - 45), L = Math.hypot(gx, gz) || 1; x -= (gx / L) * 30; z -= (gz / L) * 30; if (i % 3 === 2) H.push([x, z]); }
  const uzak = (X, Z) => { let en = Infinity; for (let i = 1; i < H.length; i++) { const [ax, az] = H[i - 1], ex = H[i][0] - ax, ez = H[i][1] - az, t = Math.min(1, Math.max(0, ((X - ax) * ex + (Z - az) * ez) / (ex * ex + ez * ez))); en = Math.min(en, Math.hypot(ax + ex * t - X, az + ez * t - Z)); } return en; };
  return Object.assign((X, Z, Y) => (Y < KAR_SINIRI - 110 || Math.abs(X - 14300) > 1500 || Z > -17500 ? 0 : (1 - smo(200, 470, uzak(X, Z) + gurultu(X / 130, Z / 130) * 90)) * smo(KAR_SINIRI - 95, KAR_SINIRI - 25, Y + gurultu(X / 90 + 5, Z / 90) * 22)), { hat: H });
}
// tAgY: RG yüzey normali (x, z) · B taşlık payı (lav akıntısının sırtı ve dik kenarı, çıplak örtü, yükseklik) · A yazın kalan kar ve buz
export async function haritalar(T, dilim) {
  const h = T.h, V = T.V ?? {}, n = NX * NZ, Y = new Uint8Array(n * 4), o1 = kutuOrt(h, 1); let b = dilim(); if (b) await b; const o2 = kutuOrt(h, 2); b = dilim(); if (b) await b; const o5 = kutuOrt(h, 5); b = dilim(); if (b) await b; const cip = V.ortu ? kutuOrt(Float32Array.from(V.ortu, (s) => (s === 60 ? 1 : 0)), 1) : null; b = dilim(); if (b) await b;
  const iz = (x, z) => { const fx = Math.min(NX - 1.001, Math.max(0, (x - B.x0) / DX)), fz = Math.min(NZ - 1.001, Math.max(0, (z - B.z0) / DZ)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + NX] * (1 - u) + h[k + NX + 1] * u) * v; }, kayak = kayakKari(iz), kab = (i, j) => { const k = kik(j, NZ - 1) * NX + kik(i, NX - 1); return o1[k] - o5[k]; };
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = B.x0 + i * DX, z = B.z0 + j * DZ, y = h[k], gx = (h[j * NX + kik(i + 1, NX - 1)] - h[j * NX + kik(i - 1, NX - 1)]) / (2 * DX), gz = (h[kik(j + 1, NZ - 1) * NX + i] - h[kik(j - 1, NZ - 1) * NX + i]) / (2 * DZ), tan = Math.hypot(gx, gz), s = 1 / Math.hypot(tan, 1);
      const k1 = y - o1[k], k2 = y - o2[k], k5 = o1[k] - o5[k], kenar = Math.hypot(kab(i + 1, j) - kab(i - 1, j), kab(i, j + 1) - kab(i, j - 1)) / (2 * DX); // akıntı: çevresinden yüksek sırt; kenarı: çevrenin genel eğiminden sapan dik yüz
      let tas = 0.06 + 0.34 * smo(1.5, 11, k5) + 0.20 * smo(1, 8, k2) + 0.12 * smo(0.5, 4, k1) + 0.42 * smo(0.07, 0.24, kenar) - 0.22 * smo(2, 13, -k5) - 0.10 * smo(1, 6, -k2);
      tas += (cip ? cip[k] * 0.16 : 0) + 0.22 * smo(3150, 3900, y) + 0.45 * smo(0.55, 0.95, tan) + 0.10 * gurultu(x / 260, z / 260) + 0.07 * gurultu(x / 97 + 9, z / 97);
      for (const q of KORU) { const u = Math.hypot(x - q.x, z - q.z); if (u < q.r * 2) tas *= 1 - 0.8 * (1 - smo(q.r * 0.7, q.r * 2, u)); } // kampların, çiftliğin düzlüğü: çiğnenmiş, taşı ayıklanmış
      const buz = V.buz ? V.buz[k] / 255 : T.buz?.(x, z) ?? smo(4150, 4500, y);
      Y[k * 4] = Math.round((-gx * s * 0.5 + 0.5) * 255); Y[k * 4 + 1] = Math.round((-gz * s * 0.5 + 0.5) * 255); Y[k * 4 + 2] = Math.round(Math.max(0, Math.min(1, tas)) * 255); Y[k * 4 + 3] = Math.round(Math.max(buz, kayak(x, z, y)) * 255);
    }
    b = dilim(); if (b) await b;
  }
  return { Y, iz, kayak };
}
// uydu resmi yokken yedek renk (sRGB): yükseklik, taşlık ve eğimden
function yedekRenk(h, Y) {
  const P = new Uint8Array(NX * NZ * 4), K = [[1500, 142, 128, 98], [2300, 138, 122, 97], [2900, 124, 112, 95], [3500, 110, 101, 91], [4200, 103, 97, 91], [5200, 112, 108, 104]];
  for (let k = 0; k < NX * NZ; k++) { const y = h[k] + gurultu((k % NX) / 7, Math.floor(k / NX) / 7) * 160; let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - K[i][0]) / (K[i + 1][0] - K[i][0]))), g = 1.08 - 0.30 * (Y[k * 4 + 2] / 255); for (let e = 0; e < 3; e++) P[k * 4 + e] = Math.min(255, (K[i][e + 1] * (1 - t) + K[i + 1][e + 1] * t) * g); P[k * 4 + 3] = 255; }
  return { p: P, w: NX, h: NZ };
}
// tAgK: kutu kenarında ve belirirken görünen genel arazi rengi (doğrusal): eski ağın kendi köşe renkleri, yoksa üslubun arazi rengi
async function genelRenk(T, dilim) {
  const h = T.h, R = new Uint8Array(NX * NZ * 4), A3 = kutuOrt(h, 3); { const b = dilim(); if (b) await b; } const A12 = kutuOrt(h, 12), uc = T.uzakAg?.geometry?.attributes?.color, up = T.uzakAg?.geometry?.attributes?.position, F = AYAR.araziRengi, c = new THREE.Color('#a8946a'), ek = { kuzey: 0, cukur: 0 }, ayni = uc && uc.count >= NX * NZ && Math.abs(up.getX(NX - 1) - (B.x0 + (NX - 1) * DX)) < 1 && Math.abs(up.getZ(NX) - (B.z0 + DZ)) < 1;
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i, s1 = (h[k] - A3[k]) / 16, s2 = (h[k] - A12[k]) / 62; R[k * 4 + 3] = Math.round(Math.min(1, Math.max(0, 0.5 + 0.275 * s1 / (1 + Math.abs(s1)) + 0.3 * s2 / (1 + Math.abs(s2)))) * 255); // A: sırt (açık) / vadi (koyu), agridagi-uzak.js ile aynı hesap
      if (ayni) { for (let e = 0; e < 3; e++) R[k * 4 + e] = Math.round(Math.min(1, uc.array[k * uc.itemSize + e]) * 255); continue; }
      const e = h[j * NX + kik(i + 1, NX - 1)], w = h[j * NX + kik(i - 1, NX - 1)], g = h[kik(j + 1, NZ - 1) * NX + i], u = h[kik(j - 1, NZ - 1) * NX + i], gx = (e - w) / (2 * DX), gz = (g - u) / (2 * DZ), tan = Math.hypot(gx, gz);
      ek.kuzey = tan > 0.03 ? Math.max(-1, Math.min(1, gz / tan)) * Math.min(1, tan * 3) : 0; ek.cukur = Math.max(0, Math.min(1, (e + w + g + u - 4 * h[k]) / (DZ * 0.5))); F?.(h[k], tan, karistir(B.x0 + i * DX, B.z0 + j * DZ, 3), c, 0, ek);
      R[k * 4] = Math.round(Math.min(1, c.r) * 255); R[k * 4 + 1] = Math.round(Math.min(1, c.g) * 255); R[k * 4 + 2] = Math.round(Math.min(1, c.b) * 255);
    }
    const b = dilim(); if (b) await b;
  }
  return R;
}
// ızgara haritası → doku (ilk satır kuzey, ilk sütun batı)
function haritaDoku(D, w, h, ad, { srgb = false, aniso = 4 } = {}) { const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; ayarla(t, ad, aniso); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }

// ---------- ortak yüzey ----------
const f = (v) => v.toFixed(6), donus = (a) => `mat2(${f(Math.cos(a))}, ${f(-Math.sin(a))}, ${f(Math.sin(a))}, ${f(Math.cos(a))})`; // M·p = (c·x + s·z, −s·x + c·z); v·M = Mᵀ·v (eğimi geri çevirir)
const O = (ad) => { const [mx, mz, a] = OLCEK[ad]; return { uv: `(${donus(a)} * agP / vec2(${f(mx)}, ${f(mz)}) + uAgOfs[${OAD.indexOf(ad)}])`, dx: `(${donus(a)} * agDx / vec2(${f(mx)}, ${f(mz)}))`, dy: `(${donus(a)} * agDy / vec2(${f(mx)}, ${f(mz)}))`, geri: (v) => `((${v} / vec2(${f(mx)}, ${f(mz)})) * ${donus(a)})`, don: (v) => `(${v} * ${donus(a)})` }; };
const oku = (t, ad) => `textureGrad(${t}, ${O(ad).uv}, ${O(ad).dx}, ${O(ad).dy})`, cift = (t, ad, i, w) => `agCift(${t}, ${O(ad).uv}, ${O(ad).dx}, ${O(ad).dy}, ${i}, ${w})`;
const KAZI_M = [(KAZI.x0 + KAZI.x1) / 2, (KAZI.z0 + KAZI.z1) / 2, (KAZI.x1 - KAZI.x0) / 2, (KAZI.z1 - KAZI.z0) / 2];

export function agriYuzeyi(m, { mobil = false, agNormal = false, kenar = true, kar = true } = {}) {
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey; if (typeof document !== 'undefined') fotoYukle(mobil);
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); let F = s.fragmentShader; const V = s.vertexShader; if (!F.includes('// Dinamik hava:') || !V.includes('vDk = ')) return; // dokuEkle'siz üslup: dokunma
    Object.assign(s.uniforms, AGRI_U, { uMevsimKar: MEVSIM_KAR });
    s.vertexShader = V.replace('#include <common>', () => '#include <common>\nuniform vec2 uAgO; varying vec3 vAgP;').replace(/vDk = \(modelMatrix \* dk0\)\.xyz;/, (q) => q + ' vAgP = vec3(vDk.x - uAgO.x, vDk.y - 3000.0, vDk.z - uAgO.y);');
    F = F.replaceAll('vDkN', 'dkNw').replace('varying vec3 dkNw;', () => 'varying vec3 vDkN; vec3 dkNw = vec3(0.0, 1.0, 0.0);'); // kar, kaya ve ıslaklık eğimi de aynı normalden
    F = F.replace('#include <common>', () => `#include <common>
      varying vec3 vAgP; uniform vec2 uAgO, uAgOfs[${OAD.length}], uAgYan; uniform float uAgGir, uAgFoto, uAgKat, uAgOtY; uniform vec3 uAgOt; uniform sampler2D tAgY, tAgK, tAgR, tAgG, tAgDet, tAgDetN, tAgMol;
      float agM = 0.0, agLav = 0.0, agBuz = 0.0, agPx = 0.0, agCikan = 0.0, agSup = 0.0, agTz = 0.0, agDik = 0.0; vec2 agP = vec2(0.0), agDx = vec2(0.0), agDy = vec2(0.0), agEg = vec2(0.0), agKy = vec2(0.0); vec4 agD = vec4(0.5, 0.5, 0.0, 0.0); vec3 agN0 = vec3(0.0, 1.0, 0.0);${mevsimKarGLSL}
      // yinelemesiz döşeme: gürültüye göre değişen iki kaydırılmış örnek karışır (i: hangi kaydırma, w: pay)
      vec2 agKay(float i) { return fract(sin(vec2(3.0, 7.0) * i + 1.3) * 17.31); }
      vec4 agCift(sampler2D t, vec2 uv, vec2 dx, vec2 dy, float i, float w) { return mix(textureGrad(t, uv + agKay(i), dx, dy), textureGrad(t, uv + agKay(i + 1.0), dx, dy), w); }
      // moloz dokusu (x: taşın kabarıklığı, yz: eğimi, w: taşın numarası): yog payı kadar taş görünür. Döner: x örtme, yz eğim, w ton
      vec4 agTas(vec4 m, float yog, float yum) { float v = smoothstep(-0.03 - yum, 0.03 + yum, yog - m.a), o = v * smoothstep(0.10, 0.34, m.r); return vec4(o, (m.yz - 0.5) * 4.0 * v, (0.52 + 0.96 * fract(m.a * 7.31)) * mix(0.70, 1.10, smoothstep(0.15, 0.75, m.r))); }`)
      .replace('#include <color_fragment>', () => `vec2 agUvY = ((vDk.xz - vec2(${f(B.x0)}, ${f(B.z0)})) / vec2(${f(DX)}, ${f(DZ)}) + 0.5) / vec2(${f(NX)}, ${f(NZ)}); vec4 agK = texture2D(tAgK, agUvY); diffuseColor.rgb *= agK.rgb;`)
      .replace('float dkT = 1.0;', () => `agP = vAgP.xz; agDx = dFdx(agP); agDy = dFdy(agP); agPx = max(length(agDx), length(agDy)); agD = texture2D(tAgY, agUvY);
        ${agNormal ? 'dkNw = normalize(vDkN);' : 'dkNw.xz = agD.xy * 2.0 - 1.0039; dkNw.y = sqrt(max(0.04, 1.0 - dot(dkNw.xz, dkNw.xz)));'} agN0 = dkNw; agDik = 1.0 - clamp(dkNw.y, 0.0, 1.0);
        ${agNormal ? '' : '{ float k = 1.0 + 0.5 * smoothstep(3.0, 16.0, agPx); dkNw = normalize(dkNw * vec3(k, 1.0, k)); } // uzakta yumuşayan kabartı belirsin'}
        vec4 gB = ${oku('tAgG', 'gB')}, gO = ${oku('tAgG', 'gO')}, gI = ${oku('tAgG', 'gI')};
        float uGu = vDk.y < 3400.0${kenar ? ` || min(min(vDk.x - (${f(B.x0)}), (${f(B.x0 + (NX - 1) * DX)}) - vDk.x), min(vDk.z - (${f(B.z0)}), (${f(B.z0 + (NZ - 1) * DZ)}) - vDk.z)) < 3200.0` : ''} ? dkF((vDk.xz - vec2(${f(B.x0)}, ${f(B.z0)})) / 1300.0 + 3.1) : 0.47; // agridagi-uzak.js ile aynı gürültü: geçişte sınır kıpırdamaz
        ${kenar ? `{ // kutunun dış kenarında ve kazı alanının çevresinde genel arazi görünüşüne karışır
          float ke = min(min(vDk.x - (${f(B.x0)}), (${f(B.x0 + (NX - 1) * DX)}) - vDk.x), min(vDk.z - (${f(B.z0)}), (${f(B.z0 + (NZ - 1) * DZ)}) - vDk.z)), kz = length(max(abs(vDk.xz - vec2(${f(KAZI_M[0])}, ${f(KAZI_M[1])})) - vec2(${f(KAZI_M[2])}, ${f(KAZI_M[3])}), 0.0));
          agM = ke > 3200.0 ? 1.0 : smoothstep(0.0, 1900.0, ke + (uGu - 0.47) * 1500.0 * smoothstep(0.0, 700.0, ke));
          agM *= smoothstep(4.0, 230.0, kz + (gB.r + gO.r) * 110.0 * smoothstep(0.0, 120.0, kz)); }` : 'agM = 1.0;'} agM *= uAgGir;
        float dkT = 1.0;`)
      .replace(/dkT \+= [^;]+;/g, (q) => 'if (agM < 0.996) ' + q).replace(/diffuseColor\.rgb = mix\(diffuseColor\.rgb, diffuseColor\.rgb \* vec3\(1\.10, 1\.03, 0\.80\)/, (q) => 'if (agM < 0.996) ' + q)
      .replace(/(float dkYuk = 0\.0, dkTumsekK = 0\.0;\s*)\{/, (q, a) => a + 'if (agM < 0.996) {') // genel kaya lekeleri yalnız kenarda hesaplanır
      .replace('// Dinamik hava:', () => `if (agM > 0.004) { // Ağrı Dağı yüzeyi
          float h = vDk.y, y1 = 1.0 - smoothstep(0.04, 0.45, agPx), y2 = 1.0 - smoothstep(0.8, 5.0, agPx), y3 = 1.0 - smoothstep(8.0, 40.0, agPx), nB = gB.r, nO = gO.r, nI = gI.r, uz = distance(cameraPosition, vDk);
          vec2 eB = ${O('gB').geri('gB.gb')}, eO = ${O('gO').geri('gO.gb')}, eI = ${O('gI').geri('gI.gb')}; // gürültülerin eğimi (1/m), dünya ekseninde
          vec2 kay = vec2(gB.a, gO.r) * vec2(${f(26 / ((NX - 1) * DX))}, ${f(26 / ((NZ - 1) * DZ))}); // haritaların 22–45 m'lik karesi belli olmasın
          vec4 hr = texture2D(tAgY, agUvY + kay * y3); float tas = hr.b, dik = agDik;
          // taşlık: lav akıntısı ve çıplak kaya; iki ölçekte kırılan keskin kenar
          float lvA = 0.10 + 2.3 * tas * (1.0 - tas), lv = tas + (nB * 0.62 * y3 + nO * 0.42 * y2) * lvA, kaE = smoothstep(0.15, 0.30, dik + nB * 0.05 * y3 + nO * 0.07 * y2) * 0.96, lvK = step(kaE, lv); lv = max(lv, kaE);
          float lavM = mix(smoothstep(0.18, 0.85, lv), smoothstep(0.44, 0.58, lv), y2);
          // uydunun rengi (kar pikseli hariç yer)
          vec3 uy = texture2D(tAgR, (vDk.xz - vec2(${f(B.x0)}, ${f(B.z0)})) / vec2(${f((NX - 1) * DX)}, ${f((NZ - 1) * DZ)}) + kay * 0.6 * y3).rgb * uAgKat; float uL = dot(uy, vec3(0.3, 0.59, 0.11)), sirt = texture2D(tAgK, agUvY + kay * y3).a, buzP = max(hr.a, smoothstep(0.22, 0.42, uL) * smoothstep(3500.0, 3700.0, h));
          uy *= min(1.0, mix(0.26, 0.125, smoothstep(0.02, 0.30, buzP)) / max(uL, 0.001)); uL = dot(uy, vec3(0.3, 0.59, 0.11));
          // uydunun düşük karşıtlığı açılır; etek oyunun aydınlık bozkırına yakın, yukarısı koyu volkan taşı (agridagi-uzak.js ile aynı oranlar)
          vec3 yer = mix(vec3(uL), uy, mix(1.35, 0.7, smoothstep(0.05, 0.5, buzP))) * pow(clamp(uL / 0.105, 0.45, 2.2), 0.7) * mix(vec3(2.95, 2.72, 1.92), vec3(1.55, 1.50, 1.47), smoothstep(1800.0, 2950.0, h + (uGu - 0.47) * 700.0)) * mix(mix(0.72, 1.18, sirt), mix(0.52, 1.30, sirt), smoothstep(300.0, 2500.0, uz)) * mix(1.06, 1.0, smoothstep(80.0, 1200.0, uz));
          // yakın doku aydınlıkları (ortalaması 1)
          float kk = gO.a * 5.0 + gB.a * 3.0 + 20.0, ki = floor(kk), kw = smoothstep(0.2, 0.8, kk - ki); agKy = vec2(ki, kw); vec4 d1 = vec4(1.0, 1.0, 1.0, 0.5), d2 = d1, d3 = d1;
          if (uAgFoto > 0.5) {
            if (agPx < 2.5) { d1 = ${cift('tAgDet', 'd1', 'ki', 'kw')}; d1.xyz *= 4.0 * d1.xyz; }
            if (agPx < 16.0) { d2 = ${mobil ? oku('tAgDet', 'd2') : cift('tAgDet', 'd2', 'floor(gB.a * 5.0 + 40.0)', 'smoothstep(0.2, 0.8, fract(gB.a * 5.0 + 40.0))')}; d2.xyz *= 4.0 * d2.xyz; }
            ${mobil ? '' : `d3 = ${oku('tAgDet', 'd3')}; d3.xyz *= 4.0 * d3.xyz;`}
          } else { d1.xyz = vec3(1.0 + nI * 0.9 * y1); d2.xyz = vec3(1.0 + nO * 0.8 * y2); }
          float w = smoothstep(0.24, 0.40, dik); // dik yüz: doku yandan izdüşürülür (yoksa aşağı doğru sünüyor)
          if (w > 0.01 && uAgFoto > 0.5 && agPx < 2.5) { bool xy = abs(dkNw.x) > abs(dkNw.z); vec2 us = (xy ? vAgP.zy : vAgP.xy) / ${f(YAN)} + vec2(xy ? uAgYan.y : uAgYan.x, 0.0), dx = (xy ? dFdx(vAgP.zy) : dFdx(vAgP.xy)) / ${f(YAN)}, dy = (xy ? dFdy(vAgP.zy) : dFdy(vAgP.xy)) / ${f(YAN)}; vec4 ds = textureGrad(tAgDet, us, dx, dy); ds.xyz *= 4.0 * ds.xyz; d1 = mix(d1, ds, w); }
          // --- otlu bozkır → seyrek ot ve çakıl → döküntü
          float hK = h + nB * 420.0 * y3 + nO * 90.0 * y2, otY = 1.0 - smoothstep(2350.0, 3450.0, hK), cakY = smoothstep(2500.0, 3300.0, hK), dokY = smoothstep(3300.0, 3900.0, hK), yL = dot(yer, vec3(0.3, 0.59, 0.11));
          float ot = smoothstep(0.30, 0.62, (otY * 0.86 - 0.10) * uAgOtY + nB * 0.42 * y3 + nO * 0.40 * y2 + nI * 0.22 * y1 - tas * 0.25) * (1.0 - smoothstep(0.13, 0.25, dik));
          float yT = 1.0 - smoothstep(0.05, 0.28, agPx); vec4 gT = vec4(0.0); if (yT > 0.01 && ot > 0.01) gT = ${oku('tAgG', 'ott')}; // yakında tutam tutam: 0,1–0,5 m
          float tT = gT.r + (d1.z - 1.0) * 0.22 + nI * 0.25, tutam = smoothstep(-0.06, 0.20, tT), otA = ot * mix(1.0, tutam, 0.80 * yT);
          vec3 toprak = yer * mix(vec3(1.08, 0.98, 0.88), vec3(1.0, 0.99, 0.98), cakY) * (1.0 + (d1.a - 0.5) * vec3(0.45, 0.0, -0.45) * y1);
          vec3 otR = yer * mix(vec3(1.0), uAgOt, 0.35 + 0.65 * smoothstep(1500.0, 1700.0, 3300.0 - h + nB * 600.0)) * (1.05 + 0.5 * nO * y2);
          float l1 = d1.x, lo = clamp(d1.z * (0.25 + 0.75 * d1.z), 0.30, 2.0), cN = mix(1.0, clamp(l1 * (0.6 + 0.4 * l1), 0.25, 2.2), 0.80 + 0.20 * cakY);
          vec3 zemin = toprak * cN; zemin *= 1.0 - 0.34 * ot * yT * (1.0 - smoothstep(0.0, 0.16, abs(tT + 0.10))); zemin = mix(zemin, otR * mix(1.0, lo, 0.7 * y1) * (0.84 + 0.16 * l1) * (1.0 + 0.55 * yT * tT), otA * 0.90); // tutamın dibi gölgeli, ucu açık
          zemin *= mix(1.0, d2.x, 0.45 + 0.25 * dokY) * (1.0 + 0.22 * nO * y2) ${mobil ? '' : '* mix(1.0, d3.x, 0.22)'} * (1.0 - 0.20 * smoothstep(0.26, 0.44, lv) * y2); // akıntının dibine dökülmüş koyu moloz
          // taşlar: 0,4 m'lik döküntü ve 1,5 m'lik bloklar. Bozkırda tek tük, akıntıda ve yukarıda üst üste. Yakındaki iri taşı üç boyutlu kayalar verir
          vec3 tasR = mix(mix(yer, vec3(yL) * vec3(1.03, 0.97, 0.90), 0.65), vec3(0.158, 0.143, 0.127), 0.42); float kiz = smoothstep(0.10, 0.42, gB.a + nB * 0.35) * smoothstep(2300.0, 3000.0, h) * 0.75; // andezit, bazalt; yer yer kızıl (oksitlenmiş)
          tasR *= mix(vec3(1.0), vec3(1.24, 0.95, 0.80), kiz); float yog = clamp(0.03 + tas * 0.30 + cakY * 0.16 + dokY * 0.34 + (nB * 0.5 + nO * 0.7) * (0.35 + cakY * 0.5) + lavM * 0.42, 0.0, 1.0) * (1.0 - w), yogY = min(yog, mix(0.66, 1.0, smoothstep(6.0, 50.0, uz)) + nI * 0.5); // ayağın dibinde taş araları açık: yoksa döşeme gibi duruyor
          vec4 t1 = agTas(${oku('tAgMol', 'm1')}, yogY, 0.5 * smoothstep(0.05, 0.35, agPx)), t2 = agTas(${oku('tAgMol', 'm2')}, yog * 0.80 - 0.05, 0.5 * smoothstep(0.2, 1.4, agPx)); float yk = smoothstep(9.0, 45.0, uz); t2.x *= yk; t1.yz = ${O('m1').don('t1.yz')}; t2.yz = ${O('m2').don('t2.yz')} * yk;
          vec3 tR1 = tasR * t1.w * (0.45 + 0.55 * mix(d1.y, l1, 0.4)), tR2 = tasR * t2.w * mix(1.0, d1.y, 0.6 * y1) * mix(1.0, d2.y, 0.4); tR1 = mix(tR1, vec3(0.215, 0.215, 0.155), smoothstep(0.20, 0.50, nI + (d1.y - 1.0) * 0.4) * 0.35 * y1 * (1.0 - smoothstep(3000.0, 3600.0, h))); // alçakta liken
          float sik = smoothstep(0.45, 0.95, yog); // sık döküntüde taş aralarının gölgesi
          vec3 renk = zemin * mix(1.0, 0.62, sik * y1); renk = mix(renk, tR1, t1.x * 0.94); renk = mix(renk * mix(1.0, 0.72, sik * yk * y2), tR2, t2.x * 0.92);
          // --- dik yerde çıplak kaya: blok blok, üst üste lav katmanları
          float kD = smoothstep(0.12, 0.26, dik + nO * 0.06 * y2) * lavM;
          if (kD > 0.004) {
            vec3 kaya = mix(yer * 0.80, vec3(0.135, 0.121, 0.109), 0.48 * (1.0 - 0.4 * w)) * mix(vec3(1.0), vec3(1.26, 0.95, 0.78), kiz) * clamp(d1.y * (0.5 + 0.5 * d1.y), 0.28, 2.3) * mix(1.0, d2.y, 0.75) ${mobil ? '* (1.0 + 0.45 * nB * y3)' : '* mix(1.0, d3.y, 0.45)'} * (1.0 + 0.45 * nO * y2);
            float ka = textureGrad(tAgG, vec2(vDk.y / 118.0 + gB.a * 0.10, (vDk.x + vDk.z) / 2100.0), vec2(dFdx(vAgP.y) / 118.0, 0.0), vec2(dFdy(vAgP.y) / 118.0, 0.0)).r; kaya *= mix(vec3(1.0), (1.0 + 0.95 * ka) * mix(vec3(1.0), vec3(1.16, 0.98, 0.86), smoothstep(0.0, 0.4, ka)), smoothstep(0.18, 0.36, dik) * y3);
            renk = mix(renk, kaya, kD); t1 *= 1.0 - kD; t2 *= 1.0 - kD;
          }
          vec2 tE = t1.yz * (1.0 - t2.x) + t2.yz + ${O('ott').geri('gT.gb')} * 0.055 * ot * yT * (1.0 - t1.x); float tM = max(t1.x, t2.x);
          { vec3 bk = normalize(cameraPosition - vDk); tE *= 1.0 - 0.88 * smoothstep(0.03, 0.45, dot(tE, bk.xz)) * (1.0 - smoothstep(0.40, 0.90, bk.y)); } // taşın bakana göre arka yüzü görünmez: kararsa taş çukur gibi duruyor
          // rölyef eğimi (m/m): B 52 m, O 10 m, I 1,7 m'lik kabartı; metre cinsinden boylar
          float tK = clamp((lv - 0.40) / 0.22, 0.0, 1.0); vec2 eg = eB * mix(1.6, 4.2, lavM) + eO * mix(0.34, 1.35, lavM) + eI * mix(0.055, 0.16, lavM) * y1 + (eB * 0.62 + eO * 0.42 * y2) * lvA * lvK * 9.0 * tK * (1.0 - tK) * y2;
          // --- kalan kar ve buzul: üstte sıkışmış kar, aşağıda ve kenarda eski, tozlu, mavimsi gri buz; rüzgârın oyduğu ince sırtlar
          ${kar ? `if (buzP > 0.01) {
            vec4 gR = vec4(0.0); float rzM = (1.0 - smoothstep(14.0, 40.0, uz)) * smoothstep(-0.12, 0.30, gO.r + gB.a * 0.7); if (rzM > 0.01) gR = textureLod(tAgG, ${O('ruz').uv} + vec2(nI, nO) * 0.035, max(2.0, log2(agPx * ${f(256 / 23)}))) * rzM; // rüzgâr izi: 1,5–6 m'lik geniş, seyrek dalga; ince katları alınmış, 40 m'den sonra yok
            float bz = buzP; if (bz < 0.985) { vec2 uZ = vDk.xz - vec2(${f(AGRIDAGI.x)}, ${f(AGRIDAGI.z)}); float uIz = dkF(vec2(atan(uZ.x + uZ.y, uZ.y - uZ.x) * 26.0, length(uZ) / 520.0) + 9.0) - 0.47; bz = clamp(bz + 4.0 * bz * (1.0 - bz) * (uIz * 1.9 + (0.5 - sirt) * 1.3), 0.0, 1.0); }
            float b = bz + (nB * 0.42 * y3 + nO * 0.30 * y2 + nI * 0.12 * y1) * (0.05 + 2.4 * bz * (1.0 - bz)) - 0.75 * smoothstep(0.30, 0.42, dik + nO * 0.05) - (lavM * 0.10 + tM * 0.30) * (1.0 - bz) - max(0.0, d2.y - 1.15) * 0.5 * (1.0 - bz);
            float kb = mix(smoothstep(0.22, 0.78, b), smoothstep(0.44, 0.54, b), y2), yuk = smoothstep(3950.0, 4750.0, h), temiz = clamp(yuk * 0.75 + bz * 0.35 - 0.15 + nB * 0.7 * y3 + nO * 0.35 * y2, 0.0, 1.0);
            vec3 karR = mix(vec3(0.655, 0.676, 0.706), vec3(0.785, 0.801, 0.826), temiz);
            karR = mix(karR, vec3(0.43, 0.39, 0.35), (1.0 - temiz) * 0.34 * smoothstep(0.05, 0.50, gB.a + nO * 0.6)); // üstüne savrulmuş volkan tozu
            float ic = smoothstep(0.12, 0.42, gB.a + nB * 0.5 + (dik - 0.16) * 1.6) * smoothstep(0.09, 0.20, dik) * 0.62; karR = mix(karR, vec3(0.345, 0.465, 0.550) * (0.95 + 0.3 * nO), ic); // rüzgârın süpürdüğü çıplak buz
            karR *= mix(vec3(1.0), vec3(0.930, 0.955, 0.985), 1.0 - smoothstep(-0.35, 0.05, gR.r)) * mix(1.0, mix(0.70, 1.04, smoothstep(0.1, 0.62, sirt)), smoothstep(200.0, 2500.0, uz)) * (1.0 + 0.03 * nI * y1) * (1.0 + 0.05 * nO * y2) * (1.0 + 0.06 * nB * y3); // çukurlar hafif mavi
            renk = mix(renk, karR, kb); agBuz = kb; eg = mix(eg, eB * 1.9 + eO * 0.40 + ${O('ruz').geri('gR.gb')} * 0.45 + eI * 0.018 * y1, kb); tE *= 1.0 - kb; tM *= 1.0 - kb; lavM *= 1.0 - kb;
          }` : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, renk, agM); agLav = lavM * (1.0 - w);
          agEg = (eg * 0.8 / sqrt(1.0 + dot(eg, eg) * 2.2) * mix(0.55, 1.0, smoothstep(3.0, 25.0, uz)) + tE) * agM * (1.0 - 0.7 * w); dkTumsekK *= 1.0 - agM;
          // taze karın üstünde kalanlar: blok tepeleri, tek tek taş, rüzgârın süpürdüğü sırt
          float sW = 0.004 + 0.05 * length(eO + eI * 0.5), cT = tM * mix(0.30 * smoothstep(-0.30, 0.25, nO + nI * 0.5), 0.97 * smoothstep(-0.025 - sW, -0.025 + sW, nO + nI * 0.5), 1.0 - smoothstep(0.08, 0.7, agPx)), cS = max(lavM * mix(0.24, smoothstep(0.95, 1.45, d2.y * 0.7 + 0.3 + nO * 0.5) * 0.7, y2), 0.34 * smoothstep(0.34, 0.70, tas * 0.6 + nB * 0.7 * y3 + nO * 0.5 * y2));
          agSup = agM * (1.0 - agBuz) * cS; agCikan = agM * (1.0 - agBuz) * max(0.0, cT - cS) / (1.0 - cS); agTz = tM - 0.75 * yogY; // agSup: rüzgârın aldığı pay (kar miktarından düşer) · agCikan: karın üstünde kalan taş · agTz: taşın yüksekliği
        }
        // Dinamik hava:`)
      .replace('if (uHavaKar > 0.005) {', () => 'if (uHavaKar > 0.005 || (agM > 0.004 && mkVar(vDk.y))) { // mevsim karı yağan kar 0 iken de çizilir')
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', (q) => `if (agM > 0.004) { // yağan kar yukarıdan aşağı iner, mevsim karı dağın yukarısında durur: ikisinin büyüğü (agridagi-uzak.js ile aynı ölçüler)
            float uzK = smoothstep(400.0, 2500.0, distance(cameraPosition, vDk)), uS = mix(5400.0, 800.0, smoothstep(0.0, 0.72, uHavaKar)) + dkNw.z * 420.0 + (agK.a - 0.5) * 900.0 + (kN2 - 0.5) * 220.0;
            float kayU = smoothstep(0.46, 0.80, length(agN0.xz) / max(agN0.y, 0.05) + (agK.a - 0.5) * 0.6 + (kN2 - 0.5) * 0.12) * 0.85 * smoothstep(1900.0, 2900.0, vDk.y), kayY = 1.0 - smoothstep(0.42, 0.72, dkNw.y + (gB.r + gO.r) * 0.10);
            float yagan = smoothstep(uS - 160.0, uS + 160.0, vDk.y) * (1.0 - mix(kayY, kayU, uzK)), kar = max(yagan, mevsimKar(vDk, agN0, agK.a)) * (1.0 - agSup);
            // miktar (kar) örtü ORANIDIR: yakında net kenarlı yama olur (çukur önce, taş ve tümsek en son karlanır), seçilemeyen ayrıntı yumuşaklığa döner; ortalama her uzaklıkta aynı kalır
            if (kar > 0.004) {
              float ps = sqrt(length(agDx) * length(agDy)), fO = 1.0 - smoothstep(0.6, 2.2, ps), fI = 1.0 - smoothstep(0.08, 0.5, ps), fF = 1.0 - smoothstep(0.02, 0.12, ps); vec4 gF = vec4(0.0); if (fF > 0.0 && kar < 0.995) gF = ${oku('tAgG', 'ott')}; // 5–50 cm'lik girinti
              float z = (gB.r * 1.40 + gO.r * 2.62) * fO + (gI.r * 1.80 + agTz) * fI + gF.r * 1.06 * fF;
              vec2 gz = (${O('gB').geri('gB.gb')} * 1.40 + ${O('gO').geri('gO.gb')} * 2.62) * fO + ${O('gI').geri('gI.gb')} * 1.80 * fI + ${O('ott').geri('gF.gb')} * 1.06 * fF; // z'nin eğimi (1/m)
              float L = length(gz), kes = 0.5 * (abs(dot(gz, agDx)) + abs(dot(gz, agDy))) + 0.018 * L + 0.006, sg = sqrt(max(0.0, 1.0 - 0.5515 * fO * fO - 0.3785 * fI * fI - 0.07 * fF * fF) + kes * kes), zk = log(kar / (1.001 - kar)) / 1.7 - z; // kenar ~5–8 cm
              kar = 1.0 / (1.0 + exp(clamp(-1.7 * zk / sg, -30.0, 30.0)));
              float nem = 1.0 / (1.0 + exp(clamp(-1.7 * (zk + 0.16 * L) / (sg + 0.06 * L), -30.0, 30.0))); diffuseColor.rgb *= 1.0 - 0.30 * max(0.0, nem - kar) * fI * agM; // eriyen karın kenarı ıslak
              vec2 du = -gz * kar * (1.0 - kar) * 1.7 / sg * 0.035; agEg += du / (1.0 + length(du)) * agM * (1.0 - agCikan) * (1.0 - smoothstep(0.03, 0.18, ps)); // karın 3–4 cm'lik kalınlığı
            }
            dkKarM = mix(dkKarM * (1.0 - agSup), kar * 0.96, agM) * (1.0 - agCikan); karRenk *= mix(1.0, mix(0.74, 1.04, agK.a), agM * uzK);
          }
          ${q}`)
      .replace('#include <roughnessmap_fragment>', (q) => q + '\n        roughnessFactor = mix(roughnessFactor, 0.62, agBuz * agM);')
      .replace('#include <lights_physical_fragment>', (q) => q + '\n        { float agS = 1.0 - agM * (0.75 - 0.12 * uHavaIslak) * (1.0 - dkKarM) * (1.0 - 0.8 * agBuz); material.specularColor *= agS; material.specularColorBlended *= agS; } // pürüzlü kaya ve ot: çukurlar mavi gök yansıtmasın')
      .replace('#include <normal_fragment_maps>', () => `#include <normal_fragment_maps>
        { vec2 e = -agEg * (1.0 - 0.35 * dkKarM);
          if (agM > 0.004 && uAgFoto > 0.5) { // fotoğrafların kendi kabartısı
            float dk = agM * (1.0 - 0.6 * dkKarM) * (1.0 - agBuz) * (1.0 - 0.7 * smoothstep(0.24, 0.40, agDik));
            if (agPx < 0.6 && dk > 0.01) { vec4 n1 = ${cift('tAgDetN', 'd1', 'agKy.x', 'agKy.y')} * 2.0 - 1.0; e += ${O('d1').don('mix(n1.xy * 0.95, n1.zw * 1.25, agLav)')} * dk * (1.0 - smoothstep(0.05, 0.6, agPx)); }
            ${mobil ? '' : `vec4 n2 = ${oku('tAgDetN', 'd2')} * 2.0 - 1.0, n3 = ${oku('tAgDetN', 'd3')} * 2.0 - 1.0; e += (${O('d2').don('mix(n2.xy * 0.45, n2.zw * 1.2, agLav)')} + ${O('d3').don('mix(n3.zw * 0.22, n3.zw * 0.65, agLav)')}) * dk;`}
          }
          normal = normalize((viewMatrix * vec4(normalize(dkNw + vec3(e.x, 0.0, e.y) * max(dkNw.y, 0.3)), 0.0)).xyz); }`);
    s.fragmentShader = F;
  };
  m.customProgramCacheKey = function () { return (eskiK?.call(this) ?? '') + 'agri11' + (mobil ? 'm' : '') + (agNormal ? 'n' : '') + (kenar ? 'k' : '') + (kar ? 'b' : ''); };
  return m;
}

// ---------- ağ ----------
// Karo geometrisi (s hücrelik adım): position.x/z karonun içindeki hücre çizgisi, y: 0 yüzey · 1 etek · 2 kazı kutusunun köşesi (o karoda yok sayılır)
const KZ = { i: Math.round((KAZI.x0 - B.x0) / DX), j: Math.round((KAZI.z0 - B.z0) / DZ), n: Math.round((KAZI.x1 - KAZI.x0) / DX) }, KZK = { i: Math.floor(KZ.i / KARO) * KARO, j: Math.floor(KZ.j / KARO) * KARO }; // kazı kutusu tek karonun içinde
export function karoGeo(s) {
  const n = KARO / s, P = [], X = [], no = (a, b) => b * (n + 1) + a; for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) P.push(a * s, 0, b * s);
  const ic = new Map(), kz = (a, b) => { const k = b * 64 + a; if (!ic.has(k)) { ic.set(k, P.length / 3); P.push(a, 2, b); } return ic.get(k); }, ki = KZ.i - KZK.i, kj = KZ.j - KZK.j;
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const N = s === 1 && a >= ki && a < ki + KZ.n && b >= kj && b < kj + KZ.n ? kz : no, k = N(a, b), l = N(a + 1, b), c = N(a, b + 1), d = N(a + 1, b + 1); X.push(k, c, l, l, c, d); } // Izgara.yukseklik ile aynı köşegen
  for (let yan = 0; yan < 4; yan++) { // etek: 0 kuzey, 1 güney, 2 batı, 3 doğu; yüzü dışarı bakar
    const ust = (t) => (yan === 0 ? no(t, 0) : yan === 1 ? no(t, n) : yan === 2 ? no(0, t) : no(n, t)), b0 = P.length / 3; for (let t = 0; t <= n; t++) { const k = ust(t); P.push(P[k * 3], 1, P[k * 3 + 2]); }
    for (let t = 0; t < n; t++) { const a = ust(t), b = ust(t + 1), c = b0 + t, d = c + 1; if (yan === 0 || yan === 3) X.push(a, b, c, b, d, c); else X.push(a, c, b, b, c, d); }
  }
  return { P: new Float32Array(P), X: new Uint16Array(X) };
}
// karonun s adımlı ağının 45 m'lik ağdan en büyük sapması (m): [bütünü, kenarları]
function sapma(h, i0, j0, s) {
  let en = 0, kenar = 0; const i1 = Math.min(i0 + KARO, NX - 1), j1 = Math.min(j0 + KARO, NZ - 1);
  for (let v0 = j0; v0 < j1; v0 += s) for (let u0 = i0; u0 < i1; u0 += s) {
    const u1 = Math.min(u0 + s, i1), v1 = Math.min(v0 + s, j1), A = h[v0 * NX + u0], E = h[v0 * NX + u1], C = h[v1 * NX + u0], G = h[v1 * NX + u1];
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const p = (u - u0) / (u1 - u0), q = (v - v0) / (v1 - v0), y = p + q <= 1 ? A + (E - A) * p + (C - A) * q : G + (C - G) * (1 - p) + (E - G) * (1 - q), d = Math.abs(y - h[v * NX + u]); if (d > en) en = d; if (d > kenar && (u === i0 || u === i1 || v === j0 || v === j1)) kenar = d; }
  }
  return [en, kenar];
}
export async function karolarKur(h, ADIM, dilim) {
  const K = [], gx = Math.ceil((NX - 1) / KARO), gz = Math.ceil((NZ - 1) / KARO);
  for (let b = 0; b < gz; b++) for (let a = 0; a < gx; a++) {
    const i0 = a * KARO, j0 = b * KARO, i1 = Math.min(i0 + KARO, NX - 1), j1 = Math.min(j0 + KARO, NZ - 1); let y0 = Infinity, y1 = -Infinity; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const y = h[j * NX + i]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const S = ADIM.map((s) => (s === 1 ? [0, 0] : sapma(h, i0, j0, s))); K.push({ a, b, i0, j0, S: S.map((q) => q[0]), kn: Math.max(...S.map((q) => q[1])), etek: 0, kazi: i0 === KZK.i && j0 === KZK.j, lod: ADIM.length - 1, kutu: new THREE.Box3(new THREE.Vector3(B.x0 + i0 * DX, y0, B.z0 + j0 * DZ), new THREE.Vector3(B.x0 + i1 * DX, y1, B.z0 + j1 * DZ)) });
    const n = dilim(); if (n) await n;
  }
  for (const k of K) { k.etek = 1 + k.kn; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = K[(k.b + b) * gx + k.a + a]; if (k.a + a < 0 || k.a + a >= gx || k.b + b < 0 || k.b + b >= gz) k.etek = Math.max(k.etek, 40); else k.etek = Math.max(k.etek, 1 + k.kn + q.kn); } k.kutu.min.y -= k.etek; } // etek komşunun en kaba hâlini de örter; kutunun dışında 40 m
  return K;
}
// sıklık seçimi: ekrandaki sapma (m / m) eşiği, gidip gelmesin diye histerezis; TAM metreye kadar hep 45 m'lik ağ
export function siklikSec(K, x, y, z, { ESIK, TAM }) {
  for (const k of K) {
    if (k.kazi) { k.lod = 0; continue; } const b = k.kutu, d = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - z, 0, z - b.max.z)); let l = 0;
    if (d > TAM * (k.lod > 0 ? 0.9 : 1)) for (let e = k.S.length - 1; e > 0; e--) if (k.S[e] < d * ESIK * (k.lod >= e ? 1.12 : 1)) { l = e; break; }
    k.lod = l;
  }
}
export const AG_AYAR = (mobil) => (mobil ? { ADIM: [1, 2, 8], ESIK: 0.0062, TAM: 420 } : { ADIM: [1, 2, 4, 8], ESIK: 0.0016, TAM: 1500 });

function agKur(K, malz, ayar) {
  const { ADIM } = ayar, kok = new THREE.Object3D(), _m = new THREE.Matrix4(), _f = new THREE.Frustum(), son = new THREE.Vector3(Infinity, 0, 0), L = ADIM.map((s) => {
    const { P, X } = karoGeo(s), g = new THREE.InstancedBufferGeometry(), nr = new Int8Array(P.length); for (let k = 1; k < nr.length; k += 3) nr[k] = 127;
    const o = new THREE.InstancedBufferAttribute(new Float32Array(K.length * 4), 4); o.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('karo', o); g.setIndex(new THREE.BufferAttribute(X, 1)); g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14500); const m = new THREE.Mesh(g, malz); m.name = 'agridagi_arazi_' + s; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.position.set(MERKEZ.x, MERKEZ.y, MERKEZ.z); m.raycast = () => {}; kok.add(m); return { m, g, o, n: 0 };
  });
  kok.name = 'agridagi_arazi_ag'; kok.isLOD = true; kok.autoUpdate = true; // three, çizim listesine girmeden önce update(kamera) çağırır: görünen karolar her kamera için o anda seçilir
  kok.update = (kam) => {
    const e = kam.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; if (Math.abs(x - son.x) + Math.abs(y - son.y) + Math.abs(z - son.z) > 12) { son.set(x, y, z); siklikSec(K, x, y, z, ayar); }
    _f.setFromProjectionMatrix(_m.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); for (const l of L) l.n = 0;
    for (const k of K) if (_f.intersectsBox(k.kutu)) { const l = L[k.lod], A = l.o.array, q = l.n++ * 4; A[q] = k.i0; A[q + 1] = k.j0; A[q + 2] = k.etek; A[q + 3] = k.kazi ? 1 : 0; }
    for (const l of L) { l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (l.n) { l.o.clearUpdateRanges(); l.o.addUpdateRange(0, l.n * 4); l.o.needsUpdate = true; } }
  };
  return { kok, L };
}
// köşe yüksekliği dokudan (texelFetch: süzgeçsiz, T.h ile aynı sayı)
function karoMalzemesi(m) {
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); s.uniforms.tAgH = AGRI_U.tAgH;
    s.vertexShader = s.vertexShader.replace('#include <common>', () => '#include <common>\nattribute vec4 karo; uniform highp sampler2D tAgH;').replace('#include <begin_vertex>', () => `#include <begin_vertex>
        { vec2 q = min(karo.xy + position.xz, vec2(${f(NX - 1)}, ${f(NZ - 1)})); transformed = vec3(q.x * ${DX.toFixed(9)} - ${f((NX - 1) * DX / 2)}, texelFetch(tAgH, ivec2(q + 0.5), 0).r - ${f(MERKEZ.y)}, q.y * ${f(DZ)} - ${f((NZ - 1) * DZ / 2)});
          if (position.y > 0.5 && position.y < 1.5) transformed.y -= karo.z; if (position.y > 1.5 && karo.w > 0.5) transformed = vec3(0.0, -9000.0, 0.0); } // kazı kutusu: bütün köşeler tek noktada, üçgen çizilmez`);
  };
  m.customProgramCacheKey = function () { return (eskiK?.call(this) ?? '') + 'agkaro1'; }; return m;
}

export async function kur(T) {
  const { h, mobil = false } = T; if (!h || h.length !== NX * NZ) throw new Error('Ağrı Dağı yükselti ızgarası yok'); const dilim = dilimleyici(mobil ? 9 : 14), ayar = AG_AYAR(mobil);
  const foto = typeof document !== 'undefined' ? fotoYukle(mobil) : null, { Y, iz, kayak } = await haritalar(T, dilim), G = await genelRenk(T, dilim), { t: gur, V: ham } = await gurultuDokusu(dilim), mol = await molozDokusu(ham, mobil, dilim), K = await karolarKur(h, ayar.ADIM, dilim);
  // uydu renginin aydınlığı: karsız yerin ortalaması oyunun ışığında doğru dursun
  const uydu = T.V?.renk?.p ? T.V.renk : yedekRenk(h, Y), dog = (v) => (v / 255) ** 2.2; let top = 0, say = 0; for (let j = 4; j < NZ; j += 9) for (let i = 4; i < NX; i += 9) { if (Y[(j * NX + i) * 4 + 3] > 20) continue; const k = (Math.min(uydu.h - 1, Math.floor(((j * DZ) / ((NZ - 1) * DZ)) * uydu.h)) * uydu.w + Math.min(uydu.w - 1, Math.floor((i / (NX - 1)) * uydu.w))) * 4, p = uydu.p; top += 0.3 * dog(p[k]) + 0.59 * dog(p[k + 1]) + 0.11 * dog(p[k + 2]); say++; }
  AGRI_U.uAgKat.value = Math.min(1.6, Math.max(0.6, 0.110 / (top / Math.max(1, say)))); // uydu yansımasının beklenen ortalaması 0,11
  const tY = haritaDoku(Y, NX, NZ, 'agri_harita', { aniso: Math.min(4, T.maxAniso ?? 4) }), tK = haritaDoku(G, NX, NZ, 'agri_genel', { aniso: 1 }), tR = haritaDoku(uydu.p instanceof Uint8Array ? uydu.p : new Uint8Array(uydu.p.buffer, uydu.p.byteOffset, uydu.p.length), uydu.w, uydu.h, 'agri_uydu', { srgb: true, aniso: Math.min(mobil ? 2 : 4, T.maxAniso ?? 4) });
  const tH = new THREE.DataTexture(h, NX, NZ, THREE.RedFormat, THREE.FloatType); tH.minFilter = tH.magFilter = THREE.NearestFilter; tH.generateMipmaps = false; tH.unpackAlignment = 4; tH.name = 'agri_yukselti'; tH.needsUpdate = true;
  Object.assign(AGRI_U.tAgH, { value: tH }); AGRI_U.tAgY.value = tY; AGRI_U.tAgK.value = tK; AGRI_U.tAgR.value = tR; AGRI_U.tAgG.value = gur; AGRI_U.tAgMol.value = mol;
  const taban = AYAR.malzeme?.('arazi', { vertexColors: false }, THREE) ?? new THREE.MeshLambertMaterial(), malz = karoMalzemesi(agriYuzeyi(taban, { mobil })), { kok, L } = agKur(K, malz, ayar), grup = new THREE.Group(); grup.name = 'agridagi_arazi'; grup.add(kok);
  const birim = (x, z) => { yerelBaslangic(x, z); const o = OT[Math.round(TARLA_U.mevsim.value)] ?? OT[1]; AGRI_U.uAgOt.value.fromArray(o[0]); AGRI_U.uAgOtY.value = o[1]; }; birim(AGRIDAGI.x, AGRIDAGI.z); AGRI_U.uAgGir.value = 0;
  if (typeof document !== 'undefined') { // fotoğraflar ve gölgelendirici hazır olsun (eski sade dağ o ana dek görünür); gecikirse beklemeden sürer
    const c = T.ctx; await Promise.race([Promise.all([foto, c?.renderer?.compileAsync && c.kamera ? c.renderer.compileAsync(grup, c.kamera, T.sahne) : null]).catch(() => {}), new Promise((r) => setTimeout(r, 3500))]);
  }
  T.kabaGizle?.(true); let gir = T.uzakAg?.material?.name === 'agridagi_uzak' ? 1 : null, birakti = false; // uzak görünüş zaten uydu renginde: belirme gerekmez
  const oku4 = (e) => (x, z) => { const u = kik(Math.round((x - B.x0) / DX), NX - 1), v = kik(Math.round((z - B.z0) / DZ), NZ - 1); return Y[(v * NX + u) * 4 + e] / 255; };
  return { grup, karolar: K, malzeme: malz, sec: (x, y, z) => siklikSec(K, x, y, z, ayar), yuzey: (m, s = {}) => agriYuzeyi(m, { mobil, ...s }), kar: oku4(3), tas: oku4(2), kayakHatti: kayak.hat, yukseklik: iz,
    guncelle(dt, d) {
      const u = kutuUzak(d.px, d.pz); gir ??= u > 300 ? 0 : 1; gir = Math.min(1, gir + dt / 4); AGRI_U.uAgGir.value = gir * (1 - smo(AGRIDAGI.birak - 1400, AGRIDAGI.birak - 150, u)); birim(d.kx, d.kz); // uzaktan yaklaşınca yavaşça belirir, silinmeden önce geri söner
    },
    birak() {
      if (birakti) return; birakti = true; T.kabaGizle?.(false); grup.removeFromParent(); for (const l of L) l.g.dispose(); malz.dispose();
      for (const [ad, t] of [['tAgH', tH], ['tAgY', tY], ['tAgK', tK], ['tAgR', tR], ['tAgG', gur], ['tAgMol', mol]]) { t.dispose(); if (AGRI_U[ad].value === t) AGRI_U[ad].value = null; } // fotoğraf dokuları önbellekte kalır (ekran kartından düşer)
      AGRI_U.tAgDet.value?.dispose(); AGRI_U.tAgDetN.value?.dispose();
    } };
}
