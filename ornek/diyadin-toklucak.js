// Diyadin, Toklucak köyü: Kale Tepe'nin üstündeki kızıl kaya düzü ve kayaya oyulmuş basamaklı geçit. Kodla çizim (ortak kaya araçları ornek/diyadin-meya.js'te).
//   toklucakVeri(sehir): iş yok · toklucakBos(x, z): ot, kaya, ağaç konmaz · toklucakKur(zemin, { mobil, dizin }) → { grup, konum(px, pz), sayi }
//   Oyuna bağlarken: konum her karede oyuncunun yeriyle çağrılır (merdivenin üstü ile içi aynı x, z'de; uzakta gizleme ve geç kurulum da orada).
// Yer (kesin): N. Koçhan, C. Başaran, "Diyadin Çevresinin Arkeolojik Araştırması ve Toklucak Kaya Dehlizleri", 1986 (dergipark 3762617): köy tepenin batı eteğinde; tepede
//   ~120 × 20 m kayalık düz set, doğusu, batısı, kuzeyi yüksek, güneyi hafif eğimle sırta bağlı. Uyduda aynı set; tanıtım filmiyle (4. ve 239–264. sn) birebir.
//   Merdiven ağzı üstte, güneybatıya yakın; ilk kol 39 basamak, 13,5 m derine iner, basamak eni 1,65 m (aynı kaynak).
// Güçlü aday (kesin değil): ağzın yeri ≈ (-12017, 2662). Uyduda setin güneybatı yanında, blok gölgelerinden ayrı duran koyu leke; makalenin tarifine uyuyor, filmde üstten görünmüyor.
// Tahmin: setin yüksekliği (filmden 6–7 m), merdivenin yönü, küçük taşlar (iri kopuk blokların yeri uydudan). Geçidin ilk 16 basamağı yapıldı, gerisi karanlık ağızla biter;
//   basamak derinliği 26 yerine 31 cm (oyuncu daha dik yere çıkamıyor). Ana dehlizin 255 basamağı yapılmadı.
import * as THREE from './lib/three.module.js';
import { KayaAg, egriKur, duvarKur, yuruKur, kayaMalzeme, tasKoy, katiBagla, gur, rast, tablo, icinde, sik, yum, ara, R, kar2, carp } from './diyadin-meya.js';

export const TOKLUCAK_YER = { ad: 'Toklucak Kalesi', x: -12015, z: 2647, r: 130 };

// ================= yer =================
// setin dış çizgisi (uydudan): güneydoğu ucundan doğu kenarı boyunca kuzeye, batı kenarından güneye. Ön yüz dışarı bakar
const DIS = [[-11979.5, 2694], [-11982, 2687], [-11989, 2675.5], [-12003, 2653], [-12017, 2633], [-12036, 2610], [-12044, 2600.5], [-12049, 2599.5], [-12050.5, 2604], [-12046, 2613], [-12038, 2628], [-12031, 2642], [-12027, 2651], [-12022.5, 2661.5], [-12013.5, 2673], [-12003, 2688], [-11996.5, 2696]];
const E = egriKur(DIS, { yumusat: 2 });
const A0 = [-11987, 2695], A1 = [-12047.5, 2601], LB = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), dx = (A1[0] - A0[0]) / LB, dz = (A1[1] - A0[1]) / LB; // eksen: güneyden kuzeye; u: eksen boyunca, w: sağa (doğu) artı
const P = (u, w) => [A0[0] + dx * u - dz * w, A0[1] + dz * u + dx * w], UW = (x, z) => [(x - A0[0]) * dx + (z - A0[1]) * dz, -(x - A0[0]) * dz + (z - A0[1]) * dx];
const TEPE = [[-4, 2136], [3, 2136.7], [12, 2138.3], [24, 2140], [40, 2140.7], [66, 2140.8], [88, 2139.2], [104, 2136.9], [113, 2135.9]];
const tepeY = (u, w = 0) => tablo(TEPE, u) + (gur(u / 7 + 3, w / 6) - 0.5) * 0.5 * yum(2, 14, u);
// iki kenarın eksene uzaklığı
const yan = (u, y) => { let en = 0; for (const [x, z] of E.P) { const [a, b] = UW(x, z); if (Math.abs(a - u) < 0.9 && b * y > 0) en = Math.max(en, Math.abs(b)); } return en || 1; };
// basamaklı geçit: ağız U0'da, kuzeye doğru iner
const M_ = { u: 43.6, w: -7, en: 1.65, n: 16, r: 0.336, d: 0.31, acik: 2.3 }; M_.boy = M_.n * M_.d; M_.alt = tepeY(M_.u, M_.w) - M_.n * M_.r - 0.05; M_.son = M_.u + M_.boy + 1.1; const YE = M_.en / 2;

