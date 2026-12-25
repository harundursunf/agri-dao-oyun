// Taşlıçay, Murat Nehri'nin gerçek yatağı: doğuda çakıllı, kollara ayrılan örgülü yatak (x −100…2290), batıda kasabayı dolanan tek kollu kıvrım
// (z 735…−1165) ve nehrin üstündeki yol köprüsünün (−552, 569) kirişi, korkuluğu, ayakları. Kodla çizim.
// Ölçü: ana kolun ekseni ve eni uydudan kesit kesit izlendi; yan kollar uydudan okundu; çakıl, ıslak çakıl, ot ve gölcük 2 m'lik sınıf ızgarası
//   (renk eşiği); ağaçların yeri uydudaki taçlardan. Hepsi veri/taslicay/nehir.json'da (üreten: araclar/taslicay-nehir-veri.mjs). Uydu yaz sonu, su azken çekilmiş.
// Köprünün biçimi videodan: üç gözlü, dolu gövdeli iki ayak, düz beton kiriş, üç borulu alçak korkuluk; boyu uydudan (~53 m, iki yanı dolgu).
// Tahmin: kıyı yarlarının yüksekliği (0,9–1,5 m), ağaç boyları ve türü, köprü ayaklarının tam yeri (açıklık üçe bölündü) ve kalınlığı, yan kolların su düzeyi
//   (arazi verisi 30 m'lik: kol, altındaki en yüksek yerin üstünden akıtıldı, iki yanı çakılla dolduruldu; hiçbir kol akış yönünde yükselmez).
// Sınır: mesire kıyısı (taslicay-kiyi.js; x −700…−100, z 850…1300) bu dosyada çizilmez; oranın karşı yakasındaki çakıl da (x −250…−100) boş bırakıldı.
//   nehirVeri(sehir, veri): dunyaKur'dan önce, kiyiVeri'den SONRA. Nehir şeridini ölçülen eksene ve ene çeker, yan kolları ekler (haritada da görünür),
//     yataktaki yanlış ağaçları siler, kıyı ağaçlarını sehir.mahalleAgac'a ekler.   nehirBos(x, z): ot, kaya, ağaç konmaz.
//   nehirKur(zemin, { mobil }) → { grup, sayi }: araziye serilen tek yüzey ağı (su, ıslak kenar, çakıl, ot gölgelendiricide maskeyle ayrılır), parça parça.
import * as THREE from './lib/three.module.js';
import { AYAR, PALET } from './sahne.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { Ag, puruzDoku } from './stadyum.js';

export const NEHIR_YER = [{ ad: 'Murat Nehri', x: 1100, z: 1230, r: 1300 }, { x: -800, z: -200, r: 1050 }]; // kurulma noktaları

// ===== yardımcılar =====
const yum = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const rast = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const kare2 = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const u = x - ax - t * dx, v = z - az - t * dz; return u * u + v * v; }, uzak2 = (...a) => Math.sqrt(kare2(...a));
const uzakCizgi = (x, z, p, n = 2) => { let e = 1e18; for (let i = n; i < p.length; i += n) { const u = kare2(x, z, p[i - n], p[i - n + 1], p[i], p[i + 1]); if (u < e) e = u; } return Math.sqrt(e); };
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const kapali = (p) => [...p, p[0], p[1]];

// ===== veri =====
let V = null, KOPRU = null, YOLLAR = [], SERIT = [];
const kiyida = (x, z) => x > -600 && x < 10 && z > 690 && z < 1235; // taslicay-kiyi.js'in ağaçları
const BIRLES = 21; // kıyı alanının nehir şeridi burada biter (kiyiVeri): doğudaki yatak ona bağlanır
// sınıf ızgarasını açar: bayt = sınıf × 32 + (uzunluk − 1); 31 ise uzunluk ardından gelen 2 bayt
function sinifAc(S) {
  const b = atob(S.d), o = new Uint8Array(S.nx * S.nz); let k = 0;
  for (let i = 0; i < b.length; i++) { const v = b.charCodeAt(i), n = v & 31; let u = n + 1; if (n === 31) { u = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); i += 2; } o.fill(v >> 5, k, (k += u)); }
  return o;
}
// ölçülen ekseni su şeridine çevirir: en 2 m'lik basamaklarla değişir; iki uçta haritadaki şeridin enine yanaşır
function seritler(d, p, g0, bas, son) {
  const n = p.length / 3, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2])); const T = L[n - 1], r = []; let q = [...bas], g = g0;
  for (let i = 0; i < n; i++) { const w = p[i * 3 + 2], u = Math.min(L[i], T - L[i]), v = w + (g0 - w) * (1 - yum(0, 70, u)), e = Math.abs(v - g) > (u < 70 ? 1.01 : 1.8) ? Math.round(v / 2) * 2 : g; q.push(p[i * 3], p[i * 3 + 1]); if (e !== g) { if (q.length > 2) r.push({ ...d, g, p: q, k: 1 }); q = [p[i * 3], p[i * 3 + 1]]; g = e; } }
  q.push(...son); if (q.length > 2) r.push({ ...d, g, p: q, k: 1 }); return r;
}
export function nehirVeri(sehir, veri) {
  if (!veri?.ana || !Array.isArray(sehir?.dereler) || !Array.isArray(sehir?.yollar)) return { kol: 0, agac: 0 };
  if (sehir.taslicayNehir) return { kol: 0, agac: 0 }; const murat = (d) => d.nehir && d.ad === 'Murat Nehri', enYakin = (d, x, z) => { let e = [1e9, 0]; for (let i = 0; i < d.p.length; i += 2) { const u = Math.hypot(d.p[i] - x, d.p[i + 1] - z); if (u < e[0]) e = [u, i]; } return e; };
  const yeni = []; let degisen = 0; V = veri;
  for (const d of sehir.dereler) {
    if (!murat(d) || d.g < 20) { yeni.push(d); continue; } let kal = d;
    for (const ad of ['dogu', 'bati']) { const a = veri.ana[ad], [u0, i0] = enYakin(kal, a[0], a[1]), [u1, i1] = enYakin(kal, a.at(-3), a.at(-2)); if (u0 > 30 || u1 > 30 || i1 <= i0) continue;
      yeni.push({ ...kal, p: kal.p.slice(0, i0 + 2) }, ...seritler(kal, a, kal.g, kal.p.slice(i0, i0 + 2), kal.p.slice(i1, i1 + 2))); kal = { ...kal, p: kal.p.slice(i1) }; degisen++; }
    if (kal.p.length > 2) yeni.push(kal);
  }
  if (degisen !== 2) { V = null; return { kol: 0, agac: 0 }; } // başka ilçe ya da başka çizgi: dokunma
  for (const k of veri.kol) if (k.ad !== 'dere') { let w = 0; for (let i = 2; i < k.p.length; i += 3) w += (k.p[i] * 3) / k.p.length; yeni.push({ g: Math.max(2, Math.round(w * 0.7)), p: k.p.filter((_, i) => i % 3 < 2), ad: 'Murat Nehri', kol: 1, k: 1 }); } // dere: haritada zaten var
  sehir.dereler = yeni.filter((d) => d.p.length > 2);
  const yakin = (p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] > -160 && p[i] < 2400 && p[i + 1] > 850 && p[i + 1] < 1560) || (p[i] > -1260 && p[i] < -420 && p[i + 1] > -1260 && p[i + 1] < 800)) return true; return false; };
  SERIT = sehir.dereler.filter((d) => yakin(d.p)).map((d) => ({ p: [...d.p], g: d.g, k: d.nehir || d.kol }));
  const YP = Object.values(veri.yatak), yatakta = (x, z) => YP.some((p) => icinde(x, z, p)), agac0 = sehir.mahalleAgac?.length ?? 0, orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += (p[i] * 2) / p.length; z += (p[i + 1] * 2) / p.length; } return [x, z]; };
  sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => kiyida(x, z) || (!yatakta(x, z) && suya(x, z) > 1)); const silinen = agac0 - sehir.mahalleAgac.length, A = nehirAgac(AYAR.mobil); sehir.mahalleAgac.push(...A); (sehir.agacOlculu ??= []).push(...YP);
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((d) => !yatakta(...orta(d.p ?? d)));
  KOPRU = sehir.yollar.find((y) => y.k && uzakCizgi(-552, 569, y.p) < 6) ?? null; if (KOPRU) KOPRU = { p: [...KOPRU.p], g: KOPRU.g, s: KOPRU.s };
  YOLLAR = sehir.yollar.filter((y) => !y.k && y.p?.length > 3 && yakin(y.p)).map((y) => ({ p: [...y.p], g: y.g })); 
  sehir.taslicayNehir = true; return { kol: veri.kol.length, agac: A.length, silinen };
}
// en yakın su kenarına uzaklık (içeride eksi)
function suya(x, z) { let e = 1e9; for (const p of [V.ana.dogu, V.ana.bati, ...V.kol.map((k) => k.p)]) for (let i = 3; i < p.length; i += 3) if (Math.abs(p[i] - x) < 60 && Math.abs(p[i + 1] - z) < 60) e = Math.min(e, uzak2(x, z, p[i - 3], p[i - 2], p[i], p[i + 1]) - (p[i - 1] + p[i + 2]) / 4); return e; }
export function nehirAgac(mobil = false) { // [x, z, tür (0 kavak, 1 yayvan), boy]; telefonda koruluk seyrek, kıyı sırası tam
  if (!V) return []; const L = [], s = V.agac, h = (i, n) => parseInt(s.slice(i, i + n), 36);
  for (let i = 0; i + 8 <= s.length; i += 8) { const x = h(i, 3) - 1300, z = h(i + 3, 3) - 1300, d = suya(x, z); if (d < 0.6 || SERIT.some((s) => s.k && uzakCizgi(x, z, s.p) < s.g / 2 + 0.6) || (mobil && (i / 8) % 5 > (d < 14 ? 3 : 1))) continue; L.push([x, z, h(i + 6, 1), h(i + 7, 1) / 2]); } return L;
}
const _bos = new Map(); // 4 m'lik hücre
export function nehirBos(x, z) {
  if (!V || !((x > -110 && x < 2300 && z > 890 && z < 1500) || (x > -1210 && x < -450 && z > -1200 && z < 750))) return false; const i = Math.floor(x / 4), j = Math.floor(z / 4), k = i * 65536 + j; let v = _bos.get(k);
  if (v === undefined) { const X = i * 4 + 2, Z = j * 4 + 2; _bos.set(k, (v = Object.values(V.yatak).some((p) => icinde(X, Z, p)) || suya(X, Z) < 5)); } return v;
}

