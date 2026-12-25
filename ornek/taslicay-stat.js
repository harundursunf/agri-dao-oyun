// Taşlıçay ilçe stadı (kodla çizim): suni çim saha, beş kulvarlı tartan, çatılı küçük tribün, soyunma binası, dört ışık direği, çevre duvarı ve kapı.
// Yer ve ölçüler uydudan (10 piksel/m; dam kayması düşülmüş), yükseklikler ilçenin hava videosundan (kareye kamera oturtuldu; yalnız bakıldı):
// saha 90 × 60 m, direk 17,3 m, tribün çatısı 5,6–6,6 m, soyunma 4 m, kuzeybatı duvarı 2,2 m, cadde duvarı 1,3 m, kapı 2,5 m.
// Tahmin: tribünün sıra sayısı (6), arka ve yan yüzü, çatı taşıyıcısı; soyunmanın kapı yerleri; iki yedek kulübesinin biçimi; pist kenarındaki
// beyaz tablalar (uyduda beyaz şerit); kapı kanatlarının açık durması; doğu avlusundaki koyu ızgara (ne olduğu belirsiz, yere yatık çizildi).
// Kaynaklarda ad ya da yazı görünmüyor: hiçbir yazı yok.
// Yerel çerçeve: a sahanın uzun ekseni (güneydoğuya), b kuzeydoğuya (caddeden uzağa). Dört çizim: zemin, yapı, atlas (koltuk, lamba), tel.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Ag, tuval, dokuYap, puruzDoku } from './stadyum.js';
import { cizilendeYuru } from './taslicay-yuru.js';

const AD = 'taslicay_stat', M = [-304.6, -539.7], U = [0.6635, 0.7482], N = [0.7482, -0.6635];
const dunya = (a, b) => [M[0] + U[0] * a + N[0] * b, M[1] + U[1] * a + N[1] * b], yerel = (x, z) => [(x - M[0]) * U[0] + (z - M[1]) * U[1], (x - M[0]) * N[0] + (z - M[1]) * N[1]];
const SAHA = [45, 30]; // yarı boy, yarı en
// pistin dış ve iç kenarı: düz kenar köşede biter, uçta basık yay (kc, kb köşe; uc yayın tepesi)
const DISK = { kc: 50.2, kb: 37.3, uc: 61.9 }, ICK = { kc: 46.6, kb: 31.9, uc: 56.8 }, KULVAR = 5;
const yayR = ({ kc, kb, uc }) => (kb * kb + (uc - kc) ** 2) / (2 * (uc - kc));
const yaricap = [yayR(ICK), yayR(DISK)];
// yarı en (b) a'ya göre; uçta yay
const yari = (K, R, a) => { const q = Math.abs(a); if (q <= K.kc) return K.kb; const d = q - (K.uc - R); return d >= R ? 0 : Math.sqrt(R * R - d * d); };
// pistin dış kenarına uzaklık (dışarıda artı)
const pistten = (a, b) => (Math.abs(a) <= DISK.kc ? Math.abs(b) - DISK.kb : Math.hypot(Math.abs(a) - DISK.uc + yaricap[1], b) - yaricap[1]);
const arenada = (a, b) => Math.abs(a) < DISK.uc && Math.abs(b) <= yari(DISK, yaricap[1], a);
// çevre duvarları (yerel); cadde duvarında kapı açıklığı
const B_CADDE = -39.8, KAPI = [59.6, 66.5];
const KB_DUVAR = [[-64.6, B_CADDE], [-64.6, 48.2]], KD_DUVAR = [[-64.6, 48.2], [-53.6, 51.7], [-33.8, 56], [-20.9, 59.5], [-8.7, 62], [1.4, 64.1], [14.2, 66.2], [25.6, 68.8], [33.9, 69.6], [46.6, 71.7], [54.3, 73.3], [66.6, 75.3]];
const GD_DUVAR = [[66.6, 75.3], [68.9, 58], [67.9, 36.8], [68.4, 24.1], [68.2, 12.9], [68.5, -2.5], [69.5, -15.1], [70.8, -31], [70.9, B_CADDE]];
const SINIR = [...KB_DUVAR, ...KD_DUVAR.slice(1), ...GD_DUVAR.slice(1)];
const TRIBUN = { a0: -15.6, a1: 15.2, b0: 43.9, b1: 50.8 }, SOYUNMA = [[-51.8, 41], [-22.3, 45.4], [-22.8, 57], [-53.2, 50.9]], DIREK = [[-54, -36.6], [53, -36], [49.8, 41.8], [-53.6, 39.6]];
const KULUBE = [{ a0: 20.2, a1: 26.8, b0: 40, b1: 41.3, h: 2.1, renk: '#dfe2de' }, { a0: -20.9, a1: -17.2, b0: 39.4, b1: 41.9, h: 2.3, renk: '#a9c4b6' }];
const DOSEME = [22, 31.8, 56.3, 64.8], TABLA = [[-20, -12.5], [0.3, 4.8], [6.6, 14.6]];