export const ARAZI = {
  kutular: [[-12080, 2570, -11950, 2730]],
  // yalnız setin altındaki düğümler: çizilen kayanın içinde kalsın, merdivene yer açılsın
  kot(x, z, ham) { const h = ham(x, z), [u, w] = UW(x, z); return u > 14 && u < 100 && Math.abs(w) < (w < 0 ? yan(u, -1) : yan(u, 1)) + 1.5 ? Math.min(h, 2134.3) : h; },
};
const DISB = [...DIS, DIS[0]];
export function toklucakBos(x, z) { if (x < -12066 || x > -11964 || z < 2584 || z > 2712) return false; if (icinde(x, z, DIS)) return true; const { s, d } = E.yakin(x, z); return Math.abs(d) < 5 && s > 0.01 && s < E.L - 0.01; }
export const toklucakVeri = () => 0; // köyün evleri köy verisinden gelir

// ================= görünüş =================
const C = { liken: R('#ad7850'), likenK: R('#946048'), gri: R('#8a8076'), koyu: R('#61574f'), ust: R('#8d877c'), likenU: R('#94683f'), ak: R('#c9c4b8'), ot: R('#a8955a'), toprak: R('#8c7a5e'), zemin: R('#94895f'), ic: R('#5b4a39'), kara: R('#100d0b') };
const blokRenk = (vy, g) => kar2(kar2(C.gri, C.koyu, yum(0.4, 1, 1 - g)), C.liken, yum(0.22, 0.74, g + (vy > 0 ? 0.06 : -0.08)) * 0.88);

