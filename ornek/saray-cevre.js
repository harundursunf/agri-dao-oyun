// İshak Paşa Sarayı çevresi (2026-12-22, baştan; kullanıcının iki videosu ve uydu görüntüsüne göre). Sarayın kendisi saray.js,
// kale ve türbe saray-kale.js. Burada: parke döşeli kapı önü meydanı ve ortasındaki açık renk kaya adası, kuzeydeki yaya yolu
// (taş bank, beyaz taşlar), beyaz çakıl yollar ve teras, yamacı tutan taş duvarlar, kümbetli harabe, büfeler, fenerler;
// Seyir Teras Kafe ve Müze Cafe (saray-kafe.js). Yükseklikler ince araziden (saray-arazi.js) okunur.
// Yaya: duvar ve eşyalar sabit kutularla iter (arac-engel.js), kaya adasına çıkabilir; araç: zemin.engelMi durdurur.
import * as THREE from './lib/three.module.js';
import { sabitAracEkle } from './arac-engel.js';
import { AYAR } from './sahne.js';
import { duvar, silmeDuz, acikCizgi, oteleC, yanak, levha } from './saray-ag.js';
import { C, Yuz, R, Cer, esyaTakimi, doldur, agac, lamba, bank, kasa, donel, cubukD, levhaKoy, rastgele } from './saray-esya.js';
import { seyirKur, muzeKur } from './saray-kafe.js';
import { sarayKaleKur } from './saray-kale.js';
import { KOT, PAYE, MEYDAN, KAYA_ADA, KAYA_TEPE, BEYAZ_YOL, BEYAZ_GEN, TOPRAK_UC, BEYAZ_TERAS, icindePoli, cizgiYakin, ornekle, yumusat, yum, gur, fbm, sirtli, dunyaya, kafeDunya } from './saray-yer.js';
import { SARAY_CEVRE, KAFE_TERAS } from './saray-cevre-veri.js';
export { SARAY_CEVRE };

// ---- veri hazırlığı: apartman sanılan dolgu binalar silinir, kafe tabanları listeye "ozel" girer (çarpışma ve harita);
// OSM'nin kaba servis çizgileri uydudaki beyaz yolların ekseniyle değişir (saray-arazi-uret.mjs ile aynı seçim) ----
const SIL = new Set(['o1376092808', 'm120_146', 'm84_83', 'o1376092811', 'm35_124', 'm427_18', 'm471_-54', 'm529_-46', 'm554_-11', 'm166_167', 'm130_254', 'm126_265']);
const MUZE_TABAN = [[165.4, 86.9], [181.4, 89.8], [197.9, 89], [198.3, 95.8], [181.6, 97.4], [164.7, 94.3]], KAFE_YAPI = [[-0.4, -4.2], [15.2, -4.2], [15.2, 6.2], [-0.4, 6.2]].map(([u, v]) => kafeDunya(u, v));
const KUMBET = { x: 36, z: 122.5, yon: 0.62, en: 9.6 };
export function sarayCevreVeriHazirla(sehir, duzen = null) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === 'saray_cevre')) return [];
  const silinen = [], alanda = (p) => { let cx = 0, cz = 0; const n = p.length / 2; for (let i = 0; i < p.length; i += 2) { cx += p[i] / n; cz += p[i + 1] / n; } return icindePoli(cx, cz, KAFE_TERAS) || icindePoli(cx, cz, MEYDAN); };
  sehir.binalar = sehir.binalar.filter((b, i) => { const id = b.id ?? 'i' + i, s = SIL.has(id) || (b.p?.length >= 6 && !b.ozel && alanda(b.p)); if (s) silinen.push(id); return !s; });
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (SIL.has(id) || (b?.taban?.length >= 6 && alanda(b.taban))) { delete duzen.binalar[id]; silinen.push(id); }
  const duz = (p) => p.flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
  for (const [id, p] of [['saray_kafe', KAFE_YAPI], ['saray_muze_cafe', MUZE_TABAN]]) sehir.binalar.push({ id, p: duz(p), kat: 0, tarihi: 0, osm: 0, ozel: 'saray_cevre' });
  if (Array.isArray(sehir.yollar)) { const yeni = []; const bas = (y, x, z) => y.s === 'servis' && Math.hypot(y.p[0] - x, y.p[1] - z) < 4, beyaz = (y, p) => yeni.push({ ...y, g: BEYAZ_GEN, p: duz(yumusat(p, 1)), beyaz: 1 });
    for (const y of sehir.yollar) { if (bas(y, 134, 256)) { let i = 0; for (; i < y.p.length / 2 - 1; i++) if (Math.hypot(y.p[i * 2] - 155, y.p[i * 2 + 1] - 152) < 3) break; yeni.push({ ...y, s: 'toprak', p: [...y.p.slice(0, i * 2), ...TOPRAK_UC.flat(), ...BEYAZ_YOL.bati[0]] }); beyaz(y, BEYAZ_YOL.bati); } else if (bas(y, 66, 80)) beyaz(y, BEYAZ_YOL.dogu); else if (bas(y, 132, 87)) beyaz(y, BEYAZ_YOL.muze); else yeni.push(y); } sehir.yollar = yeni; }
  return silinen;
}