export const TASLICAY_STAT = { x: M[0], z: M[1], r: 100 };
const icinde = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };
const halka = (P) => P.flatMap(([a, b]) => dunya(a, b).map((v) => Math.round(v * 10) / 10)), dort4 = (a0, a1, b0, b1) => halka([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);
const YERLESKE = halka(SINIR), yakin = (x, z) => Math.hypot(x - M[0], z - M[1]) < 104;
// yabani ot, kaya ve kendiliğinden ağaç konmayacak yer: duvarların içi
export const statBos = (x, z) => yakin(x, z) && icinde(x, z, YERLESKE);
// kendi tabanı olan parçalar (yalnız çarpışma; çizimi aşağıda)
const TABAN = [['tribun', dort4(TRIBUN.a0, TRIBUN.a1, TRIBUN.b0, TRIBUN.b1)], ['soyunma', halka(SOYUNMA)], ...KULUBE.map((k, i) => ['kulube-' + i, dort4(k.a0, k.a1, k.b0, k.b1)]), ...DIREK.map(([a, b], i) => ['direk-' + i, dort4(a - 0.4, a + 0.4, b - 0.4, b + 0.4)])];

// Mahalle verisinden sonra, dunyaKur'dan önce: otomatik soyunma, tribün ve beton döşemenin üstündeki sahte bina kalkar; avludaki kırmızı çatılı bina kalır.
export function statVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === AD)) return 0;
  const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [(x * 2) / p.length, (z * 2) / p.length]; };
  const eski = sehir.binalar.length, sil = [...TABAN.slice(0, 2).map(([, p]) => p), dort4(...DOSEME)];
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !(b.p?.length >= 6)) return true; const [x, z] = orta(b.p); return !(yakin(x, z) && (arenada(...yerel(x, z)) || sil.some((p) => icinde(x, z, p)))); }); const n = eski - sehir.binalar.length;
  for (const [ad, p] of TABAN) sehir.binalar.push({ id: 'ozel-taslicay-stat-' + ad, p, kat: 0, tarihi: 0, osm: 0, ozel: AD });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !statBos(x, z));
  // çevre duvarı burada çizilir: mahalle verisindeki aynı duvar parçası kalkar
  const uzak = (a, b, P) => { let e = 1e9; for (let i = 1; i < P.length; i++) { const [p, q] = P[i - 1], da = P[i][0] - p, db = P[i][1] - q, t = Math.max(0, Math.min(1, ((a - p) * da + (b - q) * db) / (da * da + db * db || 1))); e = Math.min(e, Math.hypot(a - p - da * t, b - q - db * t)); } return e; }, cevre = [...SINIR, SINIR[0]];
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((d) => { // cevreye 1,6 m'den yakın kesimler atılır, artan parça kalır
    const p = d.p ?? d; if (!p.some((v, i) => i % 2 === 0 && yakin(v, p[i + 1]))) return [d]; const L = [], kes = []; for (let i = 2; i < p.length; i += 2) { const m = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]))); for (let k = i > 2 ? 1 : 0; k <= m; k++) L.push([p[i - 2] + ((p[i] - p[i - 2]) * k) / m, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / m, k === 0 || k === m]); }
    const at = L.map(([x, z]) => { const [a, b] = yerel(x, z); return uzak(a, b, cevre) < 1.6 || arenada(a, b); }); if (!at.some(Boolean)) return [d]; let s = []; const bitir = () => { if (s.length > 2) { const c = s.filter((q, i) => q[2] || !i || i === s.length - 1).flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]); kes.push(d.p ? { ...d, p: c } : c); } s = []; }; L.forEach((q, i) => (at[i] ? bitir() : s.push(q))); bitir(); return kes; });
  (sehir.agacOlculu ??= []).push(YERLESKE);
  (sehir.sehirZemin ??= []).push({ p: YERLESKE, t: 'otopark' }, { p: halka([[-64, B_CADDE], [-50, B_CADDE], [-51, -37], [-58, -24], [-61.5, -8], [-61.5, 8], [-58, 24], [-51, 37], [-54, 46], [-55, 51], [-64, 48]]), t: 'toprak' }); // batı ucundaki üçgen: çıplak toprak
  return n;
}

// ---- dokular ----
const bv = (y) => 1 - y / 256; // atlas satırı → v
function atlas(mobil) { // üstte koltuk şeridi (8 koltuk = 4 m), altta lamba tablası; ikinci tuval ışıyan yerler
  const cift = [0, 1].map((i) => { const [c, g] = tuval(mobil ? 256 : 512, mobil ? 128 : 256); g.scale(mobil ? 0.5 : 1, mobil ? 0.5 : 1); g.fillStyle = i ? '#000' : '#fff'; g.fillRect(0, 0, 512, 256); return [c, g]; }), g = cift[0][1], e = cift[1][1];
  g.fillStyle = '#8d9294'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 8; i++) { const x = i * 64, q = g.createLinearGradient(0, 8, 0, 120); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, '#e6eaeb'); q.addColorStop(0.62, '#a9b0b3'); q.addColorStop(1, '#eef1f1'); g.fillStyle = q; g.beginPath(); g.moveTo(x + 5, 124); g.lineTo(x + 5, 20); g.quadraticCurveTo(x + 6, 6, x + 18, 5); g.lineTo(x + 46, 5); g.quadraticCurveTo(x + 58, 6, x + 59, 20); g.lineTo(x + 59, 124); g.closePath(); g.fill(); }
  g.fillStyle = '#3a4046'; g.fillRect(0, 128, 512, 128); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const x = 46 + i * 84, y = 160 + j * 64; g.fillStyle = '#9aa2a8'; g.beginPath(); g.arc(x, y, 28, 0, 7); g.fill(); g.fillStyle = '#eef1f3'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); e.fillStyle = '#fff3d8'; e.beginPath(); e.arc(x, y, 25, 0, 7); e.fill(); }
  return cift.map(([c]) => dokuYap(c));
}
function agDoku() { const [c, g] = tuval(64); g.clearRect(0, 0, 64, 64); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); return dokuYap(c); } // kale ağı