export function toklucakKur(zemin, { mobil = false, dizin = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'diyadin_toklucak'; const sayi = { cizim: 0, ucgen: 0 }, hazirMi = () => typeof zemin.izgara !== 'function' || zemin.izgara(-12015, 2647).dx === 20; let D = null, coz; const hazir = new Promise((r) => { coz = r; });
  const kur = () => { D = insa(zemin, mobil, dizin, grup, sayi); coz(kayaMalzeme(mobil).userData.hazir); }; if (hazirMi()) kur();
  return { grup, sayi, hazir, geceAyarla() {}, konum(px, pz) { if (!D) { if (!hazirMi()) return; kur(); } D.konum(px, pz); }, get ic() { return D; } };
}

function insa(zemin, mobil, dizin, grup, sayi) {
  const T = (x, z) => zemin.y(x, z), A = new KayaAg(-12015, 2136, 2647), tas = [], n0 = (s) => UW(...E.at(s, 0));
  // ---- 1. setin yanları: 3–6 m'lik iri dikey bloklar, aralarında derin çatlak, turuncu liken ----
  const taban = (s) => Math.min(T(...E.at(s, 0.5)), T(...E.at(s, 2))) - 0.9, ust = (s) => { const [u, w] = n0(s); return tepeY(u, w); };
  const ayak = duvarKur(A, E, { s0: 0, s1: E.L, genis: mobil ? [3.8, 7] : [2.4, 6], ara: mobil ? 9 : 3, catlak: mobil ? 0 : 0.3, taban, boy: (s) => Math.max(0.6, ust(s) - taban(s)), satir: (H) => (mobil ? [-1, H * 0.45, H] : [-1, H * 0.2, H * 0.45, H * 0.74, H]), sirt: 0.6, tepeEn: 0.6, icYuk: 0, tohum: 19,
    ofs: (s, h, H, po, p) => (gur(s / 13, 4.4) - 0.5) * 1.6 + po[h < H * 0.4 ? 0 : 1] * 0.55 + (gur(s / 2.6, h / 2.2) - 0.5) * 0.5 + (p.no % 5 === 2 ? -0.7 : 0) - 0.07 * h - (h > H - 0.1 ? 0.3 : 0) + (h < H * 0.25 ? 0.2 : 0),
    renk: (s, h, H, po, k) => { const g = gur(s / 9 + 2, h / 5) * 0.6 + gur(s / 3.1 + 5, h / 2.4) * 0.32 + (po[2] * 0.5 + 0.5) * 0.08; let c = kar2(C.gri, C.koyu, yum(0.4, 0.95, gur(s / 4, h / 2.5 + 8)) * 0.85); c = kar2(c, kar2(C.liken, C.likenK, gur(s / 7, h / 3 + 4)), yum(0.28, 0.72, g) * 0.9); if (h < H * 0.22) c = kar2(c, C.toprak, 0.35); return [carp(c, (k ? 0.58 : 1) + po[1] * 0.05), 0.4]; },
    tepeRenk: (s) => kar2(kar2(C.ust, C.toprak, 0.35), C.likenU, yum(0.45, 0.8, gur(s / 3, 6)) * 0.75) }).ayak;
  // ---- 2. üstü: gri kaya, saman rengi ot, ak lekeler. Satırlar eksene dik; merdiven ağzı ızgaranın bir gözü ----
  { const U = mobil ? [-9, -3, 2] : [-9, -5.5, -2, 1.5], ek = [M_.u - 0.02, M_.u + M_.acik]; for (let u = mobil ? 7 : 4.7; u < LB - 1; u += mobil ? 7 : 3.2) if (u < ek[0] - 0.9 || u > ek[1] + 0.9) U.push(u); U.push(...ek, LB - 0.6); U.sort((a, b) => a - b); const wa = M_.w - YE, wb = M_.w + YE; let on = null;
    for (const u of U) { const ic = u < 6 ? 0 : 1.3, b = -Math.max(0.6, yan(Math.max(u, 5), -1) - ic), d = Math.max(0.6, yan(Math.max(u, 5), 1) - ic), dar = b > wa - 0.5, W = dar ? [b, b * 0.6, b * 0.3, 0, d * 0.4, d * 0.7, d] : [b, ara(b, wa, 0.55), wa, wb, ara(wb, d, 0.33), ara(wb, d, 0.68), d];
      const K = W.map((w0, j) => { const uc = yum(1.4, -9, u), w = w0 * (1 - 0.55 * uc), [x, z] = P(u + (gur(w / 2.3 + 4, u / 5) - 0.5) * 5 * yum(1.4, -2, u), w), t = T(x, z); let y = Math.max(t + 0.12, tepeY(u, w) - (j === 0 || j === 6 ? 0.2 : 0)); if (u < 1) y = t + ara(0.1, -0.4, uc) + (gur(x / 1.6, z / 1.6) - 0.5) * 0.22 * (1 - uc); const g = gur(x / 4, z / 4), g2 = gur(x / 1.4 + 9, z / 1.4); const c = kar2(kar2(kar2(C.ust, C.gri, g2 * 0.7), C.ot, yum(0.42, 0.68, g)), kar2(C.ak, C.liken, yum(0.4, 0.6, gur(x / 7, z / 7 + 4))), yum(0.68, 0.86, g2) * 0.8); return A.k(x, y, z, carp(kar2(c, C.zemin, yum(17, 0, u + (g - 0.5) * 6) * 0.92), 0.9 + 0.2 * g2), 0); });
      if (on) for (let j = 0; j < 6; j++) if (!(j === 2 && Math.abs(on.u - ek[0]) < 0.01)) A.dort(on.K[j], K[j], K[j + 1], on.K[j + 1], [0, 1, 0], 2); on = { K, u }; } }
  // ---- 3. basamaklı geçit ----
  const ty = tepeY(M_.u, M_.w), y0 = M_.alt + M_.n * M_.r + 0.05, ton = (u, y) => 0.12 + 0.88 * Math.exp(-Math.max(0, u - M_.u - 0.8) / 1.5), k = (u, w, y, r, t = ton(u, y)) => { const [x, z] = P(u, w); return A.k(x, y, z, carp(r, t), 0, u + w * 0.7, y); }, dik = (a, b, c, d, r, yon, yr = 0) => A.dort(k(...a, r), k(...b, r), k(...c, r), k(...d, r), yon, yr), geri = [-dx, 0, -dz], ileri = [dx, 0, dz], sag = [-dz, 0, dx], sol = [dz, 0, -dx];
  { const tavan = (u) => (u < M_.u + M_.acik ? null : Math.min(ty - 0.45, M_.alt + 2.15 + Math.max(0, M_.u + M_.boy - u) * (M_.r / M_.d) * 0.92));
    for (let i = 0; i < M_.n; i++) { const a = M_.u + i * M_.d, b = a + M_.d, y = y0 - (i + 1) * M_.r; dik([a, -YE + M_.w, y], [a, YE + M_.w, y], [a, YE + M_.w, y + M_.r], [a, -YE + M_.w, y + M_.r], carp(C.ic, 0.8), ileri); dik([a, -YE + M_.w, y], [a, YE + M_.w, y], [b, YE + M_.w, y], [b, -YE + M_.w, y], C.ic, [0, 1, 0]); }
    const ye = M_.alt + 0.05, ub = M_.u + M_.boy; dik([ub, -YE + M_.w, ye], [ub, YE + M_.w, ye], [M_.son + 1.6, YE + M_.w, ye - 0.3], [M_.son + 1.6, -YE + M_.w, ye - 0.3], C.ic, [0, 1, 0]);
    // yürünen yüz: basamakların üstünden geçen düz eğim (ayak titremesin)
    { const q = [[M_.u - 0.05, y0], [ub, ye], [M_.son + 0.6, ye - 0.05]]; for (let i = 0; i < 2; i++) { const n = A.n, K = [[q[i], -1], [q[i], 1], [q[i + 1], 1], [q[i + 1], -1]].map(([v, s]) => { const [x, z] = P(v[0], M_.w + s * YE); return A.k(x, v[1] - 3e-3, z, C.ic, 0); }); A.yuru.push([K[0], K[1], K[2], 3], [K[0], K[2], K[3], 3]); void n; } }
    // yan duvarlar ve tavan: 5 dilim
    const S = [M_.u, M_.u + 1.1, M_.u + M_.acik, M_.u + 3.6, ub, M_.son + 1.6], tab = (u) => (u > ub ? ye : y0 - (u - M_.u) * (M_.r / M_.d)) - 0.4, ustu = (u, w) => tavan(u) ?? tepeY(u, w); for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], ta = i >= 2 ? tavan(a) : tepeY(a, M_.w) + 0.02, tb = i >= 2 ? tavan(b) : tepeY(b, M_.w) + 0.02; void ustu;
      for (const [s, yon] of [[-1, sag], [1, sol]]) { const w = M_.w + s * YE, or = (q) => [q, w, ara(tab(q), q === a ? ta : tb, 0.62)]; dik([a, w, tab(a)], [b, w, tab(b)], or(b), or(a), C.ic, yon); dik(or(a), or(b), [b, M_.w + s * YE * (i >= 2 ? 0.72 : 1), tb], [a, M_.w + s * YE * (i >= 2 ? 0.72 : 1), ta], carp(C.ic, 0.92), yon); }
      if (i >= 2) dik([a, M_.w - YE * 0.72, ta], [a, M_.w + YE * 0.72, ta], [b, M_.w + YE * 0.72, tb], [b, M_.w - YE * 0.72, tb], carp(C.ic, 0.7), [0, -1, 0]); }
    // ağzın üst kenarı: tavan taşının alnı; geçidin karanlık sonu
    { const a = M_.u + M_.acik; dik([a, M_.w - YE, tavan(a)], [a, M_.w + YE, tavan(a)], [a, M_.w + YE, tepeY(a, M_.w) + 0.03], [a, M_.w - YE, tepeY(a, M_.w) + 0.03], C.gri, geri); const o62 = ara(tab(a), tavan(a), 0.62); for (const s of [-1, 1]) { const q = [[s * YE, o62], [s * YE, tavan(a)], [s * YE * 0.72, tavan(a)]].map(([w, y]) => k(a, M_.w + w, y, C.ic)); A.dort(q[0], q[1], q[2], q[2], geri); } const e = M_.son + 1.6; const q = [[-YE, ye - 0.6], [YE, ye - 0.6], [YE, ye + 2.3], [-YE, ye + 2.3]].map(([w, y]) => k(e, M_.w + w, y, C.kara, 1)); A.dort(...q, geri); } }
  // ağzın çevresindeki yatık kaya parçaları (filmde ağzın üstünü yarı örten iri taşlar)
  for (const [u, w, r, b] of [[M_.acik + 0.75, -0.75, 1.05, 0.5], [M_.acik + 0.7, 0.95, 1.2, 0.55], [1.2, -1.5, 0.75, 0.5], [0.3, 1.45, 0.62, 0.5], [1.7, 1.55, 0.7, 0.55], [-0.2, -1.5, 0.45, 0.6]]) { const [x, z] = P(M_.u + u, M_.w + w); tasKoy(A, x, tepeY(M_.u + u, M_.w + w) - 0.04, z, r, Math.round(u * 97 + w * 31) + 400, blokRenk, { ince: !mobil && r > 1, basik: b }); }
  // ---- 4. bloklar: iri olanlar uydudan tek tek, küçükler setin eteğine serpili ----
  { const q = rast(4242), yT = yuruKur([A]), koy = (x, z, r, i) => { const { s, d } = E.yakin(x, z); if (d < r * 0.5 && s > 1 && s < E.L - 1) return; const y = Math.min(T(x, z), T(x + r * 0.7, z), T(x - r * 0.7, z), T(x, z + r * 0.7), T(x, z - r * 0.7)); if (EV.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r)) return; tasKoy(A, x, y + r * 0.27, z, r, 600 + i * 7, blokRenk, { ince: !mobil && r > 1.35, basik: 0.9 }); if (r > 0.55) tas.push([x, z, r * (r > 0.9 ? 0.95 : 0.75)]); };
    BLOK.forEach(([x, z, r], i) => koy(x, z, r, 300 + i)); const n = mobil ? 22 : 95; for (let i = 0; i < n; i++) { const t = q(), kuzey = t < 0.42, s = kuzey ? ara(E.L * 0.36, E.L * 0.6, q()) : t < 0.6 ? ara(E.L * 0.86, E.L - 1, q()) : t < 0.78 ? ara(1, E.L * 0.15, q()) : q() * E.L, d = 1.6 + (kuzey ? 20 : 12) * q() ** 1.8, [x, z] = E.at(s, d); koy(x, z, (mobil ? 0.9 : 0.45) + 1.1 * q() ** 2, i); }
    // güney ucunda örtünün bittiği yere serpili taşlar
    for (let i = 0; i < (mobil ? 5 : 20); i++) { const [x, z] = P(-7 + 11 * q(), (q() - 0.5) * 17), r = 0.22 + 0.5 * q() ** 2; if (Math.abs(UW(x, z)[1]) > 1.5) tasKoy(A, x, Math.max(T(x, z), yT(x, z) ?? 0) + r * 0.15, z, r, 5000 + i * 11, blokRenk, { basik: 0.8 }); }
    // üst kenarda devrilmiş taşlar
    for (let i = 0; i < (mobil ? 8 : 30); i++) { const s = ara(10, E.L - 10, q()), r = 0.5 + 0.9 * q() ** 1.5, [x, z] = E.at(s, -2.7 - q() * 1.6), [u, w] = UW(x, z); if (Math.abs(u - M_.u - 1) < 4 && Math.abs(w - M_.w) < 3) continue; tasKoy(A, x, (yT(x, z) ?? tepeY(u, w)) + r * 0.18, z, r, 2000 + i * 3, blokRenk, { ince: !mobil && r > 1.1, basik: 0.8 }); if (r > 0.6) tas.push([x, z, r * (r > 0.9 ? 0.85 : 0.7), 1]); } }

  grup.add(A.ag(kayaMalzeme(mobil), 'toklucak_kaya', !mobil)); grup.updateMatrixWorld(true); grup.children[0].matrixAutoUpdate = false; sayi.cizim = 1; sayi.ucgen = Math.round(grup.children[0].geometry.index.count / 3);

  // ---- yürünen yüzey ve çarpışma ----
  const yuruY = yuruKur([A]); let ic = false, ox = 1e9, oz = 1e9;
  const gecitte = (u, w, p = 0) => u > M_.u - p && u < M_.son + p && Math.abs(w - M_.w) < YE + p, konum = (x, z) => { const u = Math.hypot(x + 12015, z - 2647); grup.visible = u < (mobil ? 1500 : 3000); if (u > 300) { ox = x; oz = z; return; } const [a, b] = UW(x, z), atla = Math.hypot(x - ox, z - oz) > 25; ox = x; oz = z; if (atla || !gecitte(a, b, 0.3)) ic = false; else if (gecitte(a, b) && a < M_.u + M_.acik) ic = true; if (zemin.yuzeyY !== sarY && zemin.yuzeyY) sar(); };
  const SINA = P(70, 0); let sarY = null; const y1 = (x, z) => { if (x < -12066 || x > -11964 || z < 2584 || z > 2712) return null; const [u, w] = UW(x, z); if (gecitte(u, w)) return yuruY(x, z, ic || u < M_.u + M_.acik ? (t) => t === 3 : (t) => t === 2); return yuruY(x, z, (t) => t === 2); };
  const sar = () => { if (sarY && Math.abs(zemin.yuzeyY(...SINA) - y1(...SINA)) < 0.5) return; for (const ad of ['yuzeyY', 'gorunurY']) { const eski = zemin[ad]; if (!eski) continue; const f = (x, z, ...e) => { const h = eski.call(zemin, x, z, ...e), y = y1(x, z); return y === null ? h : Math.max(h, y); }; zemin[ad] = f; if (ad === 'yuzeyY') sarY = f; } }; if (zemin.yuzeyY) sar();
  const ayakD = (s) => { let a = 0, b = ayak.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ayak[m][0] < s) a = m; else b = m; } return ara(ayak[a][1], ayak[b][1], sik((s - ayak[a][0]) / (ayak[b][0] - ayak[a][0] || 1))); }, YUK = Array.from({ length: Math.ceil(E.L) + 1 }, (_, s) => ust(s) - T(...E.at(s, 1.5)));
  const kati = (x, z) => { if (x < -12080 || x > -11950 || z < 2570 || z > 2726) return false; const [u, w] = UW(x, z);
    if (ic) return !(u > M_.u - 1.5 && u < M_.son - 0.3 && Math.abs(w - M_.w) < YE - 0.12); if (u > M_.u + 0.15 && u < M_.u + M_.acik + 0.25 && Math.abs(Math.abs(w - M_.w) - YE - 0.1) < 0.28) return true; if (Math.abs(u - M_.u - M_.acik - 0.45) < 0.5 && Math.abs(w - M_.w) < YE + 0.4) return true;
    const { s, d } = E.yakin(x, z); if (s > 0.01 && s < E.L - 0.01 && YUK[Math.round(s)] > 1.1) { const f = ayakD(s); if (d > f - 1.5 && d < f + 0.35) return true; } for (const t of tas) if (Math.hypot(t[0] - x, t[1] - z) < t[2]) return true; return false; };
  katiBagla(zemin, dizin, kati, () => ic);
  return { konum, yuruY, kati, tas, ayakD, yuzey: y1, icte: (v) => { if (v !== undefined) ic = v; return ic; } };
}
// kopmuş iri bloklar (uydudan): [x, z, yarıçap]
const BLOK = [[-12045, 2593.5, 2], [-12068, 2600, 2], [-12037, 2598, 1.8], [-12060, 2612.5, 2], [-12050.5, 2627.5, 2.2], [-12023, 2618, 1.9], [-12028, 2606.5, 1.7], [-12031, 2616, 1.5], [-12028, 2624, 1.2], [-12056, 2605.5, 1.4], [-12037, 2607, 1.6], [-12034, 2611, 1.3], [-12054, 2620.5, 1.2], [-12074, 2594, 1.8], [-11998, 2643, 1.2], [-12027, 2609, 1.2]];
// setin eteğindeki evler (köy verisinden, yalnız taş düşmesin diye): [x, z, yarıçap]
const EV = [[-12045, 2696, 9], [-12055, 2681, 9], [-12049, 2688, 7], [-12028, 2698, 7]];
export const TOKLUCAK_OLCU = { E, DIS, DISB, P, UW, M_, YE, tepeY, LB, EV, yan };