// ===== su yüzü: her hat akış yönünde hiç yükselmez, altındaki arazinin üstünde kalır (üst zarf), sonra yumuşatılır =====
function hatKur(p, Y) {
  const ham = []; for (let i = 0; i < p.length; i += 3) ham.push([p[i], p[i + 1], p[i + 2]]);
  const Q = [ham[0]]; for (let i = 1; i < ham.length; i++) { const a = ham[i - 1], b = ham[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 1; k <= n; k++) Q.push(a.map((v, j) => v + ((b[j] - v) * k) / n)); }
  let H = Q.map(([x, z, w], i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, w: w / 2, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L }; });
  H.forEach((q) => { let t = -1e9; const R = q.w + 1.5; for (let d = -R; d <= R + 0.01; d += R / 4) t = Math.max(t, Y(q.x - q.tz * d, q.z + q.tx * d)); q.t = t + 0.36; });
  if (H[0].t < H.at(-1).t - 0.05) { H.reverse(); H.forEach((q) => { q.tx = -q.tx; q.tz = -q.tz; }); } // akış yönü: yüksek uçtan alçağa
  let v = -1e9; for (let i = H.length - 1; i >= 0; i--) { v = Math.max(v, H[i].t); H[i].y = v; }
  for (let t = 0; t < 4; t++) { const e = H.map((q) => q.y); for (let i = 1; i < H.length - 1; i++) H[i].y = Math.max(H[i].t, (e[i - 1] + 2 * e[i] + e[i + 1]) / 4); v = -1e9; for (let i = H.length - 1; i >= 0; i--) { v = Math.max(v, H[i].y); H[i].y = v; } }
  return H;
}

// ===== maske: R su kenarına uzaklık (0,5 kenar, ±12 m), G ot, B açık çakıl, A gri çakıl =====
const SU_M = 12;
function maskeKur(S, hatlar, k) {
  const { nx, nz, h } = S, C = sinifAc(S), X0 = S.x0 - 0.5, Z0 = S.z0 - 0.5, su = new Float32Array(nx * nz).fill(-SU_M); // X0: ilk hücrenin sol kenarı
  for (const H of hatlar) for (let i = 0; i < H.length - 1; i += 2) { const a = H[i], b = H[Math.min(H.length - 1, i + 2)], R = Math.max(a.w, b.w) + SU_M, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor((Math.min(a.z, b.z) - R - Z0) / h)); j <= Math.min(nz - 1, Math.floor((Math.max(a.z, b.z) + R - Z0) / h)); j++) for (let q = Math.max(0, Math.floor((Math.min(a.x, b.x) - R - X0) / h)); q <= Math.min(nx - 1, Math.floor((Math.max(a.x, b.x) + R - X0) / h)); q++) {
      const x = X0 + (q + 0.5) * h - a.x, z = Z0 + (j + 0.5) * h - a.z, t = Math.max(0, Math.min(1, (x * dx + z * dz) / l2)), u = x - dx * t, w = z - dz * t, v = a.w + (b.w - a.w) * t - Math.sqrt(u * u + w * w); if (v > su[j * nx + q]) su[j * nx + q] = v; } }
  const n = [0, 0, 0, 0, 0], mx = Math.floor(nx / k), mz = Math.floor(nz / k), D = new Uint8Array(mx * mz * 4), r = k; // k: hücre birleştirme (telefonda 2)
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const c = (j * nx + i) * k; if (!C[c] && su[c] === -SU_M && i > 1 && i < mx - 2 && j > 1 && j < mz - 2 && !C[c - 2] && !C[c + 2 * k] && !C[c - 2 * nx] && !C[c + 2 * k * nx]) continue; let s = 0, m = 0; n.fill(0); for (let b = -r; b < k + r; b++) for (let a = -r; a < k + r; a++) { const X = Math.min(nx - 1, Math.max(0, i * k + a)), Z = Math.min(nz - 1, Math.max(0, j * k + b)); n[C[Z * nx + X]]++; m++; if (a >= 0 && a < k && b >= 0 && b < k) s += su[Z * nx + X] / (k * k); }
    const o = (j * mx + i) * 4, gol = (n[4] / m - 0.5) * 6, v = Math.max(s, n[4] ? gol : -SU_M), t = Math.max(1, m - n[4]); D[o] = Math.round(255 * Math.max(0, Math.min(1, 0.5 + v / (2 * SU_M)))); D[o + 1] = Math.round((255 * (n[3] + n[4] * 0.5)) / t); D[o + 2] = Math.round((255 * n[1]) / t); D[o + 3] = Math.round((255 * n[2]) / t); }
  const T = new THREE.DataTexture(D, mx, mz, THREE.RGBAFormat); T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 4; T.needsUpdate = true;
  const oku = (x, z) => { const i = Math.floor((x - X0) / (h * k)), j = Math.floor((z - Z0) / (h * k)); return i < 0 || j < 0 || i >= mx || j >= mz ? null : (j * mx + i) * 4; };
  return { T, x0: X0, z0: Z0, bx: mx * h * k, bz: mz * h * k, su: (x, z) => { const o = oku(x, z); return o === null ? -SU_M : (D[o] / 255 - 0.5) * 2 * SU_M; }, cakil: (x, z) => { const o = oku(x, z); return o === null ? 0 : (D[o + 2] + D[o + 3]) / 255; } };
}