const kutuSinir = (p, pay = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a - pay, b - pay, c + pay, d + pay]; }, kutuda = (k, x, z) => x >= k[0] && x <= k[2] && z >= k[1] && z <= k[3];
// kaya adası yüksekliği (KOT'a göre): kenarda toprak etek, ortada kırık yüzlü kaya tepeleri
const adaK = kutuSinir(KAYA_ADA);
export function adaY(x, z) {
  const d = cizgiYakin(x, z, KAYA_ADA, true).d, k = yum(0, 5.5, d); let y = 0.12 + 1.15 * k + (fbm(x / 6, z / 6, 3) - 0.5) * 0.9 * k, kaya = 0;
  for (const [cx, cz, h, r] of KAYA_TEPE) { const u = Math.hypot(x - cx, z - cz) / (r * (0.78 + 0.5 * gur(x / 3.1, z / 3.1, 9))); if (u >= 1) continue; const s = 1 - u * u, t = h * Math.pow(s, 0.62) * (0.72 + 0.5 * sirtli(x / 3.6 + z / 9, z / 3.6, 5)); if (t > kaya) kaya = t; }
  if (kaya > 0) { const b = 0.55; const q = Math.floor(kaya / b + gur(x / 2.2, z / 2.2, 4) * 0.9) * b; y += (kaya * 0.45 + q * 0.55) * Math.min(1, k * 1.6); }
  return { y, kaya: Math.min(1, kaya / 1.1) * k };
}

