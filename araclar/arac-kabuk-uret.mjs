// Uzaktaki park etmiş ve giden arabaların kabuğu (ornek/arac-kalabalik.js): sade araç modelinin (araclar-modeller.js, ic: false)
// dış biçimini az dörtgenle saran kabuk + modelin yan, üst, ön ve arka görünüşünün resmi. Tarayıcısız, saniyeler sürer.
//   node araclar/arac-kabuk-uret.mjs            araç modellerinden biri değişince yeniden koşulur
// Çıktı: ornek/arac-kabuk-veri.js (köşeler, lamba ve teker ölçüleri), ornek/varlik/doku/arac_kabuk.webp (boya dışındaki renkler),
// arac_kabuk_n.webp (R, G: görünüş düzlemindeki normal; B: boya payı) ve telefon için 512/ altındaki küçükleri.
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), lib = new URL('../ornek/lib/', import.meta.url).href;
registerHooks({ resolve: (ad, b, devam) => devam(ad === 'three' ? lib + 'three.module.js' : ad.startsWith('three/addons/') ? lib + 'jsm/' + ad.slice(13) : ad, b) });
const THREE = await import(lib + 'three.module.js');
const { aracModeliOlustur } = await import('../ornek/araclar-modeller.js');

const TURLER = ['sedan', 'hatchback', 'sportif', 'suv', 'kamyonet', 'panelvan', 'minibus', 'taksi'];
const YUK = { minibus: 2.45 }; // tavanı bagajlı araçta kabuğun üst sınırı (m): bagaj kabuğa girmesin
const DILIM = 15, ACI = 7, UST = 5; // boyuna dilim; yarım kesitte nokta (tepe dahil), bunların bel üstünde kalanı (alttaki ikisi etek ve taban)
const EN = 1024, HE = 512, HB = 256, ARA = 4, KAT = 3; // resim eni, hücre eni ve boyu, hücre içi aralık, üst örnekleme

function ucgenler(tur) {
  const m = aracModeliOlustur(tur, { mobil: false, ic: false, renk: '#ffffff' }), P = [], N = [], C = [], B = [], K = [];
  m.grup.updateMatrixWorld(true);
  m.grup.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry.attributes.pbr) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes, boya = /boya/.test(o.name) ? 1 : 0;
    for (let i = 0; i < a.position.count; i++) {
      P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      C.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); B.push(boya); K.push(a.kanal.getX(i));
    }
  });
  return { P, N, C, B, K, n: P.length / 9, m };
}

const AKS = (T) => { const o = [[], []]; for (let i = 0; i < T.P.length; i += 3) if (T.P[i + 1] < 0.03 && Math.abs(T.P[i]) > 0.5) o[T.P[i + 2] > 0 ? 0 : 1].push(T.P[i + 2]); return o.map((l) => +((Math.min(...l) + Math.max(...l)) / 2).toFixed(3)); }; // yere değen köşelerin z ortası