// ===== malzeme: su, ıslak kenar, çakıl, ot, toprak tek ağda; kışın kenardan buz tutar, kar araziyle aynı =====
const rgb = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
function yatakMalzeme(M, U, mobil) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }), su = PALET.su ? '#' + PALET.su.getHexString() : '#4f8796';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { tMaske: { value: M.T }, uMaske: { value: new THREE.Vector4(M.x0, M.z0, M.bx, M.bz) }, uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aYatak; varying vec4 vYatak; varying vec3 vYer, vYukari;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYatak = aYatak; vYer = (modelMatrix * vec4(transformed, 1.0)).xyz; vYukari = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vYatak; varying vec3 vYer, vYukari; uniform sampler2D tMaske, tCakil, tOt, tKarFoto; uniform vec4 uMaske; uniform float uKar, uIslak, uKarFotoVar, uSaat; float nSu = 0.0, nKar = 0.0, nBuz = 0.0; vec2 nEgim = vec2(0.0);
      ${KAR_RENK_GLSL}
      float nH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float nN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(nH(i), nH(i + vec2(1.0, 0.0)), u.x), mix(nH(i + vec2(0.0, 1.0)), nH(i + vec2(1.0, 1.0)), u.x), u.y); }
      float nIsik(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
      float nDalga(vec2 p, vec2 a) { vec2 q = vec2(dot(p, a), dot(p, vec2(-a.y, a.x))); return nN(vec2(q.x * 0.55 - uSaat * 0.75, q.y * 1.5)) * 0.6 + nN(vec2(q.x * 1.3 - uSaat * 1.5, q.y * 2.9 + 7.0)) * 0.4; } // akış boyunca uzayan kırışık`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vYer.xz, akis = normalize(vYatak.zw + vec2(1e-4, 0.0)); float px = length(fwidth(p)), yakin = 1.0 - smoothstep(0.03, 0.3, px), orta = 1.0 - smoothstep(0.3, 2.5, px), n0 = nN(p / 31.0 + 3.0), n1 = nN(p / 5.3 + 11.0), n2 = nN(p / 1.1 + 5.0), yar = clamp(vYatak.y, 0.0, 1.0);
      vec4 mk = texture2D(tMaske, (p + (vec2(n1, nN(p / 4.1 + 23.0)) - 0.5) * 2.6 + (vec2(n2, nN(p / 0.9 + 41.0)) - 0.5) * 0.7 * orta - uMaske.xy) / uMaske.zw); // sınıf sınırı: 2 m'lik basamak görünmesin
      float su = (texture2D(tMaske, (p + (vec2(n2, n1) - 0.5) * 0.5 - uMaske.xy) / uMaske.zw).r - 0.5) * ${(SU_M * 2).toFixed(1)}, kenarY = max(0.12, px * 0.7); nSu = smoothstep(-kenarY, kenarY, su) * (1.0 - step(0.5, yar));
      float iz = nN(vec2(dot(p, akis) / 46.0, dot(p, vec2(-akis.y, akis.x)) / 3.6)), ck = nIsik(texture2D(tCakil, p / 1.5).rgb) * 0.55 + nIsik(texture2D(tCakil, p / 5.3 + 0.37).rgb) * 0.45; // akışın bıraktığı uzun izler · çakıl dokusunun aydınlığı
      vec3 acik = ${rgb('#b7a888')} * (0.86 + 0.24 * n0) * (0.9 + 0.2 * iz), gri = ${rgb('#8b887c')} * (0.84 + 0.3 * iz), toprak = ${rgb('#8d7a5a')} * (0.86 + 0.28 * n1), ot = mix(${rgb('#7c8248')}, ${rgb('#5f7038')}, smoothstep(0.3, 0.75, n1 * 0.6 + n0 * 0.4));
      float cakP = clamp(mk.b + mk.a, 0.0, 1.0), otP = smoothstep(0.32, 0.68, mk.g + (n2 - 0.5) * 0.3 * orta), topP = clamp(1.0 - mk.g - cakP, 0.0, 1.0); vec3 c = mix(mix(gri, acik, smoothstep(0.2, 0.8, mk.b / max(cakP, 0.05))), toprak, smoothstep(0.25, 0.75, topP));
      c *= mix(1.0, clamp(0.34 + ck * 1.5, 0.42, 1.65), mix(0.35, 0.85, yakin)); vec3 otF = texture2D(tOt, p * 0.17).rgb; ot *= mix(0.92 + 0.16 * n2, 0.35 + 2.6 * nIsik(otF), 0.8 * max(yakin, 0.3)); c = mix(c, ot, otP * 0.92);
      // yar yüzü: yatay katmanlı toprak, üstünde ot
      if (yar > 0.02) { float kat = nN(vec2(vYer.y * 5.5 + n1 * 1.5, dot(p, akis) * 0.12)), dik = 1.0 - smoothstep(0.55, 0.85, vYukari.y); c = mix(mix(toprak, ot, 0.55) * (0.8 + 0.5 * ck), mix(${rgb('#7a6245')}, ${rgb('#a08a66')}, kat) * (0.7 + 0.6 * ck), dik); }
      float islak = (1.0 - smoothstep(0.1, 3.4, -su + (n1 - 0.5) * 2.2)) * (1.0 - nSu) * (1.0 - yar); c *= mix(1.0, 0.5, islak * 0.85) * (1.0 - 0.24 * uIslak);
      float derin = smoothstep(0.0, 4.2, su + (iz - 0.5) * 2.0), kirik = nDalga(p, akis); vec3 suR = mix(mix(c * 0.62, ${rgb(su)}, 0.45), ${rgb(su)} * mix(1.0, 0.8, derin), smoothstep(0.0, 0.5, derin)); suR *= 0.93 + 0.14 * kirik * orta;
      suR = mix(suR, ${rgb('#c9d2cf')}, 0.34 * smoothstep(0.7, 0.86, kirik) * (1.0 - smoothstep(1.0, 5.0, su)) * orta); // sığ kenarda köpük kırıntısı
      // kış: kenardan başlayan buz, ortada yer yer açık su
      nBuz = smoothstep(0.2, 0.7, uKar) * (1.0 - smoothstep(1.6, 6.5, su + (n1 - 0.5) * 6.0 + (iz - 0.5) * 3.0) * 0.8) * nSu; suR = mix(suR * mix(1.0, 0.6, smoothstep(0.2, 0.7, uKar)), mix(${rgb('#a9bcc4')}, ${rgb('#d5dfe3')}, n2 * 0.5 + iz * 0.5), nBuz);
      c = mix(c, suR, nSu); diffuseColor.rgb = c;
      if (uKar > 0.005) { float kN = nN(p * 0.065 + 4.1), yuk = smoothstep(0.42, 0.76, vYukari.y + (kN - 0.5) * 0.22), ort = smoothstep(0.08, 0.88, uKar + (kN - 0.5) * 0.32); nKar = mix(yuk * ort * 0.96, yuk, smoothstep(0.4, 0.74, uKar));
        nKar *= mix(1.0, smoothstep(0.55, 0.95, nBuz) * smoothstep(0.3, 0.6, n1 * 0.6 + n0 * 0.4), nSu) * (1.0 - 0.5 * islak * (1.0 - smoothstep(0.5, 0.9, uKar))); diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(p), nKar); } // arazideki karla aynı renk ve ölçü (stiller/ortak.js)
      float al = smoothstep(0.02, 0.98, vYatak.x + (n1 * 0.55 + n2 * 0.45 * orta + 0.225 * (1.0 - orta) - 0.5) * 0.9 * (1.0 - abs(vYatak.x * 2.0 - 1.0))); diffuseColor.a *= al; if (diffuseColor.a < 0.02) discard;
      if (px < 0.6) { float e = 0.05, sn = 1.0 - smoothstep(0.1, 0.6, px); // eğim dünya ekseninde (x, z): suda dalga, karada çakıl
        if (nSu > 0.02) { float d0 = nDalga(p, akis), g = 0.16; nEgim += vec2(nDalga(p + vec2(g, 0.0), akis) - d0, nDalga(p + vec2(0.0, g), akis) - d0) / g * 0.16 * nSu * (1.0 - nBuz) * sn; }
        ${mobil ? '' : 'if (nSu < 0.98) { float c0 = nIsik(texture2D(tCakil, p / 1.5).rgb); nEgim += vec2(nIsik(texture2D(tCakil, (p + vec2(e, 0.0)) / 1.5).rgb) - c0, nIsik(texture2D(tCakil, (p + vec2(0.0, e)) / 1.5).rgb) - c0) / e * 0.02 * (1.0 - nSu) * (1.0 - otP * 0.7) * (1.0 - nKar) * yakin; }'} }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(mix(roughnessFactor, 0.5, max(islak * 0.8, uIslak * 0.6)), mix(0.24, 0.42, nBuz), nSu); roughnessFactor = mix(roughnessFactor, 0.9, nKar);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(clamp(nEgim.x, -0.8, 0.8), 0.0, clamp(nEgim.y, -0.8, 0.8), 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (nKar > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * nKar * (uKarFotoVar > 0.5 ? 0.3 : 1.0);');
  };
  m.customProgramCacheKey = () => 'taslicay-nehir-1' + (mobil ? 'm' : '') + su; m.userData.outlineParameters = { visible: false }; return m;
}