export function sarayCevreKur(zemin, { maxAniso = 4, mobil = false, duvarVeri = null } = {}) {
  const malzeme = (t, o) => AYAR.malzeme?.(t, o, THREE) ?? new THREE.MeshLambertMaterial(o), T = esyaTakimi(malzeme, { mobil, maxAniso }), A = T.kume(), grup = new THREE.Group(); grup.name = 'saray_cevre';
  const zy = (x, z) => zemin.y(x, z), yolUst = (x, z) => zemin.yolYuzey?.y(x, z) ?? null, my = (x, z) => Math.max(zy(x, z) + PAYE, (yolUst(x, z) ?? -1e9) + 0.05), Rr = rastgele(1784);
  const kutu = (e, a, c, ha, hc, h = 1.1) => { const p = e.P(a, 0, c); sabitAracEkle(grup, { x: p[0], z: p[2], yon: e.yon, kutu: { cx: 0, cz: 0, hx: ha, hz: hc, ymin: e.y - 1.2, ymax: e.y + h } }); };
  const engel = [], ENG = 16, kova = new Map(), carpC = (ax, az, bx, bz, r) => { const s = [ax, az, bx, bz, r]; engel.push(s); for (let i = Math.floor((Math.min(ax, bx) - r) / ENG); i <= Math.floor((Math.max(ax, bx) + r) / ENG); i++) for (let j = Math.floor((Math.min(az, bz) - r) / ENG); j <= Math.floor((Math.max(az, bz) + r) / ENG); j++) { const k = i * 4096 + j; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(s); } }, dolu = [], carpP = (p) => dolu.push({ p, k: kutuSinir(p) });

  // ================= Meydan döşemesi =================
  // gri parke: birkaç adımda bir açık renk şerit (videoda taçkapıdan aşağı uzanan çizgiler)
  const parkeR = (x, z) => { const k = 0.8 + 0.42 * fbm(x / 7, z / 7, 21); return C(0.30 * k, 0.285 * k, 0.265 * k); };
  { const oy = (x, z) => Math.min(my(x, z), KOT + 0.05), sinirli = MEYDAN; doldur(A.parke, sinirli, mobil ? 3.2 : 2, oy, parkeR);
    const kapiOnu = [[-3, 61.9], [12.5, 61.6], [12.5, 65], [-3, 65]].map((q) => dunyaya(...q)); doldur(A.parke, kapiOnu, 2, (x, z) => Math.max(KOT, oy(x, z)) + 0.012, parkeR);
    for (let i = 0; i < MEYDAN.length; i++) { const p = MEYDAN[i], q = MEYDAN[(i + 1) % MEYDAN.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 2.4); for (let k = 0; k < n; k++) { const f = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = f(k / n), b = f((k + 1) / n), m = f((k + 0.5) / n); if (yolUst(...m) !== null && zemin.yolUstunde?.(...m)) continue; const e = new Cer(m[0], oy(...m), m[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); const w = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; e.kutu(A.tas, -w, -0.9, -0.09, w, 0.05, 0.09, R.bordur); } } }
  // ================= Kaya adası =================
  { const adim = mobil ? 1.5 : 0.75, kr = (x, z) => { const q = adaY(x, z), n = fbm(x / 2.6, z / 2.6, 8), acik = C(0.30 + 0.13 * n, 0.25 + 0.11 * n, 0.187 + 0.088 * n), ot = C(0.20 + 0.12 * n, 0.146 + 0.1 * n, 0.073 + 0.054 * n), t = yum(0.18, 0.6, q.kaya + (n - 0.5) * 0.5); return C(ot.r + (acik.r - ot.r) * t, ot.g + (acik.g - ot.g) * t, ot.b + (acik.b - ot.b) * t); };
    doldur(A.kaya, KAYA_ADA, adim, (x, z) => KOT - 0.02 + adaY(x, z).y, kr);
    const c = yumusat([...KAYA_ADA, KAYA_ADA[0]], 1), o = ornekle(c, 1.05); for (let i = 1; i < o.length; i++) { const a = o[i - 1], b = o[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 - 0.015; if (w > 0.1) new Cer(m[0], my(...m), m[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])).kutu(A.tas, -w, -0.4, -0.13, w, 0.2, 0.13, C(0.34 + 0.05 * Rr(), 0.32, 0.30)); }
    // beyaz taşlar: adanın meydana bakan kenarında ve kuzey yolunun dış kenarında
    const beyaz = (x, z, y0, yon) => { const e = new Cer(x, y0, z, yon + (Rr() - 0.5) * 0.3); e.kutu(A.tas, -0.26, 0, -0.2, 0.26, 0.36, 0.2, C(0.68, 0.66, 0.62)); kutu(e, 0, 0, 0.26, 0.2, 0.36); carpC(x, z, x, z, 0.3); };
    const g = ornekle([[66, 61.6], [60.4, 56.4], [55.6, 50.4], [54.4, 43.4], [56.6, 35], [60.4, 26.6]], 2.1); for (let i = 1; i < g.length - 1; i += 1) if (i % 9 < 7) beyaz(g[i][0], g[i][1], my(...g[i]), 0.5);
    const kz = ornekle([[70.5, 12.4], [79, 16.4], [94.4, 24.8], [106.8, 33.4], [116.6, 43]], 2.3); kz.forEach((q, i) => { if (i % 5 === 2) { const a = kz[i - 1], b = kz[i + 1] ?? q, y = Math.atan2(b[1] - a[1], b[0] - a[0]); const e = new Cer(q[0] - 0.4, my(...q), q[1] + 0.5, -y); e.kutu(A.tas, -0.95, 0.36, -0.24, 0.95, 0.46, 0.24, C(0.52, 0.5, 0.46), { alt: true }); for (const s of [-1, 1]) e.kutu(A.tas, s * 0.65 - 0.12, 0, -0.18, s * 0.65 + 0.12, 0.36, 0.18, C(0.42, 0.4, 0.37)); kutu(e, 0, 0, 0.95, 0.24, 0.46); } else beyaz(q[0], q[1], my(...q), 0.5); }); }
  // kare ahşap oturma kasaları (güneybatı kenar), banklar, çöp kutuları
  [[30.4, 98.4], [36.2, 94.8], [42, 91.2], [47.8, 87.6]].forEach(([x, z], i) => { const e = new Cer(x, my(x, z), z, 0.55); kasa(A, e, 2.3, 0.48, 31 + i, mobil); kutu(e, 0, 0, 1.15, 1.15, 0.5); carpC(x, z, x, z, 1.4); });
  for (const [x, z, y] of [[53.6, 85, 2.7], [59, 83, 2.7], [107, 66.4, 2.75], [99, 69.8, 2.75], [90.6, 73, 2.75]]) { const e = new Cer(x, my(x, z), z, y); bank(A, e, 1.8); kutu(e, 0, 0, 0.9, 0.25, 0.5); }
  // büfeler: beyaz bilet kulübesi (kapının kuzeyi), turkuaz bantlı gişe (güney duvarı dibi), kırmızı çatılı kulübe (adanın doğusu)
  const kulube = (x, z, yon, w, d, h, duv, ser, cati, tab) => { const y = my(x, z), e = new Cer(x, y, z, yon), a = w / 2, c = d / 2; e.kutu(A.tas, -a - 0.15, -0.5, -c - 0.15, a + 0.15, 0.08, c + 0.15, C(0.3, 0.29, 0.28)); e.kutu(A.metal, -a, 0.08, -c, a, h, c, duv); e.kutu(A.metal, -a - 0.02, 0.08, -c - 0.02, a + 0.02, 0.42, c + 0.02, ser); e.kutu(A.metal, -a - 0.02, h - 0.38, -c - 0.02, a + 0.02, h, c + 0.02, ser);
    const F = e.yuz(-a, c + 0.02, a, c + 0.02); A.metal.dortgen(F.P(0.25, 1.05, 0.005), F.P(w - 0.25, 1.05, 0.005), F.P(w - 0.25, h - 0.6, 0.005), F.P(0.25, h - 0.6, 0.005), C(0.03, 0.045, 0.055)); A.cam.dortgen(F.P(0.25, 1.05, 0.02), F.P(w - 0.25, 1.05, 0.02), F.P(w - 0.25, h - 0.6, 0.02), F.P(0.25, h - 0.6, 0.02), C(0.7, 0.8, 0.85)); e.kutu(A.metal, -a + 0.2, 0.98, c, a - 0.2, 1.04, c + 0.35, R.celik); if (tab) levhaKoy(A, F, 0.15, w - 0.15, h - 0.35, h - 0.03, 0.02, tab);
    if (cati) { for (const s of [-1, 1]) { A.metal.dortgenYon(e.P(s * (a + 0.35), h - 0.05, -c - 0.35), e.P(s * (a + 0.35), h - 0.05, c + 0.35), e.P(0, h + 0.85, c + 0.35), e.P(0, h + 0.85, -c - 0.35), cati, [0, 1, 0]); for (const q of [-1, 1]) A.metal.ucgen(...((k) => (q > 0 ? k : [k[1], k[0], k[2]]))([e.P(-a, h, q * c), e.P(a, h, q * c), e.P(0, h + 0.8, q * c)]), duv); } } else e.kutu(A.metal, -a - 0.3, h, -c - 0.3, a + 0.3, h + 0.13, c + 0.5, R.celik, { alt: true }); kutu(e, 0, 0, a + 0.1, c + 0.1, h); carpP([[-a, -c], [a, -c], [a, c], [-a, c]].map((q) => { const p = e.P(q[0], 0, q[1]); return [p[0], p[2]]; })); };
  kulube(62.4, 15.6, -0.7, 2.6, 2.2, 2.5, R.beyaz, C(0.5, 0.51, 0.52), null, null); kulube(87.6, 76.4, Math.PI - 0.42, 4.6, 2.3, 2.6, R.beyaz, C(0.04, 0.30, 0.29), null, 'gise'); kulube(98.4, 57, 2.3, 3.4, 2.8, 2.5, C(0.56, 0.47, 0.35), C(0.3, 0.2, 0.13), R.kiremit, null);

  // ================= Beyaz çakıl yollar ve teras =================
  const cakilR = (x, z) => { const k = 0.86 + 0.26 * fbm(x / 8, z / 8, 41); return C(1.0 * k, 0.985 * k, 0.96 * k); };
  { const serit = (p, w) => { const o = ornekle(yumusat(p, 2), 1.7), S = A.cakil.S, kes = [-1, -0.62, -0.2, 0.2, 0.62, 1]; let on = null, uz = 0; o.forEach((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; uz += i ? Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) : 0;
      const id = kes.map((k) => { const x = q[0] + nx * k * w / 2, z = q[1] + nz * k * w / 2, y = Math.max(zy(x, z) + 0.41, (yolUst(x, z) ?? -1e9)) + 0.045 + 0.03 * (1 - k * k), iz = Math.abs(Math.abs(k) - 0.62) < 0.05 ? 0.9 : 1, c = cakilR(x, z); return A.cakil._ekle([x, icindePoli(x, z, MEYDAN) ? Math.max(KOT - 0.06, z > 79 ? (yolUst(x, z) ?? -1e9) + 0.06 : -1e9) : y, z], [0, 1, 0], C(c.r * iz, c.g * iz, c.b * iz), [x / S, z / S]); }); if (on) for (let k = 0; k < kes.length - 1; k++) A.cakil.i.push(on[k], id[k], id[k + 1], on[k], id[k + 1], on[k + 1]); on = id; }); return o; };
    const s0 = A.cakil.i.length; for (const k of ['bati', 'dogu', 'muze']) serit(BEYAZ_YOL[k], BEYAZ_GEN + 0.5); // yönü yukarı bakmayan üçgenleri çevir
    const I = A.cakil.i, P = A.cakil.p; for (let i = s0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((k) => k * 3), n = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]); if (n < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    doldur(A.cakil, BEYAZ_TERAS, 5, (x, z) => zy(x, z) + 0.5, cakilR);
    const kn = ornekle([[136, 79.6], [142, 77.4], [155, 74.2], [168, 69.2], [180, 66.4], [195, 65.4], [210, 67.8], [222, 71.8], [235, 76.8], [245.4, 82.6]], 4.6); // terasın saraya bakan kenarı: genç ağaçlar ve ahşap kazıklar, halat
    kn.forEach(([x, z], i) => { const y = zy(x, z) + 0.48; if (i % 2) { agac(A, x, y, z, 3.0, 60 + i, 'genc', null, mobil); } else donel(A.ahsap, x, z, [[0.07, y - 0.2], [0.065, y + 1.0], [0, y + 1.04]], 6, R.ahsap); carpC(x, z, x, z, 0.35); if (i) { const [a, b] = kn[i - 1], ya = zy(a, b) + 1.3, e = new Cer(0, 0, 0, 0), n = 4; for (let k = 0; k < n; k++) { const f = (t) => [a + (x - a) * t, ya + (y + 0.82 - ya) * t - 0.9 * t * (1 - t), b + (z - b) * t]; e.cubuk(A.metal, f(k / n), f((k + 1) / n), 0.014, C(0.36, 0.28, 0.17)); } } }); }

  // ================= Kümbetli harabe ve duvarlı bahçeler =================
  { const { x, z, yon, en } = KUMBET, y = Math.min(zy(x - 5, z - 5), zy(x + 5, z + 5), zy(x + 5, z - 5), zy(x - 5, z + 5)), e = new Cer(x, y, z, yon), h = 5.2, a = en / 2; A.tas.pat = -1.1; for (const [p, q, r, s, kapi] of [[-a, a, a, a, 1], [a, a, a, -a], [a, -a, -a, -a], [-a, -a, -a, a]]) { const F = e.yuz(p, q, r, s), dl = []; const k = oteleC(kapi ? acikCizgi(1.6, 1.9, 'sivri') : acikCizgi(0.8, 1.1, 'yuvarlak'), en / 2, kapi ? 0.5 : 2.2); dl.push(k); yanak(A.tas, F, k, 0, -0.5, C(0.8)); A.tas.pat = -6; levha(A.tas, F, k, -0.5, C(0.03, 0.026, 0.024)); A.tas.pat = -1.1; duvar(A.tas, F, 0, en, -1.5, h, dl, C(1)); silmeDuz(A.tas, F, -0.12, en + 0.12, h - 0.1, [[0, 0], [0.08, 0.16], [0.26, 0.2], [0.3, -0.5]], C(1.05)); }
    A.tas.pat = -6; const p = e.P(0, 0, 0); A.tas.dortgen(e.P(-a, h + 0.18, a), e.P(a, h + 0.18, a), e.P(a, h + 0.18, -a), e.P(-a, h + 0.18, -a), C(0.42, 0.34, 0.26)); donel(A.tas, p[0], p[2], [[4.1, y + h + 0.1], [4.1, y + h + 1.0], [4.2, y + h + 1.1]], 12, C(0.5, 0.4, 0.3), { kose: true }); donel(A.tas, p[0], p[2], [[4.0, y + h + 1.1], [3.7, y + h + 2.1], [2.9, y + h + 3.1], [1.6, y + h + 3.8], [0, y + h + 4.05]], mobil ? 14 : 24, C(0.46, 0.38, 0.29)); kutu(e, 0, 0, a, a, 9); carpP([[-a, -a], [a, -a], [a, a], [-a, a]].map((q) => { const w = e.P(q[0], 0, q[1]); return [w[0], w[2]]; }));
    const bahce = (P) => { const o = ornekle(P, 3.2); for (let i = 1; i < o.length; i++) { const p = o[i - 1], q = o[i], ya = zy(...p), yb = zy(...q), F = new Yuz(p[0], p[1], q[0], q[1]), G = F.ters().kay(0.5), hh = 1.35 + 0.2 * Math.sin(i * 1.7), al = Math.min(ya, yb) - 0.8, u = [[0, ya + hh], [F.L, yb + hh]]; duvar(A.moloz, F, 0, F.L, al, u, [], C(0.40, 0.33, 0.25)); duvar(A.moloz, G, 0, F.L, al, [[0, yb + hh], [F.L, ya + hh]], [], C(0.40, 0.33, 0.25)); A.tas.dortgen(F.P(0, ya + hh, 0.05), F.P(F.L, yb + hh, 0.05), F.P(F.L, yb + hh, -0.55), F.P(0, ya + hh, -0.55), C(0.56, 0.48, 0.38)); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; kutu(new Cer(m[0], (ya + yb) / 2, m[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), 0, 0, F.L / 2, 0.35, 1.4); carpC(p[0], p[1], q[0], q[1], 0.5); } };
    bahce([[44, 116.8], [54.4, 107.6], [60.4, 111.2], [54, 124], [46.4, 138.6], [34.4, 135.6]]); bahce([[46.4, 138.6], [43, 153], [39.6, 166.6], [23, 160.4]]); }

  // ================= Kafeler =================
  const seyir = seyirKur(A, zemin, { mobil, kutu, carpP }); muzeKur(A, zemin, { mobil, kutu }); carpP(MUZE_TABAN);
  // ================= Fenerler =================
  const fener = (x, z, yon, h = 7.5) => { lamba(A, x, my(x, z) - 0.05, z, yon, h, my(x, z), 7.5); carpC(x, z, x, z, 0.3); kutu(new Cer(x, my(x, z), z, 0), 0, 0, 0.14, 0.14, 3); };
  for (const [x, z, y] of [[64.6, 22.6, -2.2], [92.5, 23.6, 0.6], [116, 39.4, 0.7], [104.4, 71.2, Math.PI - 0.4], [82, 80.2, Math.PI - 0.4], [31.4, 79.5, 1.6], [24.8, 101.4, 1.4], [47.6, 48.2, 0.7]]) fener(x, z, y);
  { const o = ornekle(yumusat(BEYAZ_YOL.dogu, 1), 1), yan = (i, s) => { const a = o[i - 1], b = o[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [o[i][0] + (-(b[1] - a[1]) / L) * s, o[i][1] + ((b[0] - a[0]) / L) * s, Math.atan2(((b[1] - a[1]) / L) * s, (-(b[0] - a[0]) / L) * s)]; }; for (let i = 34; i < o.length - 24; i += mobil ? 44 : 30) { const [x, z, y] = yan(i, i < 150 ? -4.9 : -4.9); fener(x, z, y, 6.2); } }

  // ================= Kafenin üstündeki tepede verici (videoda sırtın üstündeki direk): kafes direk, ince direk, iki beton kulübe =================
  { const kx = 135, kz = 252, y0 = zy(kx, kz) - 0.4, H = 33, n = mobil ? 7 : 12, kr = (i) => (i % 2 ? C(0.42, 0.05, 0.035) : C(0.62, 0.62, 0.6)), r = (t) => 1.25 - 0.95 * t, p = (i, k) => { const t = i / n, a = (k / 3) * 6.28318 + 0.4; return [kx + Math.cos(a) * r(t), y0 + H * t, kz + Math.sin(a) * r(t)]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { cubukD(A.metal, p(i, k), p(i + 1, k), 0.055, kr(i)); cubukD(A.metal, p(i, k), p(i + 1, k + 1), 0.028, kr(i)); cubukD(A.metal, p(i + 1, k), p(i + 1, k + 1), 0.028, kr(i)); }
    for (const [h, a] of [[29, 0.6], [30.5, 2.8], [26, 4.6]]) { const e = new Cer(kx, y0 + h, kz, a); e.kutu(A.metal, -0.16, 0, 0.5, 0.16, 1.9, 0.66, R.beyaz, { alt: true }); } carpC(kx, kz, kx, kz, 1.6);
    const y1 = zy(127, 257); donel(A.metal, 127, 257, [[0.12, y1 - 0.3], [0.06, y1 + 15]], 6, R.celik); for (const [x, z, yon] of [[130.6, 254.6, 0.35], [125, 264, 0.3]]) { const y = Math.min(zy(x - 2, z), zy(x + 2, z), zy(x, z + 2)), e = new Cer(x, y, z, yon), d = C(0.55, 0.52, 0.46); e.kutu(A.tas, -2.3, -0.6, -1.9, 2.3, 2.9, 1.9, d); e.kutu(A.tas, -2.55, 2.9, -2.15, 2.55, 3.08, 2.15, C(0.4, 0.39, 0.37), { alt: true }); e.kutu(A.metal, -0.5, 0.05, 1.9, 0.5, 2.1, 1.94, C(0.2, 0.24, 0.26)); kutu(e, 0, 0, 2.3, 1.9, 3); carpP([[-2.3, -1.9], [2.3, -1.9], [2.3, 1.9], [-2.3, 1.9]].map(([a, c]) => { const q = e.P(a, 0, c); return [q[0], q[2]]; })); } }

  T.ekle(grup, A, 'saray_cevre_'); grup.updateMatrixWorld(true);

  // ================= İstinat duvarları (veri: saray-bolge.json; sonradan gelir) =================
  const duvarKur = (veri) => { if (!veri?.duvarlar) return; const B = T.kume(), ot = { p: [], n: [], c: [], y: [], i: [] }; const kap = C(0.47, 0.42, 0.35), ara = zemin.sarayArazi;
    for (const d of veri.duvarlar) { const s = d.s; if (s.length < 2) continue; let on = null; for (let i = 0; i < s.length; i++) { const [x, z, nx, nz, alt, ust, dis] = s[i], q = { x, z, nx, nz, alt: KOT + alt - 1.1, ust: KOT + ust, dis: KOT + dis };
        if (on) { let p0 = on, p1 = q; const F0 = new Yuz(p0.x, p0.z, p1.x, p1.z); if (F0.nx * nx + F0.nz * nz > 0) [p0, p1] = [p1, p0]; const t = 0.6, cp = 0.16, k = C(0.47, 0.405, 0.325); // yüz yola bakar (−n)
          B.sur.dortgen([p0.x, p0.alt, p0.z], [p1.x, p1.alt, p1.z], [p1.x, p1.ust - cp, p1.z], [p0.x, p0.ust - cp, p0.z], k); const g = (p, d2, y) => [p.x + p.nx * d2, y, p.z + p.nz * d2];
          B.tas.dortgen(g(p0, -0.07, p0.ust - cp), g(p1, -0.07, p1.ust - cp), g(p1, -0.07, p1.ust), g(p0, -0.07, p0.ust), kap); B.tas.dortgen(g(p0, -0.07, p0.ust), g(p1, -0.07, p1.ust), g(p1, t, p1.ust), g(p0, t, p0.ust), kap); B.tas.dortgen(g(p1, t, p1.ust - 0.3), g(p0, t, p0.ust - 0.3), g(p0, t, p0.ust), g(p1, t, p1.ust), kap);
          if (i % 2 === 0) { const e = new Cer(on.x, Math.max(on.alt, on.ust - 3) + 1.2, on.z, Math.atan2(nx, nz)); kutu(e, 0, 0.3, 1.3, 0.35, on.ust - e.y + 0.1); } carpC(p0.x + nx * 0.3, p0.z + nz * 0.3, p1.x + nx * 0.3, p1.z + nz * 0.3, 0.45); }
        on = q; }
      // duvarın iki ucu
      for (const q of [s[0], s[s.length - 1]]) { const a = [q[0], q[1]], b = [q[0] + q[2] * 0.6, q[1] + q[3] * 0.6], y0 = KOT + q[4] - 1.1, y1 = KOT + q[5]; const V = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]; B.sur.dortgen(...V, C(0.47, 0.405, 0.325)); B.sur.dortgen(...V.slice().reverse(), C(0.47, 0.405, 0.325)); }
      // arkadaki dolgu şeridi: arazi malzemesiyle, dış kenarı araziye oturur
      const kes = [0.55, 1.6, 3.1, 4.6, 6.4]; let o0 = null; for (const [x, z, nx, nz, , ust, dis] of s) { const id = kes.map((k, j) => { const t = yum(0.55, 6.2, k), px = x + nx * k, pz = z + nz * k, y = j === kes.length - 1 ? zy(px, pz) - 0.04 : KOT + (ust - 0.13) * (1 - t) + dis * t + (gur(px / 1.7, pz / 1.7, 6) - 0.5) * 0.16 * (j ? 1 : 0), g = fbm(px / 6, pz / 6, 12); ot.p.push(px, y, pz); const c = new THREE.Color().setRGB(0.56 + 0.1 * g, 0.49 + 0.09 * g, 0.34 + 0.06 * g, THREE.SRGBColorSpace); ot.c.push(c.r, c.g, c.b); ot.y.push(0, 0, 0.45 + 0.3 * g); return ot.p.length / 3 - 1; }); if (o0) for (let j = 0; j < kes.length - 1; j++) ot.i.push(o0[j], o0[j + 1], id[j + 1], o0[j], id[j + 1], id[j]); o0 = id; } }
    for (let i = 0; i < ot.i.length; i += 3) { const [a, b, c] = [ot.i[i], ot.i[i + 1], ot.i[i + 2]].map((k) => k * 3), n = (ot.p[b + 2] - ot.p[a + 2]) * (ot.p[c] - ot.p[a]) - (ot.p[b] - ot.p[a]) * (ot.p[c + 2] - ot.p[a + 2]); if (n < 0) [ot.i[i + 1], ot.i[i + 2]] = [ot.i[i + 2], ot.i[i + 1]]; }
    T.ekle(grup, B, 'saray_duvar_'); if (ara?.malz && ot.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ot.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ot.c, 3)); g.setAttribute('aYuzey', new THREE.Float32BufferAttribute(ot.y, 3)); g.setIndex(ot.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, ara.malz); m.name = 'saray_duvar_dolgu'; m.receiveShadow = true; grup.add(m); }
    grup.updateMatrixWorld(true); };
  const duvarlar = duvarVeri ? Promise.resolve(duvarKur(duvarVeri)) : typeof fetch === 'function' && typeof document !== 'undefined' ? fetch(new URL('./veri/saray-bolge.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then(duvarKur).catch((h) => console.warn('saray duvarları: ' + h.message)) : Promise.resolve();
  // kale, Eski Bayezıd Camii ve türbe bir sonraki karelerde kurulur (tek karede uzun takılma olmasın)
  let kale = null; const hazir = duvarlar.then(() => new Promise((c) => setTimeout(c, 60))).then(() => { kale = sarayKaleKur(zemin, { mobil, malzeme }); grup.add(kale.grup); kale.grup.updateMatrixWorld(true); });

  // ================= Yürüme yüzeyi ve araç engeli =================
  const mK = kutuSinir(MEYDAN, 0.5), aK = adaK, sK = kutuSinir(seyir.pad), bK = kutuSinir(BEYAZ_TERAS), eskiY = zemin.yuzeyY, eskiE = zemin.engelMi, cevK = [20, -10, 260, 280];
  zemin.yuzeyY = (x, z) => { const e = eskiY(x, z); if (!kutuda(cevK, x, z)) return e; if (kutuda(sK, x, z) && icindePoli(x, z, seyir.pad)) return seyir.Y; if (kutuda(aK, x, z) && icindePoli(x, z, KAYA_ADA)) return Math.max(e, KOT + adaY(x, z).y); if (kutuda(mK, x, z) && icindePoli(x, z, MEYDAN)) return Math.max(e, zy(x, z) + PAYE); if (kutuda(bK, x, z) && icindePoli(x, z, BEYAZ_TERAS)) return Math.max(e, zy(x, z) + 0.5); return e; };
  zemin.engelMi = (x, z) => { if (kutuda(cevK, x, z)) { if (kutuda(aK, x, z) && icindePoli(x, z, KAYA_ADA)) return true; for (const d of dolu) if (kutuda(d.k, x, z) && icindePoli(x, z, d.p)) return true; const l = kova.get(Math.floor(x / ENG) * 4096 + Math.floor(z / ENG)); if (l) for (const [ax, az, bx, bz, r] of l) { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < r) return true; } } return eskiE ? eskiE(x, z) : false; };
  let son = -1;
  return { grup, hazir, kafe: { YT: seyir.Y, ...SARAY_CEVRE.kafe }, guncelle(gece = 0) { const g = Math.round(gece * 20) / 20; if (g === son) return; son = g; T.gece(g); } };
}