// ---- kesit: z düzleminin üçgenlerle kesiştiği doğru parçaları, sonra merkezden her açıya en uzak nokta ----
function kesitler(T, tur) {
  const { P, n } = T; let z0 = 1e9, z1 = -1e9, gov = 0;
  for (let i = 0; i < P.length; i += 3) { z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  for (let i = 0; i < n * 3; i++) if (T.B[i] && P[i * 3 + 1] < 0.85) gov = Math.max(gov, Math.abs(P[i * 3])); // gövde yarı eni: ayna dışarıda kalır
  const yS = YUK[tur] ?? 9, ADIM = 0.04, zs = []; for (let z = z0 + 0.01; z <= z1 - 0.01; z += ADIM) zs.push(z);
  const aci = []; for (let a = -9; a <= 90; a += 3) aci.push(a * Math.PI / 180);
  const yc = (THREE.MathUtils.clamp((YUK[tur] ?? T.yMax) * 0.42, 0.55, 1.0));
  const ham = zs.map((z) => {
    const r = new Float32Array(aci.length);
    for (let t = 0; t < n; t++) {
      const i = t * 9, uc = [];
      for (let k = 0; k < 3; k++) {
        const a = i + k * 3, b = i + ((k + 1) % 3) * 3, da = P[a + 2] - z, db = P[b + 2] - z;
        if ((da < 0) === (db < 0)) continue; const f = da / (da - db); uc.push([P[a] + (P[b] - P[a]) * f, P[a + 1] + (P[b + 1] - P[a + 1]) * f]);
      }
      if (uc.length < 2) continue;
      for (const s of [1, -1]) { // simetrik: iki yanı da sağ yarıya katla
        const x1 = THREE.MathUtils.clamp(uc[0][0] * s, -gov, gov), y1 = Math.min(uc[0][1], yS) - yc, x2 = THREE.MathUtils.clamp(uc[1][0] * s, -gov, gov), y2 = Math.min(uc[1][1], yS) - yc;
        for (let k = 0; k < aci.length; k++) {
          const cx = Math.cos(aci[k]), cy = Math.sin(aci[k]), c1 = cx * y1 - cy * x1, c2 = cx * y2 - cy * x2;
          if ((c1 < 0) === (c2 < 0)) continue; const f = c1 / (c1 - c2), u = (x1 + (x2 - x1) * f) * cx + (y1 + (y2 - y1) * f) * cy; if (u > r[k]) r[k] = u;
        }
      }
    }
    return r;
  });
  // ince boşlukları kapat (dilim ±1 komşusuyla en büyük); uçlarda 12 cm içerinin en büyüğü (ön ve arka yüz dolu dursun)
  const R = ham.map((_, i) => ham[i].map((v, k) => { let e = v; const uc = i < 2 ? 3 : i > ham.length - 3 ? 3 : 1; for (let q = Math.max(0, i - uc); q <= Math.min(ham.length - 1, i + uc); q++) e = Math.max(e, ham[q][k] * (Math.abs(q - i) > 1 ? 0.985 : 1)); return Math.max(e, 0.08); }));
  // aksların dışında kalan uçlarda gövdenin altı (m)
  const uc = AKS(T).map((z, w) => z + (w ? -1 : 1) * 0.30), yUc = [9, 9]; for (let i = 0; i < P.length; i += 3) { const w = P[i + 2] > uc[0] + 0.12 ? 0 : P[i + 2] < uc[1] - 0.12 ? 1 : -1; if (w >= 0 && Math.abs(P[i]) < gov * 0.8) yUc[w] = Math.min(yUc[w], P[i + 1]); }
  return { zs, aci, R, yc, gov, uc, yUc };
}
// Az çizgiyle en iyi uyan dilim ve açıları seç: en az hata katan çizgi sırayla atılır
function sec({ zs, aci, R }) {
  const Z = zs.length, A = aci.length, kiris = (r1, r2, a1, a2, a) => a2 - a1 < 1e-6 ? r1 : Math.sin(a2 - a1) / (Math.sin(a2 - a) / r1 + Math.sin(a - a1) / r2);
  const hata = (iz, ia) => { // iz, ia: seçili sıra numaraları
    const ara = Array.from({ length: iz.length }, (_, s) => { const o = new Float32Array(A), r = R[iz[s]]; for (let q = 0; q < ia.length - 1; q++) for (let k = ia[q]; k <= ia[q + 1]; k++) o[k] = kiris(r[ia[q]], r[ia[q + 1]], aci[ia[q]], aci[ia[q + 1]], aci[k]); return o; });
    let h = 0; for (let s = 0; s < iz.length - 1; s++) for (let i = iz[s]; i < iz[s + 1]; i++) { const f = (i - iz[s]) / (iz[s + 1] - iz[s]); for (let k = 0; k < A; k++) { const d = ara[s][k] + (ara[s + 1][k] - ara[s][k]) * f - R[i][k]; h += d * d * (d > 0 ? 1 : 1.4); } }
    return h;
  };
  let ia = [...Array(A).keys()].filter((k) => k % 2 === 0 || k === A - 1), iz = [...Array(Z).keys()].filter((i) => i % 2 === 0 || i === Z - 1);
  const azalt = (l, hedef, f) => { while (l.length > hedef) { let en = 1e9, b = 1; for (let i = 1; i < l.length - 1; i++) { const h = f(l.filter((_, k) => k !== i)); if (h < en) { en = h; b = i; } } l.splice(b, 1); } };
  const kaba = iz.filter((_, i) => i % 3 === 0 || i === iz.length - 1); azalt(ia, UST, (l) => hata(kaba, l)); azalt(iz, DILIM, (l) => hata(l, ia));
  return { iz, ia, h: Math.sqrt(hata(iz, ia) / (Z * A)) };
}

// ---- görünüşler: dik izdüşüm, derinlik tamponu ----
// yan: +x'ten bakış (u = −z, v = y); ust: u = −z, v = x; on: +z'den (u = −x... aynadan simetrik), arka: −z'den
const GOR = { yan: { u: (p) => -p[2], v: (p) => p[1], d: (p) => p[0], nu: 2, nus: -1, nv: 1 }, ust: { u: (p) => -p[2], v: (p) => p[0], d: (p) => p[1], nu: 2, nus: -1, nv: 0 }, on: { u: (p) => p[0], v: (p) => p[1], d: (p) => p[2], nu: 0, nus: 1, nv: 1 }, arka: { u: (p) => p[0], v: (p) => p[1], d: (p) => -p[2], nu: 0, nus: 1, nv: 1 } };
function ciz(T, g, u0, v0, w, h, olcek) {
  const G = GOR[g], W = w * KAT, H = h * KAT, S = olcek * KAT, dz = new Float32Array(W * H).fill(-1e9), sira = new Int32Array(W * H).fill(-1), ba = new Float32Array(W * H * 2);
  for (let t = 0; t < T.n; t++) {
    const k = [0, 1, 2].map((i) => { const p = T.P.slice(t * 9 + i * 3, t * 9 + i * 3 + 3); return [(G.u(p) - u0) * S, (G.v(p) - v0) * S, G.d(p)]; });
    const al = (k[1][0] - k[0][0]) * (k[2][1] - k[0][1]) - (k[2][0] - k[0][0]) * (k[1][1] - k[0][1]); if (Math.abs(al) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(k[0][0], k[1][0], k[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(k[0][0], k[1][0], k[2][0]))), y0 = Math.max(0, Math.floor(Math.min(k[0][1], k[1][1], k[2][1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(k[0][1], k[1][1], k[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, b1 = ((px - k[0][0]) * (k[2][1] - k[0][1]) - (k[2][0] - k[0][0]) * (py - k[0][1])) / al, b2 = ((k[1][0] - k[0][0]) * (py - k[0][1]) - (px - k[0][0]) * (k[1][1] - k[0][1])) / al;
      if (b1 < -1e-4 || b2 < -1e-4 || b1 + b2 > 1.0001) continue; const d = k[0][2] + (k[1][2] - k[0][2]) * b1 + (k[2][2] - k[0][2]) * b2, i = y * W + x;
      if (d > dz[i]) { dz[i] = d; sira[i] = t; ba[i * 2] = b1; ba[i * 2 + 1] = b2; }
    }
  }
  const renk = new Float32Array(w * h * 3), nor = new Float32Array(w * h * 3), dolu = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0; const c = [0, 0, 0], nn = [0, 0]; let boya = 0;
    for (let j = 0; j < KAT; j++) for (let i = 0; i < KAT; i++) {
      const q = (y * KAT + j) * W + x * KAT + i, t = sira[q]; if (t < 0) continue; s++; const b1 = ba[q * 2], b2 = ba[q * 2 + 1], b0 = 1 - b1 - b2, o = t * 9;
      const n = [0, 1, 2].map((e) => T.N[o + e] * b0 + T.N[o + 3 + e] * b1 + T.N[o + 6 + e] * b2), L = Math.hypot(...n) || 1; nn[0] += n[G.nu] * G.nus / L; nn[1] += n[G.nv] / L;
      if (T.B[t * 3]) boya++; else for (let e = 0; e < 3; e++) c[e] += T.C[o + e] * b0 + T.C[o + 3 + e] * b1 + T.C[o + 6 + e] * b2;
    }
    if (!s) continue; const i = y * w + x; dolu[i] = 1; for (let e = 0; e < 3; e++) renk[i * 3 + e] = c[e] / s; nor[i * 3] = nn[0] / s; nor[i * 3 + 1] = nn[1] / s; nor[i * 3 + 2] = boya / s;
  }
  if (g !== 'ust') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, yk = v0 + (y + 0.5) / olcek; if (dolu[i] || yk > 0.42) continue; dolu[i] = 1; for (let e = 0; e < 3; e++) renk[i * 3 + e] = 0.012; nor[i * 3 + 1] = -0.6; } // aracın altı: koyu gölge
  for (let tur = 0; tur < 24; tur++) { // boş kenarları komşu renkle doldur (kabuk modelin dışına taşınca arka plan görünmesin)
    const ek = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (dolu[i]) continue; const k = []; if (x && dolu[i - 1]) k.push(i - 1); if (x < w - 1 && dolu[i + 1]) k.push(i + 1); if (y && dolu[i - w]) k.push(i - w); if (y < h - 1 && dolu[i + w]) k.push(i + w); if (k.length) ek.push([i, k]); }
    if (!ek.length) break; for (const [i, k] of ek) for (let e = 0; e < 3; e++) { renk[i * 3 + e] = k.reduce((a, q) => a + renk[q * 3 + e], 0) / k.length; nor[i * 3 + e] = k.reduce((a, q) => a + nor[q * 3 + e], 0) / k.length; } for (const [i] of ek) dolu[i] = 1;
  }
  return { renk, nor };
}

const SAT = Math.ceil(TURLER.length / 2), BOY = SAT * HB, A1 = new Uint8Array(EN * BOY * 3), A2 = new Uint8Array(EN * BOY * 3).fill(128), srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const VERI = {};
TURLER.forEach((tur, sira) => {
  const T = ucgenler(tur), ust = { yMax: 0 }; for (let i = 1; i < T.P.length; i += 3) ust.yMax = Math.max(ust.yMax, T.P[i]); T.yMax = ust.yMax;
  const ks = kesitler(T, tur), s = sec(ks), nokta = [];
  for (const i of s.iz) { const yari = s.ia.map((k) => [ks.R[i][k] * Math.cos(ks.aci[k]), ks.yc + ks.R[i][k] * Math.sin(ks.aci[k])]); yari[UST - 1][0] = 0;
    const xe = Math.max(...ks.R[i].slice(0, 9).map((r, k) => r * Math.cos(ks.aci[k]))); const uc = ks.zs[i] > ks.uc[0] ? ks.yUc[0] : ks.zs[i] < ks.uc[1] ? ks.yUc[1] : 0.04; yari.unshift([xe * 0.95, uc], [xe, Math.max(0.34, uc + 0.12)]); // iki aks arasında etek yere iner, uçlarda tampon altında biter: altı resimde koyu (aracın altındaki gölge), tekerler resimde
    for (const [x, y] of yari) nokta.push([x, Math.max(0.02, y), ks.zs[i]]); for (const [x, y] of yari.slice(0, -1).reverse()) nokta.push([-x, Math.max(0.02, y), ks.zs[i]]); }
  const S = ACI * 2 - 1; // kesit başına köşe: sağ alt → tepe → sol alt
  const z0 = ks.zs[0] - 0.01, z1 = ks.zs.at(-1) + 0.01, yM = Math.max(...nokta.map((p) => p[1])) + 0.02, g = ks.gov + 0.02, L = z1 - z0;
  const olcek = Math.min((HE - ARA * 3) / (L + 2 * g), (HB - ARA * 3) / (yM + 2 * g)), X0 = (sira % 2) * HE, Y0 = Math.floor(sira / 2) * HB, w1 = Math.floor(L * olcek), w2 = Math.floor(2 * g * olcek), h1 = Math.floor(yM * olcek), h2 = Math.floor(2 * g * olcek);
  const yer = { yan: [ARA, ARA, w1, h1, -z1, 0], ust: [ARA, ARA * 2 + h1, w1, h2, -z1, -g], on: [ARA * 2 + w1, ARA, w2, h1, -g, 0], arka: [ARA * 2 + w1, ARA * 2 + h1, w2, Math.min(h1, HB - ARA * 3 - h1), -g, 0] };
  // arka görünüş üst görünüşün yanına sığmazsa (yüksek araç) alttan kesilir; ölçek aynı kalır
  if (yer.arka[3] < h1) { const o2 = Math.min(1, yer.arka[3] / h1); yer.arka[6] = o2; }
  const hucre = {};
  for (const ad of ['yan', 'ust', 'on', 'arka']) {
    const [x, y, w, h, u0, v0, kis = 1] = yer[ad], w3 = Math.floor(w * kis), r = ciz(T, ad, u0, v0, w3, h, olcek * kis);
    for (let j = 0; j < h; j++) for (let i = 0; i < w3; i++) { const q = (j * w3 + i) * 3, d = ((Y0 + y + (h - 1 - j)) * EN + X0 + x + i) * 3; for (let e = 0; e < 3; e++) A1[d + e] = srgb(r.renk[q + e]); A2[d] = Math.round(127.5 + 127.5 * r.nor[q]); A2[d + 1] = Math.round(127.5 + 127.5 * r.nor[q + 1]); A2[d + 2] = Math.round(255 * r.nor[q + 2]); }
    hucre[ad] = [(X0 + x) / EN, 1 - (Y0 + y + h) / BOY, olcek * kis / EN, olcek * kis / BOY, u0, v0].map((v) => +v.toFixed(6)); // uv = kök + (görünüş konumu − [u0, v0]) · ölçek
  }
  // dörtgenlerin görünüşü: yüzey normaline göre (0 yan, 1 üst, 2 ön, 3 arka)
  const n3 = (a, b, c, d) => { const e = [0, 1, 2].map((i) => c[i] - a[i]), f = [0, 1, 2].map((i) => d[i] - b[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
  let yuz = ''; for (let i = 0; i < DILIM - 1; i++) for (let j = 0; j < S - 1; j++) { const a = nokta[i * S + j], b = nokta[(i + 1) * S + j], c = nokta[(i + 1) * S + j + 1], d = nokta[i * S + j + 1], n = n3(a, b, c, d).map(Math.abs); yuz += n[1] > 0.6 ? 1 : n[2] > n[0] ? (a[2] + b[2] > z0 + z1 ? 2 : 3) : 0; }
  const m = T.m, f = m.farNoktalari[0], st = m.stopNoktalari[0], yuv = (v) => +v.toFixed(3);
  VERI[tur] = { p: nokta.flatMap((p) => p.map((v) => Math.round(v * 1000))), yuz, hucre: [hucre.yan, hucre.ust, hucre.on, hucre.arka], far: [f.x, f.y, f.z].map(yuv), stop: [st.x, st.y, st.z].map(yuv), aks: null, R: yuv(m.surusAyar?.tekerYaricap ?? m.tekerYaricap), en: yuv(ks.gov), z: [yuv(z0), yuv(z1)], boy: yuv(yM) };
  VERI[tur].aks = AKS(T);
  console.log(tur, 'model', T.n, 'üçgen · kabuk hatası', (s.h * 100).toFixed(1), 'cm · ölçek', olcek.toFixed(0), 'nokta/m · aks', VERI[tur].aks, 'R', VERI[tur].R, 'dilim', s.iz.map((i) => ks.zs[i].toFixed(1)).join(' '), 'açı', s.ia.map((k) => Math.round(ks.aci[k] * 57.3)).join(' '));
});
fs.writeFileSync(path.join(KOK, 'ornek', 'arac-kabuk-veri.js'), `// Bu dosyayı araclar/arac-kabuk-uret.mjs yazar; elle değiştirme. p: köşeler (mm; ${DILIM} dilim × ${ACI * 2 - 1} nokta), yuz: dörtgenin görünüşü
// (0 yan, 1 üst, 2 ön, 3 arka), hucre: görünüşün resimdeki yeri [u kökü, v kökü, u ölçeği, v ölçeği, sol, alt], aks: ön ve arka teker z.
export const DILIM = ${DILIM}, KESIT = ${ACI * 2 - 1};
export const KABUK = ${JSON.stringify(VERI).replace(/},"/g, '},\n"')};
`);
const gec = process.env.GECICI ?? path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(gec, { recursive: true });
const h1 = path.join(gec, 'kabuk1.raw'), h2 = path.join(gec, 'kabuk2.raw'); fs.writeFileSync(h1, A1); fs.writeFileSync(h2, A2);
const py = `import sys\nfrom PIL import Image\nd=sys.argv[3]\nfor h,ad,k in ((sys.argv[1],'arac_kabuk',dict(quality=90,method=6)),(sys.argv[2],'arac_kabuk_n',dict(lossless=True,quality=80,method=6))):\n i=Image.frombytes('RGB',(${EN},${BOY}),open(h,'rb').read())\n i.save(f'{d}/{ad}.webp',**k)\n i.resize((${EN / 2},${BOY / 2}),Image.BOX).save(f'{d}/512/{ad}.webp',**k)\n`;
const r = spawnSync('python', ['-c', py, h1, h2, path.join(KOK, 'ornek', 'varlik', 'doku')], { encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); }
fs.unlinkSync(h1); fs.unlinkSync(h2);
for (const a of ['arac_kabuk.webp', 'arac_kabuk_n.webp', '512/arac_kabuk.webp', '512/arac_kabuk_n.webp']) console.log(a, Math.round(fs.statSync(path.join(KOK, 'ornek', 'varlik', 'doku', a)).size / 1024), 'KB');