// ===== kurulum =====
const PARCA = { dogu: (x, z, n) => Math.min(n - 1, Math.max(0, Math.floor(((x + 100) / 2400) * n))), bati: (x, z, n) => Math.min(n - 1, Math.max(0, Math.floor(((z + 1190) / 1930) * n))) };
export function nehirKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'taslicay_nehir'; if (!V) return { grup, sayi: { cizim: 0, ucgen: 0 }, parcalar: [] };
  const Y = (x, z) => zemin.y(x, z), iz = zemin.yakin?.dx ? zemin.yakin : { x0: -2600, z0: -3000, dx: 16, dz: 16 }, INCE = mobil ? 8 : 4, IN = iz.dx / INCE, KABA = 2; // INCE: su kıyısında hücre; uzağında iki katı (arazi ağının çizgilerine oturur)
  const bos = new THREE.DataTexture(new Uint8Array([150, 145, 138, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const U = { tCakil: { value: bos }, tOt: { value: bos }, uSaat: { value: 0 } }; if (typeof document !== 'undefined') { doku('cakil_renk').then((t) => { if (t) U.tCakil.value = t; }).catch(() => 0); doku('cayir_renk').then((t) => { if (t) U.tOt.value = t; }).catch(() => 0); }
  const parcalar = [], bolgeler = {}, engel = [], MENZIL = mobil ? 750 : 2600; let ucgen = 0;
  const ekle = (g, malz, ad, kok, golge) => { g.computeBoundingSphere(); const o = new THREE.Mesh(g, malz), k = g.boundingSphere, u = g.index.count / 3, l = new THREE.LOD(); o.name = 'nehir_' + ad; o.receiveShadow = true; o.castShadow = golge && !mobil; l.name = 'nehir_lod_' + ad; l.position.set(...kok); l.addLevel(o, 0); l.addLevel(new THREE.Object3D(), MENZIL + k.radius); grup.add(l);
    if (!golge) o.onBeforeRender = () => { U.uSaat.value = (performance.now() / 1000) % 4000; }; parcalar.push({ ad, x: kok[0] + k.center.x, z: kok[2] + k.center.z, r: k.radius, ucgen: u, uzak: MENZIL + k.radius, kok }); ucgen += u; return o; };

  for (const ad of ['dogu', 'bati']) {
    const kiyi = []; if (ad === 'dogu') for (const s of SERIT) if (s.k && s.g > 12) for (let i = 0; i < s.p.length; i += 2) if (s.p[i] > -150 && s.p[i] < 45 && s.p[i + 1] > 1000) kiyi.push(s.p[i], s.p[i + 1], s.g); // kıyı alanının şeridi: karşı yakanın ıslak kenarı ve kotu için
    const ham = [V.ana[ad], ...(ad === 'dogu' ? V.kol.map((k) => k.p) : []), ...(kiyi.length > 5 ? [kiyi] : [])], hatlar = ham.map((p, i) => hatKur(p, Y)), YT = V.yatak[ad], YK = kapali(YT), M = maskeKur(V.sinif[ad], hatlar, mobil ? 2 : 1);
    // hat, yol ve şerit parçaları 32 m'lik kovalarda
    const KV = 32, kova = new Map(), koy = (a, b, R, o) => { for (let i = Math.floor((Math.min(a.x, b.x) - R) / KV); i <= Math.floor((Math.max(a.x, b.x) + R) / KV); i++) for (let j = Math.floor((Math.min(a.z, b.z) - R) / KV); j <= Math.floor((Math.max(a.z, b.z) + R) / KV); j++) { const k = i * 65536 + j; let l = kova.get(k); if (!l) kova.set(k, (l = [])); l.push(o); } };
    hatlar.forEach((H, n) => { for (let i = 1; i < H.length; i++) koy(H[i - 1], H[i], 42, { n, a: H[i - 1], b: H[i] }); });
    const cift = (p, f) => { for (let i = 2; i < p.length; i += 2) f({ x: p[i - 2], z: p[i - 1] }, { x: p[i], z: p[i + 1] }); };
    for (const y of YOLLAR) cift(y.p, (a, b) => koy(a, b, y.g / 2 + 6, { yol: y.g / 2, a, b })); for (const s of SERIT) cift(s.p, (a, b) => koy(a, b, s.g / 2 + INCE * 2, { serit: s.g / 2, a, b }));
    // bir noktadaki yüzey: { h kot, a görünürlük, d su kenarına uzaklık, tx, tz akış }
    const nokta = (x, z) => {
      const t = Y(x, z), l = kova.get(Math.floor(x / KV) * 65536 + Math.floor(z / KV)) ?? [], en = new Map(); let yol = 1e9, st = false;
      for (const o of l) { const dx = o.b.x - o.a.x, dz = o.b.z - o.a.z, s = Math.max(0, Math.min(1, ((x - o.a.x) * dx + (z - o.a.z) * dz) / (dx * dx + dz * dz || 1))), ux = x - o.a.x - dx * s, uz = z - o.a.z - dz * s, u = Math.sqrt(ux * ux + uz * uz);
        if (o.yol) { yol = Math.min(yol, u - o.yol); continue; } if (o.serit) { if (u < o.serit + INCE * 1.5) st = true; continue; } const d = u - o.a.w - (o.b.w - o.a.w) * s, e = en.get(o.n); if (!e || d < e.d) en.set(o.n, { d, y: o.a.y + (o.b.y - o.a.y) * s, tx: o.a.tx, tz: o.a.tz, sol: dx * (z - o.a.z) - dz * (x - o.a.x) }); }
      let d = 1e9, ak = [ad === 'dogu' ? -1 : 0, ad === 'dogu' ? 0.1 : -1], suK = null; for (const e of en.values()) if (e.d < d) { d = e.d; ak = [e.tx, e.tz]; suK = e; }
      const kenar = Math.max(icinde(x, z, YT) ? uzakCizgi(x, z, YK) : -9, d < 9 ? 9 * (1 - Math.max(0, d - 3) / 6) : -9); if (kenar <= 0) return { h: t + 0.05, a: 0, d, ak, t }; let a = yum(0, 9, kenar);
      if (ad === 'dogu') { a *= yum(-100, -72, x) * (1 - yum(2262, 2288, x)); if (x < BIRLES + 60) { const b = SERIT_KIYI(x, z); a *= Math.max(yum(BIRLES + 8, BIRLES + 46, x), b); } } else a *= (1 - yum(705, 735, z)) * yum(-1165, -1138, z);
      a *= yum(0.6, 4, yol); let h;
      if (d <= 0) h = suK.y; else { h = t + 0.1 + (M.cakil(x, z) > 0.5 ? 0.16 * rast(Math.round(x), Math.round(z)) : 0.06); for (const e of en.values()) if (e.d < 34) h = Math.max(h, e.d <= 0 ? e.y : e.y + 0.04 + 0.24 * yum(0, 3, e.d) - Math.max(0, e.d - 3) * 0.05); if (st) h = Math.max(h, t + 0.42); }
      return { h: t + 0.05 + (h - t - 0.05) * yum(0, 0.5, a), a, d, ak, t };
    };
    // iki boy hücre: kıyıda ince, uzağında kaba; ince hücrenin kaba komşuya bakan ara köşesi ortalamadan (çatlak kalmaz)
    const ALT_A = mobil ? 0.05 : 0, K = INCE * KABA, sx0 = Math.min(...YT.filter((_, i) => i % 2 === 0)) - 24, sx1 = Math.max(...YT.filter((_, i) => i % 2 === 0)) + 24, sz0 = Math.min(...YT.filter((_, i) => i % 2)) - 24, sz1 = Math.max(...YT.filter((_, i) => i % 2)) + 24;
    const gx = iz.x0 + Math.floor((sx0 - iz.x0) / iz.dx) * iz.dx, gz = iz.z0 + Math.floor((sz0 - iz.z0) / iz.dz) * iz.dz, KX = Math.ceil((sx1 - gx) / K), KZ = Math.ceil((sz1 - gz) / K), FX = KX * KABA + 1, FZ = KZ * KABA + 1, tur = new Uint8Array(KX * KZ), kot = new Float32Array(FX * FZ).fill(NaN), N = new Array(FX * FZ);
    const al = (i, j) => (N[j * FX + i] ??= nokta(gx + i * INCE, gz + j * INCE));
    for (let j = 0; j < KZ; j++) for (let i = 0; i < KX; i++) { const c = [al(i * 2, j * 2), al(i * 2 + 2, j * 2), al(i * 2, j * 2 + 2), al(i * 2 + 2, j * 2 + 2), al(i * 2 + 1, j * 2 + 1)]; if (!c.some((q) => q.a > 0)) continue; const d = Math.min(...c.map((q) => Math.abs(q.d))), dd = Math.min(...c.map((q) => q.d)), DD = Math.max(...c.map((q) => q.d)); tur[j * KX + i] = d < (mobil ? 1 : 9) || (dd < 0 && DD > 0) ? 2 : 1; }
    const tk = (i, j) => (i < 0 || j < 0 || i >= KX || j >= KZ ? 0 : tur[j * KX + i]);
    for (let j = 0; j < KZ; j++) for (let i = 0; i < KX; i++) if (tk(i, j) === 2) for (const [p, q, a, b, c, e, f, g] of [[i - 1, j, 0, 1, 0, 0, 0, 2], [i + 1, j, 2, 1, 2, 0, 2, 2], [i, j - 1, 1, 0, 0, 0, 2, 0], [i, j + 1, 1, 2, 0, 2, 2, 2]]) if (tk(p, q) === 1) { const o = al(i * 2 + a, j * 2 + b), u = al(i * 2 + c, j * 2 + e), v = al(i * 2 + f, j * 2 + g); o.h = (u.h + v.h) / 2; o.a = (u.a + v.a) / 2; }
    const ix = new Map(), P = [], NR = [], AT = [], TRI = [], ver = (i, j) => { const k = j * FX + i; let v = ix.get(k); if (v === undefined) { const q = al(i, j); v = P.length / 3; ix.set(k, v); P.push(gx + i * INCE, q.h, gz + j * INCE); AT.push(q.a, 0, ...q.ak); kot[k] = q.h; } return v; };
    const dort = (i, j, s) => { const a = ver(i, j), b = ver(i + s, j), c = ver(i, j + s), d = ver(i + s, j + s); if ([a, b, c].some((v) => AT[v * 4] > ALT_A)) TRI.push(a, c, b); if ([b, c, d].some((v) => AT[v * 4] > ALT_A)) TRI.push(b, c, d); };
    for (let j = 0; j < KZ; j++) for (let i = 0; i < KX; i++) { const t = tk(i, j); if (t === 1) dort(i * 2, j * 2, 2); else if (t) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dort(i * 2 + a, j * 2 + b, 1); }
    NR.length = P.length; NR.fill(0); for (let k = 0; k < TRI.length; k += 3) { const [a, b, c] = [TRI[k] * 3, TRI[k + 1] * 3, TRI[k + 2] * 3], e = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], f = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of [a, b, c]) for (let q = 0; q < 3; q++) NR[v + q] += n[q]; }
    // yüzeyin kotu (ağdaki üçgenlerle aynı); suda dip: su yüzünden en çok 0,45 m aşağısı
    const setY = (x, z) => { const u = (x - gx) / K, v = (z - gz) / K, i = Math.floor(u), j = Math.floor(v), t = tk(i, j); if (!t) return null; const s = t === 1 ? 2 : 1, a = Math.floor((x - gx) / (INCE * s)) * s, b = Math.floor((z - gz) / (INCE * s)) * s, p = (x - gx) / (INCE * s) - a / s, q = (z - gz) / (INCE * s) - b / s, h = (m, n) => kot[(b + n) * FX + a + m], y = p + q <= 1 ? h(0, 0) + (h(s, 0) - h(0, 0)) * p + (h(0, s) - h(0, 0)) * q : h(s, s) + (h(0, s) - h(s, s)) * (1 - p) + (h(s, 0) - h(s, s)) * (1 - q); return Number.isNaN(y) ? null : y; };

    // ----- kıyı yarları: dik yüz, üstünde düz dudak, arkaya araziye inen sırt -----
    if (ad === 'dogu') for (const { p: yp, h } of V.yar) {
      const S = []; let L = 0; for (let i = 0; i < yp.length; i += 2) { if (i) { const l = Math.hypot(yp[i] - yp[i - 2], yp[i + 1] - yp[i - 1]), n = Math.max(1, Math.round(l / (mobil ? 14 : 4))); for (let k = 1; k <= n; k++) S.push([yp[i - 2] + ((yp[i] - yp[i - 2]) * k) / n, yp[i - 1] + ((yp[i + 1] - yp[i - 1]) * k) / n, L + (l * k) / n]); L += l; } else S.push([yp[0], yp[1], 0]); }
      const orta = S[Math.floor(S.length / 2)], T2 = S.map((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), mt = T2[Math.floor(S.length / 2)], yon = nokta(orta[0] - mt[1] * 5, orta[1] + mt[0] * 5).d < nokta(orta[0] + mt[1] * 5, orta[1] - mt[0] * 5).d ? 1 : -1; // su hangi yanda
      const G = S.map(([x, z, s], i) => { const nx = -T2[i][1] * yon, nz = T2[i][0] * yon, k = yum(0, 14, Math.min(s, L - s)), oy = 0.5 * (rast(Math.round(x), 3) - 0.5), y = (d) => { const X = x + nx * d, Z = z + nz * d; return Math.max(Y(X, Z), setY(X, Z) ?? -1e9); }, alt = y(0.6), ust = Math.max(alt + (h + oy * 0.6) * k, y(-0.4) + 0.05), sirt = 5 + 4 * rast(Math.round(z), 7), r = (d, Yk) => [x + nx * d, Yk, z + nz * d]; return { q: [r(0.45 * k, alt - 0.25), r(0, ust), r(-1.3, Math.max(ust - 0.05, y(-1.3) + 0.04)), r(-sirt * 0.6, Math.max(alt + (ust - alt) * 0.55, y(-sirt * 0.6) + 0.04)), r(-sirt, y(-sirt) - 0.06)], n: [[nx, 0.25, nz], [nx * 0.3, 1, nz * 0.3], [0, 1, 0], [-nx * 0.2, 1, -nz * 0.2], [-nx * 0.1, 1, -nz * 0.1]], t: T2[i] }; });
      const b0 = P.length / 3; for (const g of G) g.q.forEach((q, j) => { for (const yuz of j === 1 ? [0, 1] : [0]) { const n = j === 1 && !yuz ? [g.n[0][0], 0.25, g.n[0][2]] : g.n[j], l = Math.hypot(...n); P.push(...q); NR.push(...n.map((v) => v / l)); AT.push(j === 4 ? 0.35 : 1, 1, ...g.t); } }); // dudakta iki köşe: keskin kenar
      for (let i = 1; i < G.length; i++) for (const [a, b] of [[0, 1], [2, 3], [3, 4], [4, 5]]) { const k = [b0 + (i - 1) * 6 + a, b0 + i * 6 + a, b0 + i * 6 + b, b0 + (i - 1) * 6 + b], e = [0, 1, 2].map((q) => P[k[1] * 3 + q] - P[k[0] * 3 + q]), f = [0, 1, 2].map((q) => P[k[3] * 3 + q] - P[k[0] * 3 + q]), w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ters = w[0] * NR[k[0] * 3] + w[1] * NR[k[0] * 3 + 1] + w[2] * NR[k[0] * 3 + 2] < 0; if (ters) TRI.push(k[0], k[2], k[1], k[0], k[3], k[2]); else TRI.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
      for (let i = 1; i < S.length; i++) if (Math.min(S[i][2], L - S[i][2]) > 8) engel.push([S[i - 1][0], S[i - 1][1], S[i][0], S[i][1], 0.4]);
    }

    // ----- parçalara böl -----
    const n = mobil ? (ad === 'dogu' ? 3 : 2) : ad === 'dogu' ? 5 : 3, BL = Array.from({ length: n }, () => ({ v: new Map(), p: [], n: [], a: [], i: [] })), malz = yatakMalzeme(M, U, mobil);
    for (let k = 0; k < TRI.length; k += 3) { const x = (P[TRI[k] * 3] + P[TRI[k + 1] * 3] + P[TRI[k + 2] * 3]) / 3, z = (P[TRI[k] * 3 + 2] + P[TRI[k + 1] * 3 + 2] + P[TRI[k + 2] * 3 + 2]) / 3, B = BL[PARCA[ad](x, z, n)]; for (let q = 0; q < 3; q++) { const t = TRI[k + q]; let v = B.v.get(t); if (v === undefined) { v = B.p.length / 3; B.v.set(t, v); const l = Math.hypot(NR[t * 3], NR[t * 3 + 1], NR[t * 3 + 2]) || 1; B.p.push(P[t * 3], P[t * 3 + 1], P[t * 3 + 2]); B.n.push(NR[t * 3] / l, NR[t * 3 + 1] / l, NR[t * 3 + 2] / l); B.a.push(AT[t * 4], AT[t * 4 + 1], AT[t * 4 + 2], AT[t * 4 + 3]); } B.i.push(v); } }
    BL.forEach((B, i) => { if (!B.i.length) return; let x = 0, z = 0; const m = B.p.length / 3; for (let k = 0; k < B.p.length; k += 3) { x += B.p[k] / m; z += B.p[k + 2] / m; } const kok = [x, Y(x, z), z], g = new THREE.BufferGeometry(), p = new Float32Array(B.p.length); for (let k = 0; k < p.length; k++) p[k] = B.p[k] - kok[k % 3];
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.n), 3)); g.setAttribute('aYatak', new THREE.BufferAttribute(new Float32Array(B.a), 4)); g.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(B.i) : new Uint16Array(B.i), 1)); ekle(g, malz, ad + i, kok, false).renderOrder = 1; });
    bolgeler[ad] = { hatlar, setY, su: M.su, nokta, kutu: [gx, gz, gx + KX * K, gz + KZ * K], ham };
  }

  const kopru = KOPRU ? kopruKur(Y, mobil, engel) : null; if (kopru) ekle(kopru.g, kopru.m, 'kopru', kopru.kok, true);
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ----- yürünen yüzey ve çarpışma -----
  const yuzey = (x, z) => { for (const b of Object.values(bolgeler)) { if (x < b.kutu[0] || z < b.kutu[1] || x > b.kutu[2] || z > b.kutu[3]) continue; const y = b.setY(x, z); if (y !== null) return b.su(x, z) > 0.3 ? y - 0.45 : y; } return null; };
  const H = 8, ek = new Map(); engel.forEach(([a, b, c, d, r], n) => { for (let i = Math.floor((Math.min(a, c) - r) / H); i <= Math.floor((Math.max(a, c) + r) / H); i++) for (let j = Math.floor((Math.min(b, d) - r) / H); j <= Math.floor((Math.max(b, d) + r) / H); j++) { const k = i * 65536 + j; let l = ek.get(k); if (!l) ek.set(k, (l = [])); l.push(n); } });
  const eskiE = zemin.engelMi, eskiY = zemin.yuzeyY;
  zemin.engelMi = (x, z, ...k) => { const l = ek.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l) for (const n of l) { const [a, b, c, d, r] = engel[n]; if (uzak2(x, z, a, b, c, d) < r) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  zemin.yuzeyY = (x, z, ...k) => { const e = eskiY ? eskiY.call(zemin, x, z, ...k) : Y(x, z); if (x < -1230 || x > 2320 || z < -1210 || z > 1530) return e; const y = yuzey(x, z); return y === null || zemin.yolYuzey?.y(x, z) != null ? e : Math.max(e, y); }; // yolun kotuna dokunma
  // ----- sürüş: suda çamur gibi direnç (kıyı alanındaki ve doğudaki şeritte de); yol ve köprü suyun üstünden geçer -----
  const SK = 32, serit = new Map(); for (const s of SERIT) if (s.k && s.g > 8) for (let i = 2; i < s.p.length; i += 2) { const o = [s.p[i - 2], s.p[i - 1], s.p[i], s.p[i + 1], s.g / 2], R = o[4]; for (let a = Math.floor((Math.min(o[0], o[2]) - R) / SK); a <= Math.floor((Math.max(o[0], o[2]) + R) / SK); a++) for (let b = Math.floor((Math.min(o[1], o[3]) - R) / SK); b <= Math.floor((Math.max(o[1], o[3]) + R) / SK); b++) { const k = a * 65536 + b, l = serit.get(k); if (l) l.push(o); else serit.set(k, [o]); } }
  const suda = (x, z) => { // 0..0,9 (koyler.js'teki dereyle aynı)
    let d = -9; for (const b of Object.values(bolgeler)) if (x > b.kutu[0] && z > b.kutu[1] && x < b.kutu[2] && z < b.kutu[3] && b.setY(x, z) !== null) d = Math.max(d, b.su(x, z));
    for (const [a, b, c, e, r] of serit.get(Math.floor(x / SK) * 65536 + Math.floor(z / SK)) ?? []) d = Math.max(d, r - uzak2(x, z, a, b, c, e));
    return d <= 0.3 || zemin.kopruY?.(x, z) != null || zemin.yolUstunde?.(x, z) ? 0 : 0.9 * yum(0.3, 1.8, d);
  };
  const SAR = { camur: (e) => (x, z) => Math.max(e(x, z), suda(x, z)), zeminTuru: (e) => (x, z) => (suda(x, z) > 0.3 ? 'camur' : e(x, z)) };
  // koyler.js sonradan yüklenip bu işlevleri yeniden yazar: her çağrıda bakılır. Sargının yerinde olduğu işlevin kendisinden değil sudaki değerden anlaşılır:
  // balikgolu.js de aynı işlevleri sarıyor, işleve bakılınca ikisi her karede birbirini sarıp zinciri uzatıyordu (oyun yavaşlayıp "Maximum call stack" ile duruyordu)
  let sina = null; for (const s of SERIT) { for (let i = 0; i < s.p.length && !sina; i += 2) if (suda(s.p[i], s.p[i + 1]) > 0.8) sina = [s.p[i], s.p[i + 1]]; if (sina) break; }
  const yerinde = { camur: () => zemin.camur(...sina) >= suda(...sina) - 1e-6, zeminTuru: () => zemin.zeminTuru(...sina) === 'camur' };
  const konum = () => { if (sina) for (const ad in SAR) { const e = zemin[ad]; if (typeof e === 'function' && !yerinde[ad]()) zemin[ad] = SAR[ad](e.bind(zemin)); } }; konum();
  return { grup, sayi: { cizim: parcalar.length, ucgen }, parcalar, bolgeler, engel, yuzey, kopru, suda, konum };
}
// kıyı alanının şeridi (x < 21): yatak yalnız karşı (kuzeydoğu) yakada, şeridin kenarından başlar → 0..1
function SERIT_KIYI(x, z) {
  let e = 1e9, yan = 0, g = 0; for (const s of SERIT) if (s.k && s.g > 12) for (let i = 2; i < s.p.length; i += 2) { const ax = s.p[i - 2], az = s.p[i - 1], bx = s.p[i], bz = s.p[i + 1]; if (Math.min(ax, bx) > x + 80 || Math.max(ax, bx) < x - 80 || Math.min(az, bz) > z + 260) continue; const u = uzak2(x, z, ax, az, bx, bz); if (u < e) { e = u; g = s.g / 2; yan = (bx - ax) * (z - az) - (bz - az) * (x - ax); } }
  return yan > 0 ? yum(-0.6, 3.5, e - g) : 0; // akış batıya: sağ yan kuzey
}