export function statKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = AD; const G = new Ag(3.2), S = new Ag(2.4), A = new Ag(1), T = new Ag(0.14), UST = [0, 1, 0], ALT = [0, -1, 0], Y = (a, b) => zemin.y(...dunya(a, b));
  // sahanın düzlemi: araziye en iyi uyan düzlem, her yerde arazinin üstünde kalacak kadar yükseltilir
  let p0, pa, pb; { const L = []; for (let a = -62; a <= 62; a += 2) for (let b = -38; b <= 38; b += 2) if (arenada(a, b) || Math.abs(a) < 51) L.push([a, b, Y(a, b)]); const n = L.length, o = [0, 1, 2].map((k) => L.reduce((t, q) => t + q[k], 0) / n); let aa = 0, bb = 0, ab = 0, ay = 0, by = 0; for (const q of L) { const a = q[0] - o[0], b = q[1] - o[1], y = q[2] - o[2]; aa += a * a; bb += b * b; ab += a * b; ay += a * y; by += b * y; }
    const d = aa * bb - ab * ab; pa = (ay * bb - by * ab) / d; pb = (by * aa - ay * ab) / d; p0 = o[2] - pa * o[0] - pb * o[1]; p0 += Math.max(...L.map(([a, b, y]) => y - p0 - pa * a - pb * b)) + 0.01; }
  const DZ = (a, b) => p0 + pa * a + pb * b, KOK = [M[0], DZ(0, 0), M[1]]; for (const g of [G, S, A, T]) g.kok = KOK; grup.position.set(...KOK);
  // w: düzlemden h; d3: araziden h; k3: mutlak kot. yn: yerel yön → dünya
  const nk = (a, b, y) => { const [x, z] = dunya(a, b); return [x, y, z]; }, w = (a, b, h = 0) => nk(a, b, DZ(a, b) + h), d3 = (a, b, h = 0) => nk(a, b, Y(a, b) + h), yn = (da, db, dy = 0) => [U[0] * da + N[0] * db, dy, U[1] * da + N[1] * db];
  const basamak = []; // tribünün uç basamakları (dünya köşeleri)
  const engel = []; // yerel [a0, b0, a1, b1]: araç ve yaya geçmez
  const boru = (ag, p, q, r0, renk, n = 4, r1 = r0) => { const d = q.map((v, i) => v - p[i]), L = Math.hypot(...d) || 1, t = d.map((v) => v / L), y = Math.abs(t[1]) > 0.9 ? [U[0], 0, U[1]] : [0, 1, 0]; let s = [t[1] * y[2] - t[2] * y[1], t[2] * y[0] - t[0] * y[2], t[0] * y[1] - t[1] * y[0]]; const k = Math.hypot(...s); s = s.map((v) => v / k); const r = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const at = (o, e, c) => o.map((v, i) => v + (s[i] * Math.cos(c) + r[i] * Math.sin(c)) * e); for (let i = 0; i < n; i++) { const c0 = ((i - 0.5) * 2 * Math.PI) / n, c1 = ((i + 0.5) * 2 * Math.PI) / n, c = (i * 2 * Math.PI) / n; ag.dort([at(p, r0, c0), at(p, r0, c1), at(q, r1, c1), at(q, r1, c0)], renk, [0, 1, 2].map((j) => s[j] * Math.cos(c) + r[j] * Math.sin(c))); } };
  // dört köşeli prizma (yerel köşeler sırayla), y0..y1 kot
  const prizma = (P, y0, y1, renk, { ust = renk, alt = null } = {}) => { const oa = P.reduce((t, p) => t + p[0], 0) / 4, ob = P.reduce((t, p) => t + p[1], 0) / 4; P.forEach((p, i) => { const q = P[(i + 1) % 4], da = q[1] - p[1], db = p[0] - q[0], s = Math.sign(da * ((p[0] + q[0]) / 2 - oa) + db * ((p[1] + q[1]) / 2 - ob)) || 1; S.dort([nk(...p, y0), nk(...q, y0), nk(...q, y1), nk(...p, y1)], renk, yn(da * s, db * s)); }); if (ust) S.dort(P.map((p) => nk(...p, y1)), ust, UST); if (alt) S.dort(P.map((p) => nk(...p, y0)), alt, ALT); };
  const kutu = (a0, a1, b0, b1, y0, y1, renk, o) => prizma([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], y0, y1, renk, o);

  // ================= saha ve pist (tek düzlemde, üst üste binmeden; yalnız çizgiler 2,5 cm üstte) =================
  const CIM = '#33783b', UC = '#388040', TARTAN = '#8c473d', CIZGI = '#eef0ea', HC = 0.04, HL = 0.065, YAY = mobil ? 8 : 16;
  { const kes = [-SAHA[0], 0, SAHA[0], -ICK.kc, ICK.kc]; for (const s of [-1, 1]) for (let i = 1; i <= YAY / 2; i++) { const t = (Math.PI / 2) * (i / (YAY / 2)); kes.push(s * (ICK.kc + (ICK.uc - ICK.kc) * Math.sin(t))); } kes.sort((p, q) => p - q);
    for (let i = 1; i < kes.length; i++) { const a = kes[i - 1], c = kes[i]; if (c - a < 0.01) continue; const e = yari(ICK, yaricap[0], a), f = yari(ICK, yaricap[0], c); G.dort([w(a, -e, HC), w(a, e, HC), w(c, f, HC), w(c, -f, HC)], Math.abs(a + c) / 2 > SAHA[0] ? UC : CIM, UST); } }
  // pist halkası: iç ve dış kenarda karşılıklı noktalar
  const halkaN = []; { const uc = (K, R, s, t) => { const f = Math.asin(K.kb / R) * t; return [s * (K.uc - R + R * Math.cos(f)), s * R * Math.sin(f)]; }; for (const s of [1, -1]) for (let i = 0; i <= YAY; i++) { const t = -1 + (2 * i) / YAY; halkaN.push([uc(ICK, yaricap[0], s, t), uc(DISK, yaricap[1], s, t)]); } }
  const hn = (i, t) => { const [p, q] = halkaN[(i + halkaN.length) % halkaN.length]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  for (let i = 0; i < halkaN.length; i++) { const j = i + 1, e = 0.028 / 5.4, bant = (t0, t1, h, renk) => G.dort([w(...hn(i, t0), h), w(...hn(j, t0), h), w(...hn(j, t1), h), w(...hn(i, t1), h)], renk, UST); bant(0, 1, HC, TARTAN); for (let k = 0; k <= KULVAR; k++) if (!mobil || k === 0 || k === 2 || k === KULVAR) { const t = Math.min(1 - e, Math.max(e, k / KULVAR)), q = mobil ? e * 1.6 : e; bant(Math.max(0, t - q), Math.min(1, t + q), HL, k ? '#cfaa9f' : '#e9e2d8'); }
    bant(1, 1.06, HC, '#c3bcad'); const [p, q] = [hn(i, 1.06), hn(j, 1.06)]; S.dort([w(...p, HC), w(...q, HC), w(...q, -0.7), w(...p, -0.7)], '#a9a294', yn(p[0] + q[0], (p[1] + q[1]) * 1.4)); } // beton bordür ve eteği: kenar araziye oturur
  // saha çizgileri
  const E = 0.06, [SA, SB] = SAHA, dik = (a0, b0, a1, b1) => G.dort([w(a0, b0, HL), w(a1, b0, HL), w(a1, b1, HL), w(a0, b1, HL)], CIZGI, UST), boyuna = (a0, a1, b) => dik(a0 - E, b - E, a1 + E, b + E), enine = (a, b0, b1) => dik(a - E, b0 + E, a + E, b1 - E);
  const yay = (ca, cb, r, t0, t1, n) => { for (let i = 0; i < n; i++) { const k = (R, j) => { const t = t0 + ((t1 - t0) * j) / n; return w(ca + Math.cos(t) * R, cb + Math.sin(t) * R, HL); }; G.dort([k(r - E, i), k(r - E, i + 1), k(r + E, i + 1), k(r + E, i)], CIZGI, UST); } };
  boyuna(-SA, SA, -SB); boyuna(-SA, SA, SB); for (const a of [-SA, 0, SA]) enine(a, -SB, SB); yay(0, 0, 9.15, 0, 2 * Math.PI, mobil ? 20 : 40); yay(0, 0, 0.06, 0, 2 * Math.PI, 6);
  for (const s of [-1, 1]) {
    for (const [d, h] of [[16.5, 20.16], [5.5, 9.16]]) { const a = s * (SA - d); enine(a, -h, h); for (const b of [-h, h]) boyuna(Math.min(a, s * SA), Math.max(a, s * SA), b); } yay(s * (SA - 11), 0, 0.06, 0, 2 * Math.PI, 6); const f = Math.acos(5.5 / 9.15), o = s > 0 ? Math.PI : 0; yay(s * (SA - 11), 0, 9.15, o - f, o + f, mobil ? 6 : 12);
    // kale: beyaz boru, arkada yere inen ağ (uyduda 2 m derin)
    const g = s * SA, ua = s * (SA + 0.8), ar = s * (SA + 2), k = 3.66, BYZ = '#f2f3f0', ag = (q, uv) => T.dort(q, '#f4f4f4', UST, { uv }); for (const b of [-k, k]) { boru(S, w(g, b), w(g, b, 2.5), 0.06, BYZ, mobil ? 4 : 6); boru(S, w(g, b, 2.44), w(ua, b, 2.44), 0.03, BYZ, 3); boru(S, w(ua, b, 2.44), w(ar, b, 0.06), 0.03, BYZ, 3); ag([w(g, b, 0.05), w(ar, b, 0.05), w(ua, b, 2.44), w(g, b, 2.44)], [[0, 0], [14, 0], [5.7, 17], [0, 17]]); }
    boru(S, w(g, -k, 2.44), w(g, k, 2.44), 0.06, BYZ, mobil ? 4 : 6); boru(S, w(ar, -k, 0.06), w(ar, k, 0.06), 0.03, BYZ, 3); ag([w(ua, -k, 2.44), w(ua, k, 2.44), w(g, k, 2.44), w(g, -k, 2.44)], [[0, 0], [52, 0], [52, 5.7], [0, 5.7]]); ag([w(ar, -k, 0.05), w(ar, k, 0.05), w(ua, k, 2.44), w(ua, -k, 2.44)], [[0, 0], [52, 0], [52, 19], [0, 19]]);
    engel.push([g, -k, g, -k + 0.02], [g, k, g, k + 0.02], [ar, -k, ar, k]); }

  // ================= avlu zemini: açık bej sert zemin, araziyi izler =================
  // döşeme pist kenarında bordürün üstüne kadar kalkar, 5 m'de araziye iner (kapıdan giren araba basamağa çarpmaz)
  const AVLU = (a, b) => { const y = Y(a, b) + 0.05; return y + Math.max(0, DZ(a, b) + HC - 0.01 - y) * Math.max(0, Math.min(1, 1 - (pistten(a, b) - 0.32) / 5)); }, av = (a, b) => nk(a, b, AVLU(a, b)), PAH = 2.2, BATI = (a, b) => { const y = Y(a, b) + 0.02; return y + Math.max(0, DZ(a, b) + HC - 0.01 - y) * Math.max(0, Math.min(1, 1 - (pistten(a, b) - 0.32) / PAH)); };
  // batı yayının dışı: bordürden toprağa inen pah
  for (let i = YAY + 1; i < halkaN.length - 1; i++) { const dis = (k) => { const [a, b] = halkaN[k][1], q = [a + DISK.uc - yaricap[1], b], l = Math.hypot(...q); return (r) => [Math.max(-64.45, a + (q[0] / l) * r), Math.max(B_CADDE + 0.15, b + (q[1] / l) * r)]; }, P = dis(i), Q = dis(i + 1), t = (v) => nk(...v, BATI(...v)); G.dort([t(P(0.32)), t(Q(0.32)), t(Q(0.32 + PAH)), t(P(0.32 + PAH))], '#a08f74', UST); }
  const ara = (P, v, i, j) => { for (let n = 1; n < P.length; n++) { const p = P[n - 1], q = P[n]; if ((v - p[i]) * (v - q[i]) <= 0 && p[i] !== q[i]) return p[j] + ((q[j] - p[j]) * (v - p[i])) / (q[i] - p[i]); } return null; };
  { const kes = [B_CADDE + 0.1, -DISK.kb, DISK.kb, 41, 46, 51.7, 56.2, 59.6, 62.1, 64.2, 66.3, 68.9, 71.8, 75.1], sol = (b) => (Math.abs(b) <= DISK.kb ? Math.sqrt(yaricap[1] ** 2 - b * b) + DISK.uc - yaricap[1] + 0.32 : b < 0 ? -50.4 : b < 41.5 ? -50.6 : b < 51.8 ? -54 : ara(KD_DUVAR, b, 1, 0) + 0.3), sag = (b) => (b > 0 && b >= 75.2 ? 66 : ara(GD_DUVAR, Math.max(B_CADDE, b), 1, 0)) - 0.1;
    const bs = []; for (let i = 1; i < kes.length; i++) { const m = Math.max(1, Math.ceil((kes[i] - kes[i - 1]) / (mobil ? 9 : 5))); for (let k = 0; k < m; k++) bs.push([kes[i - 1] + ((kes[i] - kes[i - 1]) * k) / m, kes[i - 1] + ((kes[i] - kes[i - 1]) * (k + 1)) / m]); }
    const RENK = ['#cfc4b0', '#d3c9b6', '#ccc0ab']; const nokta = (l, s, yayda, n) => { const o = [l], k = yayda ? Math.min(l + 5.2, s - 0.4) : l; if (yayda) o.push(k); for (let i = 1; i <= n; i++) o.push(k + ((s - k) * i) / n); return o; };
    bs.forEach(([b0, b1], r) => { const e = 0.001, yayda = Math.abs(b0 + b1) / 2 < DISK.kb, l0 = sol(b0 + e), l1 = sol(b1 - e), s0 = sag(b0 + e), s1 = sag(b1 - e), n = Math.max(1, Math.ceil((Math.max(s0, s1) - Math.min(l0, l1) - (yayda ? 5 : 0)) / (mobil ? 14 : 7))), A0 = nokta(l0, s0, yayda, n), A1 = nokta(l1, s1, yayda, n); for (let i = 1; i < A0.length; i++) G.dort([av(A0[i - 1], b0), av(A0[i], b0), av(A1[i], b1), av(A1[i - 1], b1)], RENK[(r * 2 + i) % 3], UST); });
    G.dort([d3(KAPI[0] + 0.2, -41.2, 0.05), d3(KAPI[1] - 0.2, -41.2, 0.05), d3(KAPI[1] - 0.2, B_CADDE + 0.1, 0.05), d3(KAPI[0] + 0.2, B_CADDE + 0.1, 0.05)], RENK[0], UST); // kapıdan kaldırıma
    { const [a0, a1, b0, b1] = DOSEME; for (let i = 0; i < 2; i++) { const p = a0 + ((a1 - a0) * i) / 2, q = a0 + ((a1 - a0) * (i + 1)) / 2; G.dort([d3(p, b0, 0.075), d3(q, b0, 0.075), d3(q, b1, 0.075), d3(p, b1, 0.075)], '#ded6c4', UST); } // beton döşeme, üstünde videoda iki sıra koyu göz
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const p = a0 + 0.35 + i * 1.55, q = b0 + 3.2 + j * 1.8; G.dort([d3(p, q, 0.1), d3(p + 1.3, q, 0.1), d3(p + 1.3, q + 1.55, 0.1), d3(p, q + 1.55, 0.1)], '#5b5856', UST); } } }

  // ================= duvarlar, kapı =================
  const duvar = (P, h, renk, { kal = 0.2, boy = mobil ? 16 : 8, ust = '#d3ccbe', kilit = true, hatil = true } = {}) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / boy)), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [(-d[1] * kal) / 2, (d[0] * kal) / 2]; if (kilit) engel.push([...p, ...q]);
    const at = (t, s, y, e = 1) => { const a = p[0] + (q[0] - p[0]) * t, b = p[1] + (q[1] - p[1]) * t; return nk(a + o[0] * s * e, b + o[1] * s * e, Y(a, b) + y); }; for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; for (const s of [-1, 1]) { S.dort([at(u, s, -0.6), at(v, s, -0.6), at(v, s, h), at(u, s, h)], renk[k % renk.length], yn(o[0] * s, o[1] * s)); if (hatil && !mobil) S.dort([at(u, s, h - 0.1, 1.4), at(v, s, h - 0.1, 1.4), at(v, s, h + 0.04, 1.4), at(u, s, h + 0.04, 1.4)], ust, yn(o[0] * s, o[1] * s)); } S.dort([at(u, -1, h + 0.04, 1.4), at(v, -1, h + 0.04, 1.4), at(v, 1, h + 0.04, 1.4), at(u, 1, h + 0.04, 1.4)], ust, UST); }
    for (const [t, s] of [[0, -1], [1, 1]]) S.dort([at(t, -1, -0.6), at(t, 1, -0.6), at(t, 1, h), at(t, -1, h)], renk[0], yn(d[0] * s, d[1] * s)); } };
  duvar(KB_DUVAR, 2.2, ['#b9b1a1', '#b5ad9d']); duvar(KD_DUVAR, 1.9, ['#b3ab9b', '#aea697']); duvar(GD_DUVAR, 1.8, ['#b6ae9e', '#b1a999']); duvar([KB_DUVAR[0], [KAPI[0] - 0.2, B_CADDE]], 1.3, ['#d9d1c3', '#d5ccbd'], { ust: '#e4ddd0' }); duvar([[KAPI[1] + 0.2, B_CADDE], GD_DUVAR.at(-1)], 1.3, ['#d9d1c3'], { ust: '#e4ddd0' });
  duvar([[-20.7, 47], [-20.7, 59.4]], 1.4, ['#c4bcac']); // soyunma ile tribün arasındaki bölme
  duvar([[-50.2, 38.7], [48.4, 38.7]], 0.55, ['#ccc4b4'], { hatil: false }); // tribün önündeki alçak kenar duvarı
  for (const [a0, a1] of TABLA) S.dort([d3(a0, 38.05, 0.1), d3(a1, 38.05, 0.1), d3(a1, 38.45, 0.82), d3(a0, 38.45, 0.82)], '#eef0ee', yn(0, -1, 0.5), { iki: true });
  { const DE = '#5b6a70', DK = '#7b8a90'; KAPI.forEach((a, i) => { const y = Y(a, B_CADDE); kutu(a - 0.2, a + 0.2, B_CADDE - 0.2, B_CADDE + 0.2, y - 0.5, y + 2.6, '#d9d1c3', { ust: '#e4ddd0' }); // iki kanat, içeri açık
      const s = i ? -1 : 1, L = 3.25, a2 = a + s * 0.28, b0 = B_CADDE + 0.25, y2 = Y(a2, b0 + L / 2); kutu(a2 - 0.03, a2 + 0.03, b0, b0 + L, y2 + 0.12, y2 + 2.4, DE, { alt: DE }); engel.push([a2, b0, a2, b0 + L]); if (!mobil) for (const q of [-0.045, 0.045]) for (const h of [0.2, 1.25, 2.32]) boru(S, nk(a2 + q, b0, y2 + h), nk(a2 + q, b0 + L, y2 + h), 0.03, DK, 3); }); }

  // ================= tribün: altı beyaz sıra, eğik mavi-gri sac çatı, önü açık =================
  { const { a0, a1, b0, b1 } = TRIBUN, y = Math.max(...[a0, 0, a1].flatMap((a) => [Y(a, b0), Y(a, b1)])), H0 = 0.8, SIRA = 6, D = 0.88, R = 0.42, bs = b0 + 1.1, BET = '#d6d7d2', KR = '#cfc8b8', CEL = '#87959c', t3 = (a, b, h) => nk(a, b, y + h), q4 = (a, c, p, h, q, k, renk, dis, o, ag = S) => ag.dort([t3(a, p, h), t3(c, p, h), t3(c, q, k), t3(a, q, k)], renk, dis, o), ONE = yn(0, -1), ARKA = yn(0, 1);
    q4(a0, a1, b0, -1, b0, H0, '#e6e8e4', ONE); q4(a0, a1, b0, H0, bs, H0, BET, UST);
    const merdiven = [-7.8, 7.4], bol = [[a0 + 0.3, merdiven[0] - 0.55], [merdiven[0] + 0.55, merdiven[1] - 0.55], [merdiven[1] + 0.55, a1 - 0.3]];
    for (let i = 0; i < SIRA; i++) { const p = bs + i * D, h = H0 + (i + 1) * R; q4(a0, a1, p, h - R, p, h, '#e2e4e0', ONE); q4(a0, a1, p, h, i === SIRA - 1 ? b1 - 0.2 : p + D, h, BET, UST);
      for (const [c, d] of bol) { const u0 = 0, u1 = (d - c) / 4; if (mobil) A.dort([t3(c, p + 0.3, h + 0.02), t3(d, p + 0.3, h + 0.02), t3(d, p + 0.74, h + 0.44), t3(c, p + 0.74, h + 0.44)], '#ffffff', yn(0, -1, 1), { uv: [[u0, bv(124)], [u1, bv(124)], [u1, bv(6)], [u0, bv(6)]] });
        else { A.dort([t3(c, p + 0.3, h + 0.2), t3(d, p + 0.3, h + 0.2), t3(d, p + 0.7, h + 0.2), t3(c, p + 0.7, h + 0.2)], '#f2f4f4', UST, { uv: [[u0, bv(124)], [u1, bv(124)], [u1, bv(74)], [u0, bv(74)]] }); A.dort([t3(c, p + 0.7, h + 0.18), t3(d, p + 0.7, h + 0.18), t3(d, p + 0.78, h + 0.52), t3(c, p + 0.78, h + 0.52)], '#ffffff', ONE, { iki: true, uv: [[u0, bv(66)], [u1, bv(66)], [u1, bv(5)], [u0, bv(5)]] }); } }
      if (!mobil) for (const m of merdiven) kutu(m - 0.5, m + 0.5, p - D * 0.5, p, y + h - R, y + h - R / 2, '#c9cbc6'); }
    const HT = H0 + SIRA * R; q4(a0, a1, b1, -1, b1, 6.45, KR, ARKA); q4(a0, a1, b1 - 0.2, HT, b1 - 0.2, 6.4, '#b9b3a5', ONE); // arka duvar çatıya kadar
    for (const [a, s] of [[a0, -1], [a1, 1]]) { for (let i = 0; i < SIRA; i++) { const p = bs + i * D, h = H0 + (i + 1) * R; S.dort([t3(a, p, -1), t3(a, i === SIRA - 1 ? b1 : p + D, -1), t3(a, i === SIRA - 1 ? b1 : p + D, h), t3(a, p, h)], KR, yn(s, 0)); } S.dort([t3(a, b0, -1), t3(a, bs, -1), t3(a, bs, H0), t3(a, b0, H0)], KR, yn(s, 0));
      if (!mobil) for (const k of [0.5, 1]) boru(S, t3(a, bs, H0 + k), t3(a, b1 - 0.2, HT + k), 0.025, CEL, 3);
      const m = 4; for (let i = 0; i < m; i++) { const c = a + s * (0.3 * (m - i)), h = (H0 * (i + 1)) / (m + 1); kutu(Math.min(a, c), Math.max(a, c), b0, bs, y - 0.6, y + h, i & 1 ? '#c7c9c4' : '#cfd1cc'); } basamak.push([[a, b0], [a + s * 1.2, b0], [a + s * 1.2, bs], [a, bs]].map((q) => nk(...q, 0))); } // iki uçta basamak
    for (const k of mobil ? [1] : [0.5, 1]) boru(S, t3(a0, b0 + 0.06, H0 + k), t3(a1, b0 + 0.06, H0 + k), 0.025, CEL, 3); { const n = mobil ? 6 : 14; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; boru(S, t3(a, b0 + 0.06, H0), t3(a, b0 + 0.06, H0 + 1), 0.025, CEL, 3); } }
    // çatı: 13 çift açık-koyu sac şerit (uyduda ~2,3 m aralık), öne taşan makaslar
    const f0 = 43.2, f1 = 51.05, ch = (b) => 5.6 + ((b - f0) / (f1 - f0)) * 1, n = 13, e = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + e * i, m = a + e * 0.62; q4(a, m, f0, ch(f0), f1, ch(f1), '#8fa9b6', yn(0, -0.1, 1)); q4(m, a + e, f0, ch(f0) + 0.03, f1, ch(f1) + 0.03, '#b4c8d0', yn(0, -0.1, 1)); }
    q4(a0, a1, f0, ch(f0) - 0.06, f1, ch(f1) - 0.06, '#6d7a80', ALT); q4(a0, a1, f0, ch(f0) - 0.28, f0, ch(f0) + 0.03, '#7f929b', ONE); q4(a0, a1, f1, ch(f1) - 0.2, f1, ch(f1) + 0.03, '#7f929b', ARKA); for (const [a, s] of [[a0, -1], [a1, 1]]) S.dort([t3(a, f0, ch(f0) - 0.28), t3(a, f1, ch(f1) - 0.2), t3(a, f1, ch(f1) + 0.03), t3(a, f0, ch(f0) + 0.03)], '#7f929b', yn(s, 0));
    const mk = mobil ? 4 : 7; for (let i = 0; i <= mk; i++) { const a = a0 + 0.15 + ((a1 - a0 - 0.3) * i) / mk; boru(S, t3(a, f0 + 0.1, ch(f0) - 0.16), t3(a, b1 - 0.25, ch(b1) - 0.2), 0.08, CEL, 4); boru(S, t3(a, b1 - 0.3, HT), t3(a, b1 - 0.3, ch(b1) - 0.2), 0.09, CEL, 4); if (!mobil) boru(S, t3(a, b1 - 0.3, HT + 1.1), t3(a, 47.4, ch(47.4) - 0.18), 0.05, CEL, 4); } }

  // ================= soyunma binası: tek kat, krem, düz çatı; sahaya bakan üç yatık pencere ve iki kapı =================
  { const P = SOYUNMA, y = Math.max(...P.map((p) => Y(...p))), KREM = '#e3dac6', [p, q] = P, L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], dis = yn(d[1], -d[0]), on = (s, h, c = 0.03) => nk(p[0] + d[0] * s + d[1] * c, p[1] + d[1] * s - d[0] * c, y + h), yuz = (s0, s1, h0, h1, renk, c) => S.dort([on(s0, h0, c), on(s1, h0, c), on(s1, h1, c), on(s0, h1, c)], renk, dis);
    prizma(P, y - 1.4, y + 3.75, KREM, { ust: '#d9cfb9' }); // çatı döşemesi; çevresinde alçak parapet
    P.forEach((k, i) => { const m = P[(i + 1) % 4], l = Math.hypot(m[0] - k[0], m[1] - k[1]), n = [((m[1] - k[1]) / l) * 0.12, (-(m[0] - k[0]) / l) * 0.12]; prizma([[k[0] + n[0], k[1] + n[1]], [m[0] + n[0], m[1] + n[1]], [m[0] - n[0], m[1] - n[1]], [k[0] - n[0], k[1] - n[1]]], y + 3.6, y + 4.05, '#efe8d8', { alt: '#cfc6b2' }); });
    yuz(0, L, -1.2, 0.35, '#a9a190', 0.02); const cam = (s, e, h0, h1) => { yuz(s - e / 2 - 0.09, s + e / 2 + 0.09, h0 - 0.09, h1 + 0.09, '#f1ede2', 0.03); yuz(s - e / 2, s + e / 2, h0, h1, '#36424b', 0.05); if (!mobil) for (let k = 1; k < 3; k++) yuz(s - e / 2 + (e * k) / 3 - 0.035, s - e / 2 + (e * k) / 3 + 0.035, h0, h1, '#e7e3d8', 0.06); };
    for (const a of [-49.3, -44.7, -39.8]) cam((a - p[0]) / d[0], 3.4, 2.1, 3.1); for (const a of [-34.1, -30.5]) { const s = (a - p[0]) / d[0]; yuz(s - 0.8, s + 0.8, 0, 2.35, '#efe9dc', 0.03); yuz(s - 0.68, s + 0.68, 0, 2.25, '#4a4541', 0.05); } }

  // ================= yedek kulübeleri: sahaya açık, arkası kapalı =================
  for (const { a0, a1, b0, b1, h, renk } of KULUBE) { const y = Y((a0 + a1) / 2, b0), k = 0.06; kutu(a0, a1, b1 - k, b1, y - 0.3, y + h, renk); for (const a of [a0, a1 - k]) kutu(a, a + k, b0 + 0.2, b1, y - 0.3, y + h, renk); prizma([[a0 - 0.1, b0], [a1 + 0.1, b0], [a1 + 0.1, b1 + 0.1], [a0 - 0.1, b1 + 0.1]], y + h, y + h + 0.08, renk, { alt: '#8d9793' }); kutu(a0 + 0.2, a1 - 0.2, b1 - 0.55, b1 - 0.15, y + 0.38, y + 0.46, '#8a6f52', { alt: '#6d5740' }); for (const a of [a0 + 0.4, a1 - 0.5]) kutu(a, a + 0.1, b1 - 0.5, b1 - 0.2, y - 0.1, y + 0.38, '#6b7276'); }

  // ================= ışık direkleri: tek gövde, tepede sahaya bakan iki sıra lamba =================
  const lambalar = []; for (const [a, b] of DIREK) { const y = Y(a, b), HD = 17.3, l = Math.hypot(a, b), o = [-a / l, -b / l], s = [-o[1], o[0]], CEL = '#c4cacc', n = mobil ? 5 : 8, eg = 0.42, h3 = (e, h, d) => nk(a + s[0] * e + o[0] * d, b + s[1] * e + o[1] * d, y + HD + h); // e yana, d sahaya doğru
    kutu(a - 0.45, a + 0.45, b - 0.45, b + 0.45, y - 0.5, y + 0.35, '#b8b1a3'); boru(S, nk(a, b, y + 0.3), nk(a, b, y + HD + 0.6), 0.24, CEL, n, 0.11);
    const kose = (e, h, c = 0) => h3(e, h, 0.35 - h * eg + c), on = yn(o[0], o[1], -eg); for (const h of [-0.55, 0.55]) boru(S, kose(-2.35, h, -0.1), kose(2.35, h, -0.1), 0.06, CEL, 4); if (!mobil) for (const e of [-1.6, 1.6]) boru(S, h3(0, -1.5, 0), kose(e, -0.4, -0.1), 0.045, CEL, 4);
    A.dort([kose(-2.3, -0.75), kose(2.3, -0.75), kose(2.3, 0.75), kose(-2.3, 0.75)], '#ffffff', on, { uv: [[0, bv(254)], [1, bv(254)], [1, bv(130)], [0, bv(130)]] }); S.dort([kose(-2.3, -0.75, -0.05), kose(2.3, -0.75, -0.05), kose(2.3, 0.75, -0.05), kose(-2.3, 0.75, -0.05)], '#6f787d', on.map((v) => -v)); lambalar.push(kose(0, 0, 0.1).map((v) => Math.round(v * 10) / 10)); }
  grup.userData.lambalar = lambalar;

  // ================= malzemeler =================
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o }), puruz = puruzDoku(), [renk, isik] = atlas(mobil);
  const mg = mal({ vertexColors: true, map: puruz, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 }), ms = mal({ vertexColors: true, map: puruz }), ma = new THREE.MeshStandardMaterial({ vertexColors: true, map: renk, emissiveMap: isik, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.6 }), mt = new THREE.MeshLambertMaterial({ vertexColors: true, map: agDoku(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.7 });
  let ucgen = 0; for (const [a, m, ad] of [[G, mg, 'zemin'], [S, ms, 'yapi'], [A, ma, 'atlas'], [T, mt, 'tel']]) { const o = a.ag(m, AD + '_' + ad); o.castShadow = a === S; o.receiveShadow = a !== T; if (a === T) o.renderOrder = 2; m.userData.outlineParameters = { visible: false }; o.geometry.computeBoundingSphere(); grup.add(o); ucgen += a.i.length / 3; }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ================= çarpışma ve yüzey =================
  const kati = (a, b) => engel.some(([p, q, r, s]) => { const da = r - p, db = s - q, t = Math.max(0, Math.min(1, ((a - p) * da + (b - q) * db) / (da * da + db * db || 1))); return Math.hypot(a - p - da * t, b - q - db * t) < 0.24; });
  const eskiE = zemin.engelMi; zemin.engelMi = (x, z) => (yakin(x, z) && kati(...yerel(x, z))) || (eskiE ? eskiE(x, z) : false);
  const eskiY = zemin.yuzeyY; if (eskiY) zemin.yuzeyY = (x, z) => { const y = eskiY(x, z); if (!yakin(x, z)) return y; const [a, b] = yerel(x, z); const u = pistten(a, b); return u <= 0.32 ? Math.max(DZ(a, b) + HC, y) : u < 5.32 && icinde(x, z, YERLESKE) ? Math.max(a < -50.4 ? BATI(a, b) : AVLU(a, b), y) : y; }; // sahada, pistte ve kenarındaki rampada çizilen yüzeyin üstünde durulur
  cizilendeYuru(zemin, grup, basamak.map((q) => [0, 2].map((e) => q.map((v) => v[e])).reduce((t, v, i) => { t[i] = Math.min(...v); t[i + 2] = Math.max(...v); return t; }, [])));
  let sonG = -1; const geceAyarla = (gece = 0) => { const g = Math.round(gece * 20) / 20; if (g === sonG) return; sonG = g; ma.emissiveIntensity = g * 2.2; };
  return { grup, geceAyarla, sayi: { cizim: grup.children.length, ucgen: Math.round(ucgen), kot: [p0, pa, pb].map((v) => Math.round(v * 1e4) / 1e4) } };
}
// denetim betiği (araclar/taslicay-stat-dene.mjs)
export const STAT_OLCU = { dunya, yerel, arenada, icinde, YERLESKE, TABAN, KAPI, B_CADDE };