// ===== köprü =====
const KOP = { bas: 13.6, son: 67, KIRIS: 0.92, TAS: 0.42 }; // köprünün gerçek uçları (haritadaki 73 m'lik parçanın başından, m); aradan öncesi ve sonrası dolgu
function kopruKur(Y, mobil, engel) {
  const { p, g, s: sinif } = KOPRU, w = g / 2, PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36 }[sinif] ?? 0.42, L = [0]; for (let i = 2; i < p.length; i += 2) L.push(L.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const T = L.at(-1), yA = Y(p[0], p[1]) + PAY, yB = Y(p.at(-2), p.at(-1)) + PAY, gy = (s) => yA + ((yB - yA) * s) / T; // sahne.js köprüyü iki ucu arasında düz çizer
  const al = (s) => { let k = 1; while (k < L.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1]), dx = p[k * 2] - p[k * 2 - 2], dz = p[k * 2 + 1] - p[k * 2 - 1], l = Math.hypot(dx, dz); return { x: p[k * 2 - 2] + dx * t, z: p[k * 2 - 1] + dz * t, tx: dx / l, tz: dz / l, s, y: gy(s) }; };
  const A = Object.assign(new Ag(2.6), { kok: [al(T / 2).x, gy(T / 2), al(T / 2).z] }), Q = (q, o, d, y) => [q.x - q.tz * o * d, y, q.z + q.tx * o * d], UST = [0, 1, 0], ALT = [0, -1, 0], BET = '#b3aea2', KOYU = '#8f897d', E = w + 0.5, ADIM = mobil ? 12 : 6, N = Math.round(T / ADIM), KS = [...new Set([...Array.from({ length: N + 1 }, (_, i) => (T * i) / N), KOP.bas, KOP.son])].sort((a, b) => a - b).map(al);
  const kutu = (q, a0, a1, b0, b1, y0, y1, renk, { ust = true, alt = false } = {}) => { const k = (a, b, y) => [q.x + q.tx * a - q.tz * b, y, q.z + q.tz * a + q.tx * b], yan = [-q.tz, 0, q.tx], ileri = [q.tx, 0, q.tz]; A.dort([k(a0, b1, y0), k(a1, b1, y0), k(a1, b1, y1), k(a0, b1, y1)], renk, yan); A.dort([k(a0, b0, y0), k(a1, b0, y0), k(a1, b0, y1), k(a0, b0, y1)], renk, yan.map((v) => -v)); A.dort([k(a1, b0, y0), k(a1, b1, y0), k(a1, b1, y1), k(a1, b0, y1)], renk, ileri); A.dort([k(a0, b0, y0), k(a0, b1, y0), k(a0, b1, y1), k(a0, b0, y1)], renk, ileri.map((v) => -v)); if (ust) A.dort([k(a0, b0, y1), k(a1, b0, y1), k(a1, b1, y1), k(a0, b1, y1)], renk, UST); if (alt) A.dort([k(a0, b0, y0), k(a1, b0, y0), k(a1, b1, y0), k(a0, b1, y0)], renk, ALT); };
  for (let i = 1; i < KS.length; i++) {
    const a = KS[i - 1], b = KS[i], acik = (a.s + b.s) / 2 > KOP.bas && (a.s + b.s) / 2 < KOP.son, ton = 0.95 + 0.08 * rast(i, 3);
    if (acik) { A.dort([Q(a, 1, E - 0.45, a.y - KOP.KIRIS + 0.12), Q(b, 1, E - 0.45, b.y - KOP.KIRIS + 0.12), Q(b, -1, E - 0.45, b.y - KOP.KIRIS + 0.12), Q(a, -1, E - 0.45, a.y - KOP.KIRIS + 0.12)], KOYU, ALT); }
    for (const o of [1, -1]) { const dis = [-a.tz * o, 0, a.tx * o], alt = (q) => (acik ? q.y - KOP.TAS : Math.min(Y(...[0, 2].map((k) => Q(q, o, E, 0)[k])) - 0.35, q.y - 0.3));
      A.dort([Q(a, o, E, alt(a)), Q(b, o, E, alt(b)), Q(b, o, E, b.y + 0.16), Q(a, o, E, a.y + 0.16)], BET, dis, { ton }); // döşeme kenarı; dolguda yere kadar inen duvar
      A.dort([Q(a, o, w - 0.05, a.y + 0.16), Q(b, o, w - 0.05, b.y + 0.16), Q(b, o, E, b.y + 0.16), Q(a, o, E, a.y + 0.16)], '#c2bdb1', UST, { ton }); A.dort([Q(a, o, w - 0.05, a.y - 0.05), Q(b, o, w - 0.05, b.y - 0.05), Q(b, o, w - 0.05, b.y + 0.16), Q(a, o, w - 0.05, a.y + 0.16)], BET, dis.map((v) => -v)); // bordür
      if (acik) { A.dort([Q(a, o, E - 0.3, a.y - KOP.KIRIS), Q(b, o, E - 0.3, b.y - KOP.KIRIS), Q(b, o, E - 0.3, b.y - KOP.TAS), Q(a, o, E - 0.3, a.y - KOP.TAS)], '#a59f92', dis, { ton }); A.dort([Q(a, o, E - 0.3, a.y - KOP.TAS), Q(b, o, E - 0.3, b.y - KOP.TAS), Q(b, o, E, b.y - KOP.TAS), Q(a, o, E, a.y - KOP.TAS)], KOYU, ALT); A.dort([Q(a, o, E - 0.75, a.y - KOP.KIRIS), Q(b, o, E - 0.75, b.y - KOP.KIRIS), Q(b, o, E - 0.3, b.y - KOP.KIRIS), Q(a, o, E - 0.3, a.y - KOP.KIRIS)], KOYU, ALT); } // kiriş
      engel.push([...[a, b].flatMap((q) => { const v = Q(q, o, w + 0.3, 0); return [v[0], v[2]]; }), 0.24]); }
  }
  // korkuluk: ince direkler ve üç yatay boru; kuzey yüzünde yer yer beyaz boyalı gözler (videodaki gibi)
  const DA = mobil ? 4 : 2, ND = Math.round(T / DA); for (const o of [1, -1]) { const kuzey = al(T / 2).tx * o < 0;
    for (let i = 0; i <= ND; i++) { const q = al((T * i) / ND), b = (w + 0.3) * o; kutu(q, -0.05, 0.05, b - 0.05, b + 0.05, q.y + 0.1, q.y + 1.08, '#8c8f90', { ust: !mobil });
      if (i === ND) continue; const r = al((T * (i + 1)) / ND), beyaz = kuzey && i % 5 < 3; for (const [h, e] of [[0.98, 0.07], [0.66, 0.05], [0.36, 0.05]]) { const c = beyaz ? '#e6e6e0' : '#a9acab'; for (const yn of mobil ? [1] : [1, -1]) A.dort([Q(q, o, w + 0.3 + 0.03 * yn, q.y + h - e / 2), Q(r, o, w + 0.3 + 0.03 * yn, r.y + h - e / 2), Q(r, o, w + 0.3 + 0.03 * yn, r.y + h + e / 2), Q(q, o, w + 0.3 + 0.03 * yn, q.y + h + e / 2)], c, [-q.tz * o * yn, 0, q.tx * o * yn], { iki: mobil }); if (!mobil) A.dort([Q(q, o, w + 0.27, q.y + h + e / 2), Q(r, o, w + 0.27, r.y + h + e / 2), Q(r, o, w + 0.33, r.y + h + e / 2), Q(q, o, w + 0.33, q.y + h + e / 2)], c, UST); } } }
  // iki orta ayak (dolu gövde, iki ucu sivri, üstünde başlık) ve kenar ayaklar
  const ayak = []; for (const t of [1 / 3, 2 / 3]) { const q = al(KOP.bas + (KOP.son - KOP.bas) * t), y0 = Y(q.x, q.z) - 0.9, y1 = q.y - KOP.KIRIS, bw = E - 0.55; ayak.push([q.x, q.z, y1 - Y(q.x, q.z)]); kutu(q, -0.85, 0.85, -bw - 0.1, bw + 0.1, y1 - 0.32, y1 + 0.02, BET, { ust: false, alt: true });
    const k = (a, b, y, e) => { const f = y === y0 ? 1 + e : 1; return [q.x + q.tx * a * f - q.tz * b, y, q.z + q.tz * a * f + q.tx * b]; }, C = [[-0.6, -bw + 0.6], [0, -bw - 0.35], [0.6, -bw + 0.6], [0.6, bw - 0.6], [0, bw + 0.35], [-0.6, bw - 0.6]]; for (let i = 0; i < 6; i++) { const [a0, b0] = C[i], [a1, b1] = C[(i + 1) % 6], na = b1 - b0, nb = -(a1 - a0), m = [(a0 + a1) / 2, (b0 + b1) / 2], sg = na * m[0] + nb * m[1] < 0 ? -1 : 1; A.dort([k(a0, b0, y0, 0.25), k(a1, b1, y0, 0.25), k(a1, b1, y1 - 0.3, 0), k(a0, b0, y1 - 0.3, 0)], '#a8a295', [(q.tx * na - q.tz * nb) * sg, 0, (q.tz * na + q.tx * nb) * sg]); } }
  for (const [s, yn] of [[KOP.bas, 1], [KOP.son, -1]]) { const q = al(s), y0 = Math.min(Y(q.x, q.z), Y(q.x + q.tx * yn * 3, q.z + q.tz * yn * 3)) - 0.6; A.dort([Q(q, 1, E, y0), Q(q, -1, E, y0), Q(q, -1, E, q.y - 0.05), Q(q, 1, E, q.y - 0.05)], '#a59f92', [q.tx * yn, 0, q.tz * yn]);
    for (const o of [1, -1]) { const k = (d, m, y) => [q.x - q.tz * o * d + q.tx * yn * m, y, q.z + q.tx * o * d + q.tz * yn * m], yer = (d, m) => Y(...[0, 2].map((e) => k(d, m, 0)[e])), u = [k(E, 0, q.y - 0.1), k(E + 2.6, 1.6, Math.max(yer(E + 2.6, 1.6) + 0.35, q.y - 1.5))]; for (const [dd, iki] of [[0, true]]) A.dort([k(E + dd, 0, y0), k(E + 2.6 + dd, 1.6, yer(E + 2.6, 1.6) - 0.5), u[1], u[0]], '#aaa497', [q.tx * yn, 0, q.tz * yn], { iki }); } } // kanat duvarı
  const m = AYAR.malzeme?.('bina', { vertexColors: true, map: typeof document === 'undefined' ? null : puruzDoku() }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true }), o = A.ag(m, 'kopru'); return { g: o.geometry, m, kok: A.kok, gy, al, T, ayak, w };
}
