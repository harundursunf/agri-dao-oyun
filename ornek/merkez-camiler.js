// Ağrı Merkez'in iki büyük camisi (kodla çizim): Yeni Merkez Camii (Yavuz mahallesi, çarşı) ve Ulu Cami (Fırat mahallesi, millet bahçesinin karşısı).
// Yer uydudan, biçim ve ölçüler iki gezi videosunun karelerinden (kamera geri çözülerek) ölçüldü; mutlak ölçek ±%7.
// Ulu Cami'nin rengi, çatısı, portalı ve avlusu kullanıcının karda havadan çekilmiş videosundan ve uydudan (2026-12-23).
// Görülmeyenler tahmindir: Yeni Merkez Camii'nin doğu yüzü, revak derinliği ve kemer sayısı; Ulu Cami'nin güney ve doğu yüzü; meydandaki masa ve ağaç yerleri.
// Yerel çerçeve (her cami kendi ağında): x doğu, z güney, y taban kotundan yukarı. Cami başına 3 çizim (düz taş, atlas, döşeme) + ortak ladinler: toplam 7.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { tuval } from './stadyum.js';
import { dalAtlasi, camKartGeometrisi } from './av-agac-kart.js';
import { camGeometrisi, CAM_BOY } from './av-agac.js';
import { inceEngelEkle } from './ince-engel.js';

export const MERKEZ_CAMILER = [{ id: 'merkez-camii', x: 194, z: 33.7, r: 38 }, { id: 'ulu-cami', x: -1330.5, z: 181, r: 36 }];
const EKSEN = { 'merkez-camii': [0.9636, 0.2672], 'ulu-cami': [0.985, 0.173] }; // yerel x'in (doğu) dünyadaki yönü

const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
// ---- çevre (dünya koordinatı; uydudan) ----
// Ulu Cami parseli, taş döşeli avlu, yeşil şeritler; ladinler [x, z, boy]. Merkez Camii'nin güneyindeki meydan: batısı yaya caddesi, güneyi bulvar, doğusu sokak
const PARSEL = [-1379.1, 130.8, -1331, 130.5, -1312, 130.2, -1292.6, 129.5, -1292.6, 205.5, -1322, 220, -1352, 234.5, -1374.5, 232, -1381.5, 177, -1381.5, 157.2, -1379.1, 157.2], AVLU_YESIL = [[-1379.1, 131.6, -1331.4, 131.6, -1331.4, 136.4, -1379.1, 136.4], [-1319.8, 131.6, -1293, 131.6, -1293, 136.4, -1319.8, 136.4], [-1379.1, 136.4, -1377.6, 136.4, -1377.6, 164, -1379.1, 164], [-1380.4, 178, -1371, 178, -1370, 222, -1375, 222], [-1299, 161, -1293, 161, -1293, 205, -1304, 210], [-1364, 206, -1316, 212, -1306, 211, -1294, 206, -1322, 219, -1352, 233.5, -1364, 229]];
const LADIN = [[-1375.6, 134.2, 3.1], [-1369.2, 134, 3.5], [-1362.6, 134.3, 2.9], [-1356.1, 134, 3.3], [-1349.6, 134.2, 3], [-1343.1, 134, 3.4], [-1336.4, 134.3, 3.1], [-1315.4, 134.1, 3.3], [-1309, 134.2, 3], [-1302.4, 134, 3.4], [-1296.2, 134.3, 2.8], [168.4, 54.6, 3]];
const GOLGELIK = [[-1376, 163.1], [-1366.8, 164.4], [-1361.5, 137.1], [-1374.7, 136.8]], KULUBE = [161.9, 73.4, 2.7, 2.3], MERDIVEN = [158.4, 78.6, 164.6, 81.2];
const arasi = (P, v) => { for (let i = 1; i < P.length; i++) if (v <= P[i][0] || i === P.length - 1) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + ((y - x) * (v - a)) / (b - a); } };
const MASA = [[173.4, 58.6, 0.2], [177, 59.8, 0.4], [174, 63.2, 0], [178.6, 64.4, 0.7], [171.4, 66.4, 0.3], [181.6, 58.4, 0.1]], TENTE = [[171.6, 61], [179, 61], [179, 57], [171.6, 57]]; // meydandaki masalar [x, z, açı] ve brandanın direkleri
const YAYA = [[43.53, 159.46], [55.88, 158.58], [67.71, 155.99], [77.72, 151.62], [85.33, 147.83], [92.2, 147.16], [97, 146.8]], BULVAR = [[140.97, 96.98], [149.52, 96.75], [173.42, 96.65], [181.36, 96.55], [189.23, 96.16], [199.78, 95.3], [212.88, 93.88]];
const mBati = (z) => arasi(YAYA, z) + 5.6, mGuney = (x) => arasi(BULVAR, x) - 6.45, M_DOGU = 207.8, M_BINA = [193.3, 77.7, 207.8, 87]; // meydanın kenarları; içindeki küçük bina boş kalır
const MEYDAN = [mBati(50), 50, M_DOGU, 56, M_DOGU, mGuney(M_DOGU), 193.3, mGuney(193.3), 175, mGuney(175), mBati(90), 90, mBati(85), 85, mBati(78), 78, mBati(68), 68, mBati(56), 56];
const MEYDAN_AGAC = [[171, 71.5, 5.4], [177.5, 74, 6], [184.2, 72.4, 5.7], [186.8, 60.4, 4.6], [197, 66.6, 5.1], [203, 72.4, 5.5], [173, 80.8, 6.3], [181, 82, 6.5], [188, 78.6, 5.3], [168.6, 87, 5.7], [178.4, 88.4, 5.9]];
const dunyaya = (id) => { const C = MERKEZ_CAMILER.find((q) => q.id === id), [ex, ez] = EKSEN[id]; return (u, v) => [C.x + ex * u - ez * v, C.z + ez * u + ex * v]; };
// yabani ot, kaya ve kendiliğinden ağaç konmayacak yer: avlu, meydan
export const merkezCamiBos = (x, z) => (x < -1290 ? x > -1383 && z > 130 && z < 236 && icinde(x, z, PARSEL) : x > 150 && x < 226 && z > 0 && z < 97 && (icinde(x, z, MEYDAN) || icinde(x, z, [184, 3.3, 225.8, 13.2, 211.3, 60.8, 164.4, 50.3])));

// Mahalle verisindeki iki cami tabanı çarpışmada kalır, çizimi bu modüle geçer (sahne.js 'ozel' olanı çizmez). Tabandan taşan minare ayağı, giriş kütlesi,
// kulübe ayrı 'ozel' tabandır; avlunun çimi, beton zemini ve meydanın ağaçları da buradan eklenir. mahalleVeriHazirla'dan sonra çağrılır; veri yoksa sessizce geçer.
export function merkezCamiVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.merkezCami) return 0; let n = 0;
  const bul = (x, z, kosul) => sehir.binalar.find((q) => q.p?.length >= 6 && String(q.id ?? '').startsWith('g-') && kosul(q) && icinde(x, z, q.p)), taban = (id, p) => sehir.binalar.push({ id, p: p.flat().map((v) => Math.round(v * 10) / 10), kat: 0, tarihi: 0, osm: 0, ozel: true });
  for (const C of MERKEZ_CAMILER) {
    const b = bul(C.x, C.z, (q) => (q.ek?.tur ?? q.tur) === 'cami'); if (!b) continue; b.ozel = true; n++; const Y = dunyaya(C.id), kutu = (u0, v0, u1, v1) => [Y(u0, v0), Y(u1, v0), Y(u1, v1), Y(u0, v1)];
    if (C.id === 'ulu-cami') {
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], k) => taban('ozel-ulu-minare-' + k, kutu(i * 20.6 - 2.45, j * 23 - 2.45, i * 20.6 + 2.45, j * 23 + 2.45))); taban('ozel-ulu-giris', kutu(-13.4, -24.4, 12.2, -20)); taban('ozel-ulu-portal', kutu(-4.3, -25, 4.3, -24)); taban('ozel-ulu-camli', kutu(-18.1, -24.4, -14.2, -20)); taban('ozel-ulu-dogu', kutu(18, 4.5, 23.2, 20.4)); taban('ozel-ulu-yan-dogu', kutu(18, -5.3, 22.9, 3.9)); taban('ozel-ulu-yan-bati', kutu(-23.3, -15.5, -18, -8.5));
      const g = bul(-1370.6, 152, () => true); if (g) g.ozel = true; // beyaz gölgelik bina değildir: burada çizilir
      sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !(x > -1382 && x < -1292 && z > 130.5 && z < 137.5)); (sehir.agacOlculu ??= []).push(PARSEL); (sehir.sehirZemin ??= []).push({ p: PARSEL, t: 'otopark' }, ...AVLU_YESIL.map((p) => ({ p, t: 'bahce' })));
    } else {
      taban('ozel-merkez-ek', [[-24.3, 19.6], [-17, 19.6], [-17, -8], [-19.6, -8]].map((q) => Y(...q))); { const [x, z, en, der] = KULUBE; taban('ozel-merkez-kulube', [[x - en / 2, z - der / 2], [x + en / 2, z - der / 2], [x + en / 2, z + der / 2], [x - en / 2, z + der / 2]]); const M = MERDIVEN; taban('ozel-merkez-merdiven', [[M[0], M[1]], [M[2], M[1]], [M[2], M[3]], [M[0], M[3]]]); }
      (sehir.mahalleAgac ??= []).push(...MEYDAN_AGAC.map(([x, z, boy]) => [x, z, 1, boy])); (sehir.agacOlculu ??= []).push(MEYDAN); (sehir.sehirZemin ??= []).push({ p: MEYDAN, t: 'otopark' });
    }
  }
  if (n) sehir.merkezCami = true; return n;
}

// ---- renkler ----
const TAS = '#dccdac', SOVE = '#565c64', KOYU = '#3f454d', KURSUN = '#ffffff', MIN = '#eceae4', ALTIN = '#c9a13c', SIVA = '#e9e6de', DAM = '#77756f', GRANIT = '#6f6d6a', KALD = '#a7a39a';

// ---- atlas: üstte yatayda dönen şeritler, altta tek tek hücreler (piksel; 1024 × 2048 düzeninde) ----
const AW = 1024, AH = 2048;
const SERIT = { kursun: [0, 64], yiv: [64, 64], acik: [128, 64], koyu: [192, 64], kasnak: [256, 256], mukarnas: [512, 64], korkuluk: [576, 64], camkasnak: [640, 64], dam: [704, 64] };
const HUCRE = {
  ust: [0, 768, 224, 384], alt: [224, 768, 224, 384], dar: [448, 768, 160, 320], dukkan: [608, 768, 416, 320], yildiz: [448, 1088, 64, 64], ahsap: [512, 1088, 96, 64],
  buyuk: [0, 1152, 512, 448], camli: [512, 1152, 512, 384], kapi: [608, 1536, 208, 256], tac: [816, 1536, 208, 256],
  panel: [0, 1600, 192, 448], portal: [192, 1600, 224, 448], pano: [416, 1600, 192, 192], uzun: [416, 1792, 96, 256], uzunDolu: [512, 1792, 96, 256], ahsapKapi: [608, 1792, 192, 256], bodrum: [800, 1792, 224, 256],
};
const sv = (ad, t) => { const [y, h] = SERIT[ad]; return 1 - (y + 3 + (h - 6) * (1 - t)) / AH; };
const hu = (ad, s, t) => { const [x, y, w, h] = HUCRE[ad]; return [(x + 2 + (w - 4) * s) / AW, 1 - (y + 2 + (h - 4) * (1 - t)) / AH]; };

// sivri kemer dış çizgisi: alt soldan başlayıp tepeden alt sağa (s ortada 0); yuk kemerin yükselişi
function sivri(w, h, n = 5, yuk = w * 0.62) {
  const b = w / 2, a = Math.min(yuk, h), c = Math.max(0, (a * a - b * b) / (2 * b)), r = b + c, p = [[-b, 0]], son = Math.atan2(a, c);
  if (a >= b) for (let i = 0; i <= n; i++) { const t = (son * i) / n; p.push([c - r * Math.cos(t), h - a + r * Math.sin(t)]); }
  else for (let i = 0; i <= n; i++) { const t = i / n; p.push([-b + b * t, h - a + a * Math.sin((t * Math.PI) / 2)]); }
  for (let i = p.length - 2; i >= 0; i--) p.push([-p[i][0], p[i][1]]);
  return p;
}

// ---- atlas çizimi (renk + gece ışığı) ----
function petek(g, x, y, w, h, a, kal, renk) { // altıgen kafes
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = renk; g.lineWidth = kal; const dy = a * 1.5, dx = a * Math.sqrt(3); g.beginPath();
  for (let j = -1; j * dy < h + a * 2; j++) for (let i = -1; i * dx < w + dx; i++) { const cx = x + i * dx + (j & 1 ? dx / 2 : 0), cy = y + j * dy; for (let k = 0; k < 3; k++) { const t0 = Math.PI / 2 + (k * Math.PI) / 3, t1 = t0 + Math.PI / 3; g.moveTo(cx + a * Math.cos(t0), cy + a * Math.sin(t0)); g.lineTo(cx + a * Math.cos(t1), cy + a * Math.sin(t1)); } }
  g.stroke(); g.restore();
}
function atlasYap(mobil) {
  const k = mobil ? 0.5 : 1, [c, g] = tuval(AW * k, AH * k), [ci, e] = tuval(AW * k, AH * k); g.scale(k, k); e.scale(k, k); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, AW, AH); e.fillStyle = '#000'; e.fillRect(0, 0, AW, AH);
  let t0 = 77; const r = () => { t0 = (Math.imul(t0, 1664525) + 1013904223) >>> 0; return t0 / 4294967296; };
  const serit = (ad, zemin, n, ciz) => { const [y, h] = SERIT[ad]; g.fillStyle = zemin; g.fillRect(0, y, AW, h); const w = AW / n; for (let i = 0; i < n; i++) ciz(i * w, y, w, h, i); };
  const kenet = (ad, taban, isik, golge, n) => serit(ad, taban, n, (x, y, w, h) => { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${(r() * 0.07).toFixed(3)})`; g.fillRect(x, y, w, h); g.fillStyle = golge; g.fillRect(x, y, Math.max(3, w * 0.07), h); g.fillStyle = isik; g.fillRect(x + w * 0.07, y, Math.max(2, w * 0.05), h); });
  kenet('kursun', '#4a515b', '#737c87', '#2a2f37', 8); kenet('acik', '#5f6267', '#7b7f84', '#3e4145', 16); kenet('koyu', '#45474b', '#6b6e73', '#26282b', 16); kenet('dam', '#7e8386', '#989da0', '#5e6366', 12);
  serit('yiv', '#ebe9e3', 32, (x, y, w, h) => { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, '#f6f4ef'); q.addColorStop(0.45, '#f1efe9'); q.addColorStop(0.62, '#cbc9c3'); q.addColorStop(0.85, '#dddbd5'); q.addColorStop(1, '#f6f4ef'); g.fillStyle = q; g.fillRect(x, y, w, h); });
  // ana kasnak: krem paye + dikdörtgen kafes pencere (4 göz)
  serit('kasnak', '#cdbf9f', 4, (x, y, w, h) => { g.fillStyle = '#dccfb0'; g.fillRect(x, y, w * 0.4, h); g.fillStyle = 'rgba(60,50,30,0.28)'; g.fillRect(x + w * 0.4, y, 7, h); g.fillRect(x + w - 5, y, 5, h); const X = x + w * 0.47, W = w * 0.46, Y = y + 22, H = h - 44;
    for (const [q, renk, d] of [[g, SOVE, 0], [g, '#22262c', 11], [e, '#d9a35c', 11]]) { q.fillStyle = renk; q.beginPath(); q.moveTo(X + d, Y + H - d * 0.6); q.lineTo(X + d, Y + 26 + d * 0.4); q.quadraticCurveTo(X + W / 2, Y - 16 + d * 1.6, X + W - d, Y + 26 + d * 0.4); q.lineTo(X + W - d, Y + H - d * 0.6); q.fill(); }
    petek(g, X + 11, Y + 20, W - 22, H - 27, 13, 5, '#d9d8d3'); petek(e, X + 11, Y + 20, W - 22, H - 27, 13, 5, '#000'); });
  serit('mukarnas', '#d3d0c8', 32, (x, y, w, h) => { for (let s = 0; s < 3; s++) { const yy = y + (h * s) / 3, ox = s & 1 ? w / 2 : 0; for (const o of [ox - w, ox, ox + w]) { if (o + w <= 0 || o >= w) continue; g.save(); g.beginPath(); g.rect(x, yy, w, h / 3); g.clip(); g.fillStyle = '#f4f2ec'; g.fillRect(x + o, yy, w, h / 3); g.fillStyle = '#8e8b84'; g.beginPath(); g.moveTo(x + o + w * 0.16, yy + h / 3); g.quadraticCurveTo(x + o + w * 0.2, yy + 4, x + o + w / 2, yy + 3); g.quadraticCurveTo(x + o + w * 0.8, yy + 4, x + o + w * 0.84, yy + h / 3); g.fill(); g.restore(); } } });
  serit('korkuluk', '#f1efe9', 32, (x, y, w, h) => { g.fillStyle = '#a9a7a1'; g.fillRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.62); g.fillStyle = '#f1efe9'; g.beginPath(); g.arc(x + w / 2, y + h * 0.36, w * 0.16, 0, 7); g.arc(x + w / 2, y + h * 0.66, w * 0.16, 0, 7); g.fill(); g.fillStyle = '#c4c2bb'; g.fillRect(x, y + h * 0.1, w, 2); });
  serit('camkasnak', '#1b1d20', 16, (x, y, w, h) => { g.fillStyle = '#212429'; g.fillRect(x, y, w, h); g.fillStyle = '#383c42'; g.fillRect(x, y, 5, h); g.fillRect(x, y + h * 0.12, w, 3); g.fillStyle = '#111315'; g.fillRect(x + 5, y, 4, h); e.fillStyle = 'rgba(255,206,140,0.4)'; e.fillRect(x + 12, y + h * 0.35, w - 18, h * 0.4); });
  const H = (ad) => HUCRE[ad], yol = (q, p, X, Y, W, Hh, w, h) => { q.beginPath(); p.forEach(([s, y], i) => q[i ? 'lineTo' : 'moveTo'](X + W * (0.5 + s / w), Y + Hh * (1 - y / h))); q.closePath(); };
  // kemerli pencere hücresi: söve, krem ayna, lento, kafes ya da cam. w×h metre
  const pencere = (ad, w, h, sove, { ayna = 0, cam = '#23282f', kafes = 0, bolme = 0, isik = '#d9a35c', yuk = w * 0.62 }) => { const [X, Y, W, Hh] = H(ad), px = W / w; g.fillStyle = SOVE; g.fillRect(X, Y, W, Hh); const ic = sivri(w - 2 * sove, h - 2 * sove, 8, (yuk * (w - 2 * sove)) / w).map(([s, y]) => [s, y + sove]), X0 = X + sove * px, W0 = W - 2 * sove * px;
    yol(g, ic, X, Y, W, Hh, w, h); g.fillStyle = cam; g.fill(); g.save(); g.clip(); const ust = ayna ? yuk * 0.98 : 0; e.save(); yol(e, ic, X, Y, W, Hh, w, h); e.fillStyle = isik; e.fill(); e.clip();
    if (!ayna) { const q = g.createLinearGradient(0, Y, 0, Y + Hh * 0.35); q.addColorStop(0, 'rgba(0,0,0,0.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X, Y, W, Hh); }
    if (kafes) { petek(g, X, Y, W, Hh, kafes * px, kafes * px * 0.36, '#dcdbd6'); petek(e, X, Y, W, Hh, kafes * px, kafes * px * 0.36, '#000'); }
    if (bolme) for (const q of [g, e]) { q.fillStyle = q === g ? '#6b655c' : '#000'; for (let i = 1; i < bolme; i++) q.fillRect(X0 + (W0 * i) / bolme - 3, Y, 6, Hh); q.fillRect(X, Y + Hh * 0.62, W, 7); }
    if (ayna) { const yy = ust * px * (Hh / h / px); g.fillStyle = '#d9ccad'; g.fillRect(X, Y, W, yy); g.fillStyle = 'rgba(70,55,30,0.18)'; g.fillRect(X, Y, W, yy * 0.42); g.fillStyle = KOYU; g.fillRect(X, Y + yy, W, sove * px); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(X, Y + yy + sove * px, W, 9); e.fillStyle = '#000'; e.fillRect(X, Y, W, yy + sove * px); }
    g.restore(); e.restore(); };
  pencere('ust', 1.75, 3, 0.2, { ayna: 1, kafes: 0.13 }); pencere('alt', 1.75, 3, 0.2, { ayna: 1, cam: '#2b2d30', bolme: 2 }); pencere('dar', 1.2, 2.4, 0.17, { kafes: 0.12 }); pencere('buyuk', 5.6, 5.9, 0.42, { kafes: 0.17, yuk: 3.4 });
  { const [X, Y, W, Hh] = H('camli'); g.fillStyle = '#39444d'; g.fillRect(X, Y, W, Hh); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = X + (i * W) / 6, y = Y + (j * Hh) / 3, q = g.createLinearGradient(x, y, x + W / 6, y + Hh / 3), v = 60 + r() * 50; q.addColorStop(0, `rgb(${v | 0},${(v + 14) | 0},${(v + 24) | 0})`); q.addColorStop(1, `rgb(${(v * 0.55) | 0},${(v * 0.62) | 0},${(v * 0.7) | 0})`); g.fillStyle = q; g.fillRect(x, y, W / 6, Hh / 3); if (r() < 0.6) { e.fillStyle = `rgba(255,${(210 + r() * 20) | 0},150,${(0.35 + r() * 0.6).toFixed(2)})`; e.fillRect(x + 3, y + 3, W / 6 - 6, Hh / 3 - 6); } } g.fillStyle = '#23272b'; for (let i = 0; i <= 6; i++) g.fillRect(X + (i * W) / 6 - 3, Y, 6, Hh); for (let j = 0; j <= 3; j++) g.fillRect(X, Y + (j * Hh) / 3 - 3, W, 6); }
  // dükkân camı: yazısız; altta parapet, ortada kapı, içeride raf lekeleri
  { const [X, Y, W, Hh] = H('dukkan'); g.fillStyle = '#26292c'; g.fillRect(X, Y, W, Hh); const goz = [[0.02, 0.36], [0.38, 0.6], [0.62, 0.98]]; goz.forEach(([a, b], i) => { const x = X + a * W, w = (b - a) * W, y = Y + Hh * 0.05, h = Hh * (i === 1 ? 0.95 : 0.83), q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#5d5a52'); q.addColorStop(1, '#2d2f31'); g.fillStyle = q; g.fillRect(x, y, w, h); { const u = e.createLinearGradient(0, y, 0, y + h); u.addColorStop(0, '#ffdca0'); u.addColorStop(1, '#94703c'); e.fillStyle = u; e.fillRect(x, y, w, h); }
      if (i !== 1) for (let s = 0; s < 4; s++) for (let d = 0; d < 7; d++) { const xx = x + 6 + (d * (w - 12)) / 7, hh = 14 + r() * 26, yy = y + ((s + 1) * h) / 4.2 - hh; g.fillStyle = ['#7a6a5c', '#5f6a70', '#857d69', '#66705f', '#74625f', '#8d877b'][(r() * 6) | 0]; g.globalAlpha = 0.5; g.fillRect(xx, yy, (w - 12) / 7 - 4, hh); g.globalAlpha = 1; e.fillStyle = 'rgba(70,40,10,0.3)'; e.fillRect(xx, yy, (w - 12) / 7 - 4, hh); }
      else { g.fillStyle = '#9b9d9e'; g.fillRect(x + w * 0.84, y + h * 0.42, 5, h * 0.16); } g.fillStyle = 'rgba(200,215,225,0.10)'; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.7, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.fill(); }); g.fillStyle = '#3d4145'; for (const [a, b] of [[0.02, 0.36], [0.62, 0.98]]) g.fillRect(X + a * W, Y + Hh * 0.88, (b - a) * W, Hh * 0.12); }
  // sekiz köşeli yıldız süsü (altın)
  { const [X, Y, W, Hh] = H('yildiz'); g.fillStyle = '#d6c8a7'; g.fillRect(X, Y, W, Hh); g.strokeStyle = '#a07a22'; g.lineWidth = 3; for (const d of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i <= 4; i++) g[i ? 'lineTo' : 'moveTo'](X + W / 2 + Math.cos(d + (i * Math.PI) / 2) * W * 0.45, Y + Hh / 2 + Math.sin(d + (i * Math.PI) / 2) * Hh * 0.45); g.stroke(); } g.beginPath(); g.arc(X + W / 2, Y + Hh / 2, W * 0.2, 0, 7); g.stroke(); g.fillStyle = '#c39a35'; g.beginPath(); g.arc(X + W / 2, Y + Hh / 2, W * 0.09, 0, 7); g.fill(); }
  const ahsap = (X, Y, W, Hh, renk) => { g.fillStyle = renk; g.fillRect(X, Y, W, Hh); for (let i = 0; i < W / 5; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,170'},${(r() * 0.12).toFixed(3)})`; g.fillRect(X + r() * W, Y, 1 + r() * 2, Hh); } };
  ahsap(...H('ahsap'), '#6d4327');
  const kapi = (ad, renk, kasa) => { const [X, Y, W, Hh] = H(ad); g.fillStyle = kasa; g.fillRect(X, Y, W, Hh); const m = W * 0.07; ahsap(X + m, Y + m, W - 2 * m, Hh - m, renk); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(X + W / 2 - 2, Y + m, 4, Hh); for (const x of [X + m * 1.8, X + W / 2 + m * 0.8]) for (const [a, b] of [[0.1, 0.36], [0.42, 0.62], [0.68, 0.94]]) { const w = W / 2 - m * 2.6; g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, Y + a * Hh, w, (b - a) * Hh); g.fillStyle = 'rgba(255,215,160,0.14)'; g.fillRect(x + 4, Y + a * Hh + 4, w - 4, (b - a) * Hh - 4); } };
  kapi('kapi', '#5a3a26', SOVE); kapi('ahsapKapi', '#6b3b28', '#e6d6b4');
  { const [X, Y, W, Hh] = H('tac'); g.fillStyle = '#e4ddcb'; g.fillRect(X, Y, W, Hh); g.strokeStyle = '#b9a87f'; g.lineWidth = 3; for (const d of [8, 18]) g.strokeRect(X + d, Y + d, W - 2 * d, Hh); g.fillStyle = '#cfc3a4'; for (let s = 0; s < 6; s++) for (let i = 0; i < 9 - s; i++) { g.beginPath(); g.arc(X + W / 2 + (i - (8 - s) / 2) * 16, Y + 122 - s * 14, 7, Math.PI, 0); g.fill(); } ahsap(X + 46, Y + 126, W - 92, Hh - 126, '#50331f'); g.fillStyle = '#1c120a'; g.fillRect(X + W / 2 - 2, Y + 126, 4, Hh); }
  // Ulu Cami: kafesli taş pano, portal camı, kare süs panosu, yay altı pencereler
  const KREM = '#f3e0c4', KAHVE = '#7a5746', cizgi = (X, Y, W, Hh, m, kal = 4, renk = KAHVE) => { g.strokeStyle = renk; g.lineWidth = kal; g.strokeRect(X + m, Y + m, W - 2 * m, Hh - 2 * m); };
  { const [X, Y, W, Hh] = H('panel'); g.fillStyle = KREM; g.fillRect(X, Y, W, Hh); cizgi(X, Y, W, Hh, 8); g.fillStyle = '#a08f74'; g.fillRect(X + 30, Y + 30, W - 60, Hh - 60); petek(g, X + 30, Y + 30, W - 60, Hh - 60, 16, 9, '#f6eedd'); e.fillStyle = 'rgba(255,214,150,0.6)'; e.fillRect(X + 30, Y + 30, W - 60, Hh - 60); petek(e, X + 30, Y + 30, W - 60, Hh - 60, 16, 9, '#000'); }
  { const [X, Y, W, Hh] = H('portal'); const q = g.createLinearGradient(0, Y, 0, Y + Hh); q.addColorStop(0, '#33241f'); q.addColorStop(1, '#4a2f27'); g.fillStyle = q; g.fillRect(X, Y, W, Hh); g.fillStyle = '#1c1311'; g.fillRect(X + W / 2 - 3, Y, 6, Hh); g.fillStyle = '#6a4436'; for (const x of [X, X + W / 2 + 3]) for (const [a, b] of [[0.02, 0.3], [0.32, 0.6], [0.62, 0.98]]) { g.fillRect(x + 12, Y + a * Hh, W / 2 - 27, (b - a) * Hh); g.fillStyle = '#2b2422'; g.fillRect(x + 19, Y + a * Hh + 7, W / 2 - 41, (b - a) * Hh - 14); g.fillStyle = '#6a4436'; e.fillStyle = 'rgba(255,205,130,0.7)'; e.fillRect(x + 19, Y + a * Hh + 7, W / 2 - 41, (b - a) * Hh - 14); } }
  { const [X, Y, W, Hh] = H('pano'); g.fillStyle = KREM; g.fillRect(X, Y, W, Hh); cizgi(X, Y, W, Hh, 7, 6, '#a98672'); cizgi(X, Y, W, Hh, 24, 5); cizgi(X + W * 0.35, Y + Hh * 0.35, W * 0.3, Hh * 0.3, 0, 5); cizgi(X + W * 0.39, Y + Hh * 0.39, W * 0.22, Hh * 0.22, 0, 3); }
  { const [X, Y, W, Hh] = H('uzun'); g.fillStyle = KREM; g.fillRect(X, Y, W, Hh); g.fillStyle = '#4b443f'; g.fillRect(X + 12, Y + 12, W - 24, Hh - 24); petek(g, X + 12, Y + 12, W - 24, Hh - 24, 10, 5, '#a59c8c'); cizgi(X, Y, W, Hh, 9, 5); e.fillStyle = 'rgba(255,210,145,0.8)'; e.fillRect(X + 12, Y + 12, W - 24, Hh - 24); petek(e, X + 12, Y + 12, W - 24, Hh - 24, 10, 5, '#000'); }
  { const [X, Y, W, Hh] = H('uzunDolu'); g.fillStyle = KREM; g.fillRect(X, Y, W, Hh); cizgi(X, Y, W, Hh, 12, 4); }
  { const [X, Y, W, Hh] = H('bodrum'); g.fillStyle = SOVE; g.fillRect(X, Y, W, Hh); g.fillStyle = '#2a2e33'; g.fillRect(X + 22, Y + 22, W - 44, Hh - 44); e.fillStyle = 'rgba(255,214,150,0.6)'; e.fillRect(X + 22, Y + 22, W - 44, Hh - 44); for (const q of [g, e]) { q.fillStyle = q === g ? '#7a7f84' : '#000'; for (let i = 1; i < 7; i++) q.fillRect(X + 22 + (i * (W - 44)) / 7 - 3, Y + 22, 6, Hh - 44); q.fillRect(X + 22, Y + Hh / 2 - 3, W - 44, 6); } }
  const d = (cc) => { const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = mobil ? 2 : 8; return t; };
  return [d(c), d(ci)];
}
// kesme taş kaplama: 4 m'lik döşeme, sıra 0,5 m; açık gri, köşe rengiyle çarpılır
function tasDoku(mobil) {
  const N = mobil ? 256 : 512, [c, g] = tuval(N); let t0 = 9; const r = () => { t0 = (Math.imul(t0, 1664525) + 1013904223) >>> 0; return t0 / 4294967296; };
  for (let j = 0; j < 8; j++) { let x = j ? -(r() * N) / 4 : 0; const h = N / 8, son = x + N; while (x < son - 1) { let w = N * (0.18 + r() * 0.14); if (son - x - w < N * 0.12) w = son - x; const v = j || x ? 230 + r() * 20 : 247, s = j || x ? r() * 7 : 2; g.fillStyle = `rgb(${v | 0},${(v - s * 0.5) | 0},${(v - s * 1.4) | 0})`; for (const o of [0, N, -N]) { g.fillRect(x + o, j * h, w, h); } g.fillStyle = 'rgba(95,85,65,0.33)'; for (const o of [0, N, -N]) g.fillRect(x + o, j * h, N / 340, h); x += w; } g.fillStyle = 'rgba(95,85,65,0.30)'; g.fillRect(0, j * h, N, N / 340); }
  const im = g.getImageData(0, 0, N, N); for (let i = 0; i < N * N; i++) { const o = (r() - 0.5) * 9; for (let q = 0; q < 3; q++) im.data[i * 4 + q] += o; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = mobil ? 2 : 8; return t;
}

// ---- ağ kurucu: köşe renkli, UV'li; düz yüz ya da verilen köşe normaliyle yumuşak ----
const _c = new THREE.Color(), DOSE = 4, TASLI = new Set([TAS, GRANIT, KALD, DAM]), DUZ = [0.08, 0.94]; // sıva ve metal: dokunun derzsiz ilk taşı
class Ag {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; }
  kose(v, n, uv) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(_c.r, _c.g, _c.b); this.u.push(uv[0], uv[1]); return this.k++; }
  // çokgen yelpazesi (dışbükey); dis: yaklaşık dışarı yönü; uv verilmezse taş döşemesi
  yelpaze(q, renk, dis, uv = null) {
    let n = [0, 0, 0]; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    const L = Math.hypot(...n); if (L < 1e-7) return; n = n.map((v) => v / L); const ters = n[0] * dis[0] + n[1] * dis[1] + n[2] * dis[2] < 0; if (ters) n = n.map((v) => -v); _c.set(renk);
    const yat = Math.abs(n[1]) > 0.7, k = this.k; q.forEach((v, i) => this.kose(v, n, uv ? uv[i] : !TASLI.has(renk) ? DUZ : [(yat ? v[0] : v[0] * n[2] - v[2] * n[0]) / DOSE, (yat ? v[2] : v[1]) / DOSE]));
    for (let i = 1; i < q.length - 1; i++) this.i.push(k, ters ? k + i + 1 : k + i, ters ? k + i : k + i + 1);
  }
  // ızgara: P(i,j) → [konum, normal, uv]; normal dışarı bakar
  izgara(ni, nj, renk, P) {
    _c.set(renk); const k = this.k; let ters = null; for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) this.kose(...P(i, j));
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = k + j * (ni + 1) + i, b = a + 1, c = a + ni + 2, d = a + ni + 1; if (ters === null || j === 0) { const v = (q) => [this.p[q * 3], this.p[q * 3 + 1], this.p[q * 3 + 2]], A = v(a), B = v(b), C = v(c), D = v(d), e = C.map((x, q) => x - A[q]), f = D.map((x, q) => x - B[q]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const s = N[0] * this.n[a * 3] + N[1] * this.n[a * 3 + 1] + N[2] * this.n[a * 3 + 2]; if (Math.abs(s) > 1e-9) ters = s < 0; } this.i.push(...(ters ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); }
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (d, n) => new THREE.BufferAttribute(new Float32Array(d), n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.u, 2));
    g.setIndex(new THREE.BufferAttribute(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const UST = [0, 1, 0], ALT = [0, -1, 0];

function kurucu(mobil) {
  const T = new Ag(), A = new Ag(), Z = new Ag(), DON = mobil ? 0.5 : 1;                        // T: taş/düz renk, A: atlas
  const dl = (n) => Math.max(4, Math.round(n * DON));
  // yüz çerçevesi: p'den q'ya giderken dışarısı solda değil sağda kalan taraf (güney duvarı batıdan doğuya, doğu duvarı güneyden kuzeye)
  const yuz = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-d[1], d[0]], F = (s, y, o = 0) => [p[0] + d[0] * s + n[0] * o, y, p[1] + d[1] * s + n[1] * o]; F.L = L; F.n = [n[0], 0, n[1]]; F.d = [d[0], 0, d[1]]; return F; };
  const yuzNokta = (cx, cz, R, a) => { const n = [Math.cos(a), Math.sin(a)], d = [n[1], -n[0]], p = [cx + n[0] * R, cz + n[1] * R]; const F = (s, y, o = 0) => [p[0] + d[0] * s + n[0] * o, y, p[1] + d[1] * s + n[1] * o]; F.n = [n[0], 0, n[1]]; F.d = [d[0], 0, d[1]]; return F; };
  const B = {
    T, A, Z, yuz, yuzNokta, dl,
    // araziye serilen döşeme: P(s, t) → yerel [x, z]; ns × nt göz
    doseme(P, ns, nt, yer, renk, y = 0.05) { const N = []; for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const [x, z] = P(i / ns, j / nt); N.push([x, yer(x, z) + y, z]); } for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const k = j * (ns + 1) + i; Z.yelpaze([N[k], N[k + 1], N[k + ns + 2], N[k + ns + 1]], renk, UST); } },
    dosemeDort(q, ns, nt, yer, renk, y) { const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; B.doseme((s, t) => L(L(q[0], q[1], s), L(q[3], q[2], s), t), ns, nt, yer, renk, y); },
    // araziyi izleyen alçak bordür
    bordur(p, q, yer, renk = '#b5b0a5', h = 0.16, en = 0.18) { const F = yuz(p, q), m = Math.max(1, Math.round(F.L / (mobil ? 16 : 8))); for (let k = 0; k < m; k++) { const v = (s, o, d) => { const c = F(s, 0, o); c[1] = yer(c[0], c[2]) + d; return c; }, a = (F.L * k) / m, b = (F.L * (k + 1)) / m; T.yelpaze([v(a, 0, h), v(b, 0, h), v(b, en, h), v(a, en, h)], renk, UST); T.yelpaze([v(a, en, -0.1), v(b, en, -0.1), v(b, en, h), v(a, en, h)], renk, F.n); T.yelpaze([v(a, 0, -0.1), v(b, 0, -0.1), v(b, 0, h), v(a, 0, h)], renk, F.n.map((c) => -c)); } },
    direk(x, z, y0, y1, g, renk) { const F = yuz([x - g, z + g], [x + g, z + g]); B.kutu(F, 0, 2 * g, y0, y1, 0, 0, renk, { ustsuz: true }); for (const G of [yuz([x + g, z + g], [x + g, z - g]), yuz([x + g, z - g], [x - g, z - g]), yuz([x - g, z - g], [x - g, z + g])]) B.levha(G, 0, 2 * g, y0, y1, 0, renk); },
    cubuk(p, q, g, renk) { const F = yuz([p[0], p[2]], [q[0], q[2]]), L = F.L, v = (s, y, o) => { const c = F(s, 0, o); c[1] = p[1] + ((q[1] - p[1]) * s) / L + y; return c; }; for (const o of [-g, g]) T.yelpaze([v(0, -g, o), v(L, -g, o), v(L, g, o), v(0, g, o)], renk, F.n.map((c) => c * o)); T.yelpaze([v(0, g, -g), v(L, g, -g), v(L, g, g), v(0, g, g)], renk, UST); },
    cali(x, z, r, h, y, renk) { B.donel(x, z, mobil ? [[r * 0.8, y - 0.1], [r, y + h * 0.5], [r * 0.2, y + h]] : [[r * 0.55, y - 0.1], [r, y + h * 0.35], [r * 0.82, y + h * 0.76], [r * 0.1, y + h]], mobil ? 5 : 7, renk); },
    levha(F, s0, s1, y0, y1, o, renk) { T.yelpaze([F(s0, y0, o), F(s1, y0, o), F(s1, y1, o), F(s0, y1, o)], renk, F.n); },
    resim(F, s0, s1, y0, y1, o, ad, y2 = y1) { const v = (y) => (y - y0) / (Math.max(y1, y2) - y0); A.yelpaze([F(s0, y0, o), F(s1, y0, o), F(s1, y2, o), F(s0, y1, o)], '#ffffff', F.n, [hu(ad, 0, 0), hu(ad, 1, 0), hu(ad, 1, v(y2)), hu(ad, 0, v(y1))]); },
    // yüzden taşan kutu (arka yüzü yok)
    kutu(F, s0, s1, y0, y1, o0, o1, renk, { ustsuz = false, altli = false, o2 = o1 } = {}) {
      const p = (s, y, o) => F(s, y, o), g = [-F.d[0], 0, -F.d[2]]; T.yelpaze([p(s0, y0, o1), p(s1, y0, o1), p(s1, y1, o2), p(s0, y1, o2)], renk, F.n); T.yelpaze([p(s0, y0, o0), p(s0, y0, o1), p(s0, y1, o2), p(s0, y1, o0)], renk, g); T.yelpaze([p(s1, y0, o0), p(s1, y0, o1), p(s1, y1, o2), p(s1, y1, o0)], renk, F.d);
      if (!ustsuz) T.yelpaze([p(s0, y1, o0), p(s1, y1, o0), p(s1, y1, o2), p(s0, y1, o2)], renk, UST); if (altli) T.yelpaze([p(s0, y0, o0), p(s1, y0, o0), p(s1, y0, o1), p(s0, y0, o1)], renk, ALT);
    },
    duvarlar(P, y0, y1, renk, kapak = null) { P.forEach((p, i) => { const q = P[(i + 1) % P.length], F = yuz(p, q); B.levha(F, 0, F.L, y0, y1, 0, renk); }); if (kapak) T.yelpaze(P.map(([x, z]) => [x, y1, z]), kapak, UST); },
    // çokgenin çevresinde ince silme (dışa e, kalınlık h; üst yüzü y)
    silme(P, y, e, h, renk, kapali = true) {
      const n = P.length, N = P.map((p, i) => yuz(p, P[(i + 1) % n]).n), dis = P.map((p, i) => { const a = kapali || i > 0 ? N[(i + n - 1) % n] : N[i], b = kapali || i < n - 1 ? N[i] : N[i - 1], k = 1 + a[0] * b[0] + a[2] * b[2]; return [p[0] + ((a[0] + b[0]) * e) / k, p[1] + ((a[2] + b[2]) * e) / k]; });
      for (let i = 0; i < (kapali ? n : n - 1); i++) { const j = (i + 1) % n, a = P[i], b = P[j], c = dis[j], d = dis[i], v = (q, yy) => [q[0], yy, q[1]]; T.yelpaze([v(d, y - h), v(c, y - h), v(c, y), v(d, y)], renk, N[i]); T.yelpaze([v(a, y), v(b, y), v(c, y), v(d, y)], renk, UST); T.yelpaze([v(a, y - h), v(b, y - h), v(c, y - h), v(d, y - h)], renk, ALT); }
    },
    // kemerli pencere: masaüstünde sövesi taşar ve camı içeride kalır; telefonda tek levha
    pencere(F, s, y, w, h, ad, { cik = 0.1, sove = 0.2, renk = SOVE, yuk = w * 0.62 } = {}) {
      const n = mobil ? 3 : 5, D = sivri(w, h, n, yuk), uv = (p) => hu(ad, 0.5 + p[0] / w, p[1] / h), v = (p, o) => F(s + p[0], y + p[1], o);
      if (mobil) { A.yelpaze(D.map((p) => v(p, 0.05)), '#ffffff', F.n, D.map(uv)); return; }
      const I = sivri(w - 2 * sove, h - 2 * sove, n, (yuk * (w - 2 * sove)) / w).map(([a, b]) => [a, b + sove]); A.yelpaze(I.map((p) => v(p, 0.02)), '#ffffff', F.n, I.map(uv));
      for (let i = 0; i < D.length; i++) { const j = (i + 1) % D.length, m = [(D[i][0] + D[j][0]) / 2, (D[i][1] + D[j][1]) / 2 - h * 0.45], yon = [F.d[0] * m[0], m[1], F.d[2] * m[0]]; T.yelpaze([v(D[i], cik), v(D[j], cik), v(I[j], cik), v(I[i], cik)], renk, F.n); T.yelpaze([v(D[i], 0), v(D[j], 0), v(D[j], cik), v(D[i], cik)], renk, yon); T.yelpaze([v(I[i], 0.02), v(I[j], 0.02), v(I[j], cik), v(I[i], cik)], renk, yon.map((q) => -q)); }
    },
    // kemer çerçevesi (yalnız halka): kör kemer ve açıklık çevresi
    kemer(F, s, y, w, h, kal, cik, renk, yuk = w * 0.62) {
      const n = mobil ? 5 : 9, D = sivri(w + 2 * kal, h + kal, n, yuk + kal * 0.9), I = sivri(w, h, n, yuk), v = (p, o) => F(s + p[0], y + p[1], o); for (let i = 0; i < D.length - 1; i++) { const m = [(D[i][0] + D[i + 1][0]) / 2, (D[i][1] + D[i + 1][1]) / 2 - h * 0.4], yon = [F.d[0] * m[0], Math.max(0, m[1]), F.d[2] * m[0]]; T.yelpaze([v(D[i], cik), v(D[i + 1], cik), v(I[i + 1], cik), v(I[i], cik)], renk, F.n); T.yelpaze([v(D[i], 0), v(D[i + 1], 0), v(D[i + 1], cik), v(D[i], cik)], renk, yon); T.yelpaze([v(I[i], 0), v(I[i + 1], 0), v(I[i + 1], cik), v(I[i], cik)], renk, yon.map((q) => -q)); }
    },
    // içinde kemerli açıklık olan duvar gözü (s0..s1, y0..y1); açıklığın kalınlığı içeri doğru
    kemerliGoz(F, s0, s1, y0, y1, w, h, derin, renk, icRenk = renk, yuk = w * 0.62) {
      const m = (s0 + s1) / 2, I = sivri(w, h, mobil ? 5 : 9, yuk).map(([a, b]) => [m + a, y0 + b]); B.levha(F, s0, m - w / 2, y0, y1, 0, renk); B.levha(F, m + w / 2, s1, y0, y1, 0, renk);
      for (let i = 0; i < I.length - 1; i++) { const a = I[i], b = I[i + 1]; if (b[0] - a[0] > 1e-4) T.yelpaze([F(a[0], a[1]), F(b[0], b[1]), F(b[0], y1), F(a[0], y1)], renk, F.n); const o = [(a[0] + b[0]) / 2 - m, (a[1] + b[1]) / 2 - y0 - h * 0.45]; T.yelpaze([F(a[0], a[1], 0), F(b[0], b[1], 0), F(b[0], b[1], -derin), F(a[0], a[1], -derin)], icRenk, [-F.d[0] * o[0], -o[1], -F.d[2] * o[0]]); }
    },
    // dönel yüzey: profil [[r, y], …]; serit verilirse atlasın o şeridi (tekrar: tam turda kaç kez)
    donel(cx, cz, P, n, renk, { a0 = 0, a1 = 2 * Math.PI, serit = null, tekrar = 1, duz = false } = {}) {
      const hedef = serit ? A : T, W = [0]; for (let j = 1; j < P.length; j++) W.push(W[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1])); const Rm = Math.max(...P.map((p) => p[0]));
      const nr = P.map((p, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1; return [dy / L, -dr / L]; });
      const uv = (t, j) => (serit ? [t * tekrar, sv(serit, W.at(-1) ? W[j] / W.at(-1) : 0)] : !TASLI.has(renk) ? DUZ : [(t * (a1 - a0) * Rm) / DOSE, P[j][1] / DOSE]);
      if (duz) { for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) { const t0 = i / n, t1 = (i + 1) / n, v = (t, q) => { const a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * P[q][0], P[q][1], cz + Math.sin(a) * P[q][0]]; }, am = a0 + ((a1 - a0) * (i + 0.5)) / n, N = nr[j]; const dr = P[j + 1][0] - P[j][0], dy = P[j + 1][1] - P[j][1]; hedef.yelpaze([v(t0, j), v(t1, j), v(t1, j + 1), v(t0, j + 1)], renk, [Math.cos(am) * dy, -dr, Math.sin(am) * dy], [uv(t0, j), uv(t1, j), uv(t1, j + 1), uv(t0, j + 1)]); void N; } return; }
      hedef.izgara(n, P.length - 1, renk, (i, j) => { const t = i / n, a = a0 + (a1 - a0) * t, c = Math.cos(a), s = Math.sin(a); return [[cx + c * P[j][0], P[j][1], cz + s * P[j][0]], [c * nr[j][0], nr[j][1], s * nr[j][0]], uv(t, j)]; });
    },
    // küre kapağı kubbe: taban yarıçapı R, yükseklik h; dilim: tam turdaki kurşun dilim sayısı
    kubbe(cx, cz, R, y, h, n, m, dilim, { serit = 'kursun', birim = 8, a0 = 0, a1 = 2 * Math.PI, renk = KURSUN } = {}) {
      const ro = (R * R + h * h) / (2 * h), yc = y + h - ro, t0 = Math.asin(Math.max(-1, Math.min(1, (y - yc) / ro))), P = []; for (let j = 0; j <= m; j++) { const t = t0 + ((Math.PI / 2 - t0) * j) / m; P.push([Math.max(0.01, ro * Math.cos(t)), yc + ro * Math.sin(t)]); } B.donel(cx, cz, P, n, renk, { a0, a1, serit, tekrar: Math.max(1, Math.round((dilim * (a1 - a0)) / (2 * Math.PI))) / birim });
    },
    alem(cx, cz, y, s, renk = ALTIN) { const P = [[0.16, 0], [0.09, 0.12], [0.26, 0.36], [0.09, 0.6], [0.2, 0.8], [0.07, 1], [0.14, 1.15], [0.05, 1.3], [0.03, 1.75], [0.01, 2]].map(([a, b]) => [a * s, y + b * s]); B.donel(cx, cz, mobil ? P.filter((_, i) => i % 2 === 0 || i === 9) : P, mobil ? 4 : 8, renk); if (!mobil) { const n = 8; for (let i = 0; i < n; i++) { const q = (t, r) => { const a = -Math.PI * 1.32 + (Math.PI * 1.64 * t) / n; return [cx + Math.cos(a) * r * s, y + (2.05 - Math.sin(a + Math.PI) * r * 1) * s, cz]; }, k = (t) => 0.2 - 0.09 * Math.sin((Math.PI * t) / n); const Q = [q(i, 0.2), q(i + 1, 0.2), q(i + 1, k(i + 1)), q(i, k(i))]; T.yelpaze(Q, renk, [0, 0, 1]); T.yelpaze(Q, renk, [0, 0, -1]); } } },
    // dikdörtgenden daireye geçiş (minare pabucu)
    pabuc(kutu, y0, cx, cz, R, y1, renk) { const n = 16, [x0, z0, x1, z1] = kutu, alt = [], ust = []; for (let i = 0; i < n; i++) { const a = -Math.PI * 0.75 + (i * 2 * Math.PI) / n, k = Math.floor(i / 4), t = (i % 4) / 4; alt.push([[x0 + (x1 - x0) * t, y0, z0], [x1, y0, z0 + (z1 - z0) * t], [x1 - (x1 - x0) * t, y0, z1], [x0, y0, z1 - (z1 - z0) * t]][k]); ust.push([cx + Math.cos(a) * R, y1, cz + Math.sin(a) * R]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = -Math.PI * 0.75 + ((i + 0.5) * 2 * Math.PI) / n; T.yelpaze([alt[i], alt[j], ust[j], ust[i]], renk, [Math.cos(a), 0.4, Math.sin(a)]); } },
    // araziyi izleyen kaldırım ve temel: tabanın çevresinde en metre
    kaldirim(P, en, yer, renk) {
      const n = P.length; for (let i = 0; i < n; i++) { const F = yuz(P[i], P[(i + 1) % n]), a = F.L, m = Math.max(1, Math.ceil(a / (mobil ? 12 : 6))); for (let k = 0; k < m; k++) { const s0 = k ? (a * k) / m : -en, s1 = k === m - 1 ? a + en : (a * (k + 1)) / m, v = (s, o, d) => { const q = F(s, 0, o); q[1] = yer(q[0], q[2]) + d; return q; }; T.yelpaze([v(s0, 0, 0.15), v(s1, 0, 0.15), v(s1, en, 0.13), v(s0, en, 0.13)], renk, UST); T.yelpaze([v(s0, en, -0.5), v(s1, en, -0.5), v(s1, en, 0.13), v(s0, en, 0.13)], renk, F.n); } }
    },
  };
  return B;
}

// ================= Yeni Merkez Camii =================
// Salon ortası (0,0). Kademeler: alt gövde y 12,7 · haç kollar 18,4 · yarım kubbe 25,7 · küp 26,6 · kasnak 29,6 · kubbe 36,7 · minare 66,5 m.
function merkezCamii(B, yer, mobil) {
  const { T, yuz, yuzNokta, dl } = B, DIP = -2.6, BU = 17.2, BV = 20.2, Y1 = 12.7, Y2 = 18.4, PI = Math.PI;
  const kutuP = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; // güney kenarından başlar, batı → doğu
  const kulecik = (x, z, y, s = 1) => { const a = 0.78 * s, k = kutuP(x - a, z - a, x + a, z + a); B.duvarlar(k, y - 0.1, y + 0.5 * s, KOYU); B.duvarlar(kutuP(x - a * 0.9, z - a * 0.9, x + a * 0.9, z + a * 0.9), y + 0.4 * s, y + 1.4 * s, TAS); B.silme(kutuP(x - a * 0.9, z - a * 0.9, x + a * 0.9, z + a * 0.9), y + 1.45 * s, 0.16, 0.14, KOYU); B.donel(x, z, [[a * 1.25, y + 1.42 * s], [a * 0.8, y + 1.75 * s], [a * 0.22, y + 2.05 * s], [0.02, y + 2.2 * s]], mobil ? 6 : 10, KOYU); B.alem(x, z, y + 2.05 * s, 0.42 * s); };

  // ---- alt gövde ----
  const GOVDE = kutuP(-BU, -BV, BU, BV), [G, D, K, W] = GOVDE.map((p, i) => yuz(p, GOVDE[(i + 1) % 4])); B.duvarlar(GOVDE, DIP, Y1, TAS, DAM); B.silme(GOVDE, Y1 + 0.14, 0.42, 0.3, KOYU);
  B.duvarlar(kutuP(-BU - 0.12, -BV - 0.12, BU + 0.12, BV + 0.12), DIP, 1, GRANIT); B.silme(GOVDE, 1.02, 0.14, 0.1, GRANIT);
  const kosebent = (F, s) => B.kutu(F, s - 0.24, s + 0.24, 1, Y1 - 0.1, 0, 0.09, SOVE); for (const F of [G, D, W]) for (const s of [0.24, F.L - 0.24]) kosebent(F, s);
  // güney yüz: tek + üçlü pencere iki sırada, ortada mihrap çıkması (u = s − BU)
  const sira = (F, s) => { B.pencere(F, s, 9.05, 1.75, 3, 'ust'); B.pencere(F, s, 5, 1.75, 3, 'alt'); if (!mobil) B.resim(F, s - 0.7, s + 0.7, 1.7, 3.1, 0.03, 'bodrum'); };
  for (const u of [-14.6, -11.2, -9.05, -6.9, 6.9, 9.05, 11.2, 14.6]) sira(G, u + BU);
  { const C = [[-5.75, BV], [-4.5, BV + 2.35], [4.5, BV + 2.35], [5.75, BV]]; for (let i = 0; i < 3; i++) { const F = yuz(C[i], C[i + 1]); B.levha(F, 0, F.L, DIP, Y1, 0, TAS); B.kutu(F, -0.02, F.L + 0.02, DIP, 1, 0, 0.12, GRANIT); for (const s of [0.2, F.L - 0.2]) B.kutu(F, s - 0.2, s + 0.2, 1, Y1 - 0.1, 0, 0.09, SOVE); if (i === 1) for (const s of [2, 4.5, 7]) { B.pencere(F, s, 9, 1.35, 3, 'dar', { sove: 0.18 }); B.pencere(F, s, 5, 1.5, 3, 'alt', { sove: 0.18 }); } else { B.pencere(F, F.L / 2, 9, 1.6, 3, 'ust', { sove: 0.18 }); B.pencere(F, F.L / 2, 5, 1.6, 3, 'alt', { sove: 0.18 }); } } T.yelpaze(C.map(([x, z]) => [x, Y1 + 0.01, z]), DAM, UST); B.silme(C, Y1 + 0.15, 0.42, 0.3, KOYU, false); }
  // doğu yüzü (tahmin: güneyin düzeni) ve batı yüzünün eklentinin üstünde kalan pencereleri
  for (const s of [3, 6.2, 8.4, 10.6, 15.4, 18, 20.2, 22.4, 25, 29.8, 32, 34.2, 37.4]) B.pencere(D, s, 9.35, 1.55, 2.75, 'ust');
  for (const s of [12.2, 15, 17.8, 20.6, 23.4, 26.2, 29]) B.pencere(W, s, 9.55, 1.45, 2.5, 'ust', { sove: 0.18 });

  // ---- haç biçimli orta kademe ----
  const KU = 16.2, KZ = 11.8, GU = 6.8, GZ = 16.6, HAC = [[-KU, KZ], [-GU, KZ], [-GU, GZ], [GU, GZ], [GU, KZ], [KU, KZ], [KU, -KZ], [GU, -KZ], [GU, -GZ], [-GU, -GZ], [-GU, -KZ], [-KU, -KZ]]; B.duvarlar(HAC, Y1, Y2, TAS); T.yelpaze(kutuP(-KU, -KZ, KU, KZ).map(([x, z]) => [x, Y2, z]), DAM, UST); T.yelpaze(kutuP(-GU, -GZ, GU, GZ).map(([x, z]) => [x, Y2 + 0.01, z]), DAM, UST); B.silme(HAC, Y2 + 0.12, 0.34, 0.24, KOYU);
  // batı ve doğu yüzü: iki büyük kör kemer, içlerinde üçer sivri pencere; aralarında koyu payeler ve kuleler
  for (const [F, x] of [[yuz([-KU, -KZ], [-KU, KZ]), -KU], [yuz([KU, KZ], [KU, -KZ]), KU]]) {
    for (const s of [6, 17.6]) { B.kemer(F, s, Y1 + 0.1, 8.4, 4.7, 0.42, 0.2, SOVE, 4.6); for (const [d, h] of [[-2.35, 2.7], [0, 3.7], [2.35, 2.7]]) B.pencere(F, s + d, Y1 + 0.35, 1.2, h, 'dar', { sove: 0.17 }); }
    for (const s of [0.55, F.L / 2, F.L - 0.55]) { B.kutu(F, s - 0.55, s + 0.55, Y1, Y2 + 0.2, 0, 0.42, KOYU); const q = F(s, 0, -0.3); kulecik(q[0], q[2], Y2 + 0.2); } void x;
  }
  for (const [F] of [[yuz([-GU, GZ], [GU, GZ])], [yuz([GU, -GZ], [-GU, -GZ])]]) for (const s of [0.5, F.L - 0.5]) { B.kutu(F, s - 0.5, s + 0.5, Y1, Y2 + 0.2, 0, 0.4, KOYU); const q = F(s, 0, -0.3); kulecik(q[0], q[2], Y2 + 0.2); }
  // mihrap ve giriş üstündeki alt yarım kubbeler
  const yarim = (cx, cz, yon, R, y0, y1, h, pen, pw, ph) => { const a0 = yon - PI / 2, a1 = yon + PI / 2; B.donel(cx, cz, [[R, y0], [R, y1]], dl(24), TAS, { a0, a1 }); for (let i = 0; i < pen; i++) { const a = a0 + ((i + 0.5) * PI) / pen; B.pencere(yuzNokta(cx, cz, R * Math.cos(PI / 2 / dl(24)) + (mobil ? 0.03 : 0), a), 0, y0 + (y1 - y0 - ph) * 0.42, pw, ph, 'dar', { sove: 0.16 }); }
    B.donel(cx, cz, [[R, y1 - 0.12], [R + 0.3, y1 - 0.12], [R + 0.3, y1 + 0.1], [R - 0.1, y1 + 0.16]], dl(24), KOYU, { a0, a1, duz: true }); B.kubbe(cx, cz, R + 0.1, y1 + 0.1, h, dl(28), mobil ? 5 : 9, Math.round(R * 5.2), { a0, a1 }); };
  yarim(0, GZ, PI / 2, 5.6, Y1, 15.35, 2.95, 6, 1.2, 1.75); yarim(0, -GZ, -PI / 2, 5.6, Y1, 15.35, 2.95, 6, 1.2, 1.75);

  // ---- küp, dört yarım kubbe, köşe kuleleri ----
  const Q = 9.4, Y3 = 26.6, KUP = kutuP(-Q, -Q, Q, Q); B.duvarlar(KUP, Y2, Y3, TAS, DAM); B.silme(KUP, Y3 + 0.1, 0.3, 0.24, KOYU);
  for (const [x, z, a] of [[0, Q, PI / 2], [Q, 0, 0], [0, -Q, -PI / 2], [-Q, 0, PI]]) yarim(x, z, a, 6.4, Y2, 21.75, 3.95, 7, 1.25, 2.35);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const cx = x * (Q - 0.25), cz = z * (Q - 0.25); B.donel(cx, cz, [[1.3, Y2], [1.3, Y3 + 0.35]], dl(18), TAS); B.donel(cx, cz, [[1.3, Y3 + 0.2], [1.55, Y3 + 0.25], [1.55, Y3 + 0.45], [1.3, Y3 + 0.5]], dl(18), KOYU); B.kubbe(cx, cz, 1.4, Y3 + 0.45, 1.05, dl(16), mobil ? 3 : 5, 16); B.alem(cx, cz, Y3 + 1.45, 0.6);
    B.donel(x * 12.9, z * 9.35, [[2.2, Y2], [2.2, Y2 + 0.75]], dl(18), TAS); B.donel(x * 12.9, z * 9.35, [[2.2, Y2 + 0.65], [2.42, Y2 + 0.7], [2.42, Y2 + 0.85]], dl(18), KOYU); B.kubbe(x * 12.9, z * 9.35, 2.35, Y2 + 0.85, 1.55, dl(20), mobil ? 4 : 6, 20); B.alem(x * 12.9, z * 9.35, Y2 + 2.35, 0.5); }

  // ---- ana kasnak ve kubbe ----
  const N = 28, R = 10, Y4 = 29.6; B.donel(0, 0, [[R - 1.2, Y3 - 0.02], [R + 0.75, Y3], [R + 0.75, Y3 + 0.22], [R - 0.05, Y3 + 0.26]], N * (mobil ? 1 : 2), KOYU, { duz: true }); B.donel(0, 0, [[R + (mobil ? 0.4 : 0), Y3 + 0.2], [R, Y4]], N * (mobil ? 1 : 2), '#ffffff', { serit: 'kasnak', tekrar: N / 4 });
  if (!mobil) for (let i = 0; i < N; i++) B.kutu(yuzNokta(0, 0, R - 0.02, (2 * PI * (i + 0.2)) / N), -0.44, 0.44, Y3 + 0.2, Y4, 0, 0.68, TAS, { ustsuz: true, o2: 0.2 }); // aşağı doğru genişleyen payeler
  B.donel(0, 0, [[R - 0.1, Y4 - 0.05], [R + 0.38, Y4], [R + 0.38, Y4 + 0.18], [R, Y4 + 0.3]], dl(56), KOYU); B.kubbe(0, 0, R + 0.05, Y4 + 0.28, 6.85, dl(56), mobil ? 8 : 16, 56); B.alem(0, 0, 36.6, 1.15);

  // ---- dört minare: kare kaide, pabuç, yivli gövde, üç şerefe, koyu külah ----
  const MU = 15.2, MV = 17.75; for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * MU, cz = sz * MV, n = dl(20), x0 = sx < 0 ? -BU - 0.25 : BU - 4.4, z0 = sz < 0 ? -BV + 0.02 : BV - 5.02, kut = [x0, z0, x0 + 4.65, z0 + 5], KP = kutuP(x0, sz < 0 ? z0 : BV - 8.3, x0 + 4.65, sz < 0 ? -BV + 8.3 : BV - 0.02); B.duvarlar(KP, DIP, Y1 + 0.1, TAS); T.yelpaze(KP.map(([x, z]) => [x, Y1 + 0.16, z]), DAM, UST); B.silme(KP, Y1 + 0.17, 0.3, 0.26, KOYU);
    B.pabuc(kut, Y1 + 0.16, cx, cz, 1.42, 16.7, TAS); const halka = (y, r, h = 0.16, renk = MIN) => B.donel(cx, cz, [[r - 0.1, y - 0.02], [r, y], [r, y + h], [r - 0.1, y + h + 0.02]], n, renk);
    B.donel(cx, cz, [[1.42, 16.65], [1.5, 16.75], [1.5, 17.5], [1.22, 17.6]], n, KOYU); let r = 1.2, y = 17.55;
    for (const [ys, r2] of [[32.1, 1.09], [41.5, 0.98], [51.2, 0.88]]) { const a = ys - 1.75, u = r - 0.04; B.donel(cx, cz, [[r, y], [u, a]], n, '#ffffff', { serit: 'yiv', tekrar: 1 }); if (!mobil) { halka(a - 1.1, u + 0.12); halka(a - 0.55, u + 0.12); } halka(a - 0.08, u + 0.14, 0.2); B.donel(cx, cz, [[u, a], [u + 0.18, a + 0.4], [u + 0.48, a + 0.95], [u + 0.62, a + 1.35]], n, '#ffffff', { serit: 'mukarnas', tekrar: 0.75 }); B.donel(cx, cz, [[u + 0.62, a + 1.33], [u + 0.7, a + 1.36], [u + 0.7, a + 1.5]], n, MIN); B.donel(cx, cz, [[u + 0.66, a + 1.48], [u + 0.66, a + 2.5]], n, '#ffffff', { serit: 'korkuluk', tekrar: 0.75 }); B.donel(cx, cz, [[u + 0.72, a + 2.45], [u + 0.72, a + 2.6], [u + 0.56, a + 2.6], [u + 0.56, a + 1.6], [r2, a + 1.55]], n, MIN, { duz: true }); r = r2; y = a + 1.5; }
    B.donel(cx, cz, [[r, y], [r - 0.03, 58.1]], n, '#ffffff', { serit: 'yiv', tekrar: 1 }); halka(57.1, r + 0.1); halka(57.75, r + 0.14, 0.4); B.donel(cx, cz, [[r + 0.02, 58.1], [r + 0.16, 58.15], [r + 0.13, 58.4], [r * 0.62, 61], [0.05, 64.6]], n, '#262d3d'); B.alem(cx, cz, 64.4, 0.95);
    // batı ve kuzeybatı kaidelerinde altın yıldız süsler
    if (sx < 0) { const F = yuz([kut[0], kut[1]], [kut[0], kut[3]]); for (const s of [1.5, 3.5]) B.resim(F, s - 0.55, s + 0.55, 11.1, 12.2, 0.03, 'yildiz'); }
  }

  // ---- kuzey revak (son cemaat yeri): yüksek sivri kemerler, küçük kubbeler ----
  const RX0 = -17.9, RX1 = 23.4, RZ0 = -26.9, RY = 10.9, RS = 0.55, RP = kutuP(RX0, RZ0, RX1, -BV), KZY = yuz([RX1, RZ0], [RX0, RZ0]), goz = 6, gw = KZY.L / goz;
  for (let i = 0; i < goz; i++) { B.kemerliGoz(KZY, i * gw, (i + 1) * gw, RS, RY, 5.6, 8.1, 0.8, SIVA, '#cfccc4', 3.4); B.kemer(KZY, (i + 0.5) * gw, RS, 5.6, 8.1, 0.42, 0.14, SOVE, 3.4); }
  for (const s of [0.3, KZY.L - 0.3]) B.kutu(KZY, s - 0.3, s + 0.3, RS, RY - 0.1, 0, 0.12, KOYU); B.levha(KZY, 0, KZY.L, DIP, RS, 0.02, GRANIT);
  const RB = yuz([RX0, RZ0], [RX0, -BV]), RD = yuz([RX1, -BV], [RX1, RZ0]); for (const F of [RB, RD]) { B.levha(F, 0, F.L, DIP, RY, 0, TAS); B.kutu(F, 0, F.L, DIP, 1, 0, 0.1, GRANIT); B.pencere(F, F === RB ? F.L - 3.2 : 3.2, 3.2, 5.6, 5.9, 'buyuk', { sove: 0.42, cik: 0.14, yuk: 3.4 }); B.kutu(F, F === RB ? 0 : F.L - 0.5, F === RB ? 0.5 : F.L, 1, RY - 0.1, 0, 0.1, KOYU); }
  T.yelpaze(kutuP(RX0, RZ0, RX1, -BV).map(([x, z]) => [x, RY, z]), DAM, UST); T.yelpaze(kutuP(RX0, RZ0 + 0.8, RX1, -BV).map(([x, z]) => [x, RY - 0.6, z]), '#b9b5ab', ALT); T.yelpaze(kutuP(RX0, RZ0, RX1, -BV).map(([x, z]) => [x, RS, z]), KALD, UST); B.silme(RP, RY + 0.14, 0.5, 0.3, KOYU);
  for (const [p, q, y0] of [[[BU, -BV], [RX1, -BV], 7], [[RX1, -BV - 0.01], [BU, -BV - 0.01], DIP], [[RX0 + 0.02, -BV], [RX0 + 0.02, RZ0], RS], [[RX1 - 0.02, RZ0], [RX1 - 0.02, -BV], RS]]) { const F = yuz(p, q); B.levha(F, 0, F.L, y0, RY, 0, TAS); } // revakın iç yüzleri
  { const c = BU; B.resim(K, c - 1.9, c + 1.9, RS, 6.4, 0.04, 'tac'); for (const d of [-11.3, -6.6, 6.6, 11.3]) { B.pencere(K, c + d, 1.4, 1.7, 3, 'alt'); B.pencere(K, c + d, 5.6, 1.7, 3, 'ust'); } }
  for (let i = 0; i < goz; i++) { const x = RX0 + (i + 0.5) * gw, z = (RZ0 - BV) / 2; B.donel(x, z, [[2.5, RY], [2.5, RY + 0.7]], dl(20), TAS); B.donel(x, z, [[2.5, RY + 0.6], [2.72, RY + 0.64], [2.72, RY + 0.8]], dl(20), KOYU); B.kubbe(x, z, 2.62, RY + 0.8, 1.75, dl(24), mobil ? 4 : 7, 22); B.alem(x, z, RY + 2.5, 0.6); }
  // giriş basamakları
  for (const [d, y] of [[0.35, RS - 0.18], [0.7, RS - 0.36]]) B.kutu(KZY, 0.6, KZY.L - 0.6, DIP, y, 0, d, '#b8b4aa');

  // ---- batı eki: beyaz sıva, üstte kemerli camlı galeri, altta dükkânlar (yazısız tabela kuşağı) ----
  const EK = [[-24.3, 19.6], [-BU, 19.6], [-BU, -8], [-19.6, -8]], EY = 8.75, [EG, , EKZ, EB] = EK.map((p, i) => yuz(p, EK[(i + 1) % 4])); for (const F of [EG, EKZ, EB]) B.levha(F, 0, F.L, DIP, EY, 0, SIVA); T.yelpaze(EK.map(([x, z]) => [x, EY, z]), DAM, UST); B.silme(EK, EY + 0.16, 0.6, 0.36, KOYU);
  const cephe = (F, s0, s1) => { B.kutu(F, s0, s1, 4.15, 4.95, 0, 0.35, '#33383f', { altli: true }); const n = Math.max(1, Math.round((s1 - s0) / 4.3)), w = (s1 - s0) / n; for (let i = 0; i < n; i++) B.resim(F, s0 + i * w + 0.15, s0 + (i + 1) * w - 0.15, 0.25, 4.15, 0.04, 'dukkan'); B.levha(F, s0, s1, DIP, 0.25, 0.05, GRANIT); };
  const camKemer = (F, s, w, h) => { const D = sivri(w, h, mobil ? 4 : 7, h * 0.46), v = (p, o) => F(s + p[0], 5.15 + p[1], o); B.A.yelpaze(D.map((p) => v(p, 0.04)), '#ffffff', F.n, D.map((p) => hu('camli', 0.5 + p[0] / w, p[1] / h))); if (!mobil) B.kemer(F, s, 5.15, w, h, 0.16, 0.12, KOYU, h * 0.46); };
  cephe(EG, 0.2, EG.L - 0.25); camKemer(EG, 2.45, 3.7, 2.95); B.pencere(EG, 5.75, 5.15, 1.3, 2.8, 'alt', { sove: 0.16 });
  cephe(EB, 0.25, EB.L - 0.25); { const n = 6, w = EB.L / n; for (let i = 0; i < n; i++) camKemer(EB, (i + 0.5) * w, 3.3, 2.85); }
  // batı kapısı: küçük kemerli saçak; yanında üç dar pencere
  { const F = yuz([-BU, -BV], [-BU, BV]), s = 10.6; B.kutu(F, s - 1.7, s + 1.7, 3.7, 4.05, 0, 2.1, KOYU, { altli: true }); for (const d of [-1.5, 1.5]) B.kutu(F, s + d - 0.14, s + d + 0.14, DIP, 3.7, 1.75, 2.03, TAS); B.kutu(F, s - 1.7, s + 1.7, DIP, 0.4, 0, 2.2, '#b8b4aa'); B.resim(F, s - 1.05, s + 1.05, 0.4, 3.3, 0.04, 'kapi'); const N = yuz([-BU - 0.25, -BV], [-BU - 0.25, BV]); for (const q of [2.2, 3.8, 5.4]) B.pencere(N, q, 3.4, 1.15, 3.6, 'dar', { sove: 0.16 }); }

  // ---- doğu eki (tahmin): alçak beyaz kütle, kemerli pencereler ----
  const DK = kutuP(BU, -BV, 23.4, 16.5); B.duvarlar(DK, DIP, 7.4, SIVA, DAM); B.silme(DK, 7.55, 0.45, 0.3, KOYU); { const F = yuz(DK[1], DK[2]); B.kutu(F, 0, F.L, DIP, 0.9, 0, 0.1, GRANIT); for (let i = 0; i < 9; i++) { const s = ((i + 0.5) * F.L) / 9; if (i === 4) B.resim(F, s - 1.1, s + 1.1, 0.3, 3.5, 0.12, 'kapi'); else B.resim(F, s - 1.2, s + 1.2, 1.4, 3.2, 0.03, 'bodrum'); B.pencere(F, s, 4.1, 1.9, 2.7, 'alt'); } const S = yuz(DK[0], DK[1]); B.kutu(S, 0, S.L, DIP, 0.9, 0, 0.1, GRANIT); for (const s of [1.6, 4.2]) B.pencere(S, s, 3.6, 1.6, 3, 'alt'); }

  B.kaldirim([[-24.4, 20.3], [-5.9, 20.3], [-4.5, 22.7], [4.5, 22.7], [5.9, 20.3], [23.5, 20.3], [23.5, -27.4], [-18.3, -27.4], [-19.7, -8]], 0.6, yer, KALD);
  for (const q of [[[-24.4, 20.3], [-BU, 20.3], [-BU, 19.5], [-24.4, 19.5]], [[BU, 20.3], [23.5, 20.3], [23.5, 16.4], [BU, 16.4]], [[-19.7, -8], [-BU, -8], [-BU, -BV], [-18.4, -BV]]]) T.yelpaze(q.map(([x, z]) => [x, yer(x, z) + 0.15, z]), KALD, UST);
}

// ---- Merkez Camii'nin güneyindeki meydan: gri taş döşeme, masalar, tahta çitli ardıç, mavi beyaz kulübe, merdiven korkuluğu ----
function meydan(B, yer, yerel, mobil) {
  const { T, yuz } = B, GRI = KALD, PI2 = Math.PI * 2, Y = (x, z) => yer(...yerel(x, z)), L = (a, b, t) => a + (b - a) * t, dn = mobil ? 0.5 : 1, n = (k) => Math.max(1, Math.round(k * dn));
  B.doseme((s, t) => { const z = L(50, mGuney(L(154, 193.3, s)), t); return yerel(L(mBati(z), 193.3, s), z); }, n(8), n(8), yer, GRI);
  B.doseme((s, t) => yerel(L(193.3, M_DOGU, s), L(54, M_BINA[1], t)), n(4), n(5), yer, GRI); B.doseme((s, t) => { const x = L(193.3, M_DOGU, s); return yerel(x, L(M_BINA[3], mGuney(x), t)); }, n(4), 1, yer, GRI);
  { const K = [89.8, 85, 77.7, 67.7, 56, 51].map((z) => yerel(mBati(z), z)); for (let i = 1; i < K.length; i++) B.bordur(K[i], K[i - 1], yer, '#8f8b83', 0.14, 0.2); } // yaya caddesi boyunca alçak bordür
  // ağaç diplerinde taş halka
  if (!mobil) for (const [x, z] of MEYDAN_AGAC) { const [u, v] = yerel(x, z), H = Array.from({ length: 8 }, (_, i) => [u + Math.sin((i * PI2) / 8) * 0.95, v + Math.cos((i * PI2) / 8) * 0.95]); H.forEach((p, i) => B.bordur(p, H[(i + 1) % 8], yer, '#8f8b83', 0.18, 0.16)); T.yelpaze(H.map(([a, c]) => [a, yer(a, c) + 0.1, c]), '#5b4b38', UST); }
  // kulübe: turkuaz çerçeve, üstü mavi altı beyaz pano, camlı kapı (yazısız)
  { const [x, z, en, der] = KULUBE, y = Math.min(Y(x, z), Y(x - 1, z + 1)), k = [[x - en / 2, z + der / 2], [x + en / 2, z + der / 2], [x + en / 2, z - der / 2], [x - en / 2, z - der / 2]].map((q) => yerel(...q)), TR = '#1f8a90', MV = '#2c3f93';
    k.forEach((p, i) => { const F = yuz(p, k[(i + 1) % 4]), w = F.L; B.levha(F, 0, w, y - 0.2, y + 1, 0, '#e4e6e8'); B.levha(F, 0, w, y + 1, y + 2.55, 0, MV); for (const s of [0, w - 0.1]) B.kutu(F, s, s + 0.1, y - 0.2, y + 2.55, 0, 0.04, TR); B.kutu(F, 0, w, y + 2.45, y + 2.62, 0, 0.05, TR); if (i === 3 || i === 0) { B.levha(F, w * 0.42, w * 0.7, y + 0.05, y + 2.1, 0.02, '#f0f1f2'); B.levha(F, w * 0.45, w * 0.67, y + 0.15, y + 2, 0.03, '#2b3138'); if (i === 3) B.levha(F, w * 0.74, w * 0.93, y + 1.05, y + 2, 0.03, '#2b3138'); } });
    T.yelpaze(k.map(([a, b]) => [a, y + 2.62, b]), '#c9ccce', UST); }
  // yer altına inen merdiven (videoda kulübenin önünde): alçak duvar, üstünde boru korkuluk; batı ucu açık, boşluk koyu zeminle gösterilir
  { const [x0, z0, x1, z1] = MERDIVEN, k = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((q) => yerel(...q)); B.dosemeDort([k[3], k[2], k[1], k[0]], 3, 1, yer, '#1f2123', 0.09); for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) { const a = k[i], b = k[j], ya = yer(...a), yb = yer(...b), m = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.6)); B.bordur(a, b, yer, '#9b978e', 0.55, 0.16); for (const h of mobil ? [1.25] : [0.78, 1.02, 1.25]) B.cubuk([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], 0.03, '#c3c7ca'); for (let q = 0; q <= m; q++) { const y = L(ya, yb, q / m); B.direk(L(a[0], b[0], q / m), L(a[1], b[1], q / m), y + 0.5, y + 1.25, 0.03, '#c3c7ca'); } } }
  // ardıcın çevresinde tahta çit
  { const [x, z] = LADIN.at(-1), k = [[x - 2, z + 1.7], [x + 2, z + 1.7], [x + 2, z - 1.7], [x - 2, z - 1.7]].map((q) => yerel(...q)), AH = ['#a88358', '#9a764d', '#b38e62']; k.forEach((p, i) => { const F = yuz(p, k[(i + 1) % 4]), y = yer(...p); for (const h of [0.3, 0.7]) { const a = F(0, y + h), b = F(F.L, y + h); B.cubuk(a, b, 0.035, AH[1]); } const m = mobil ? 5 : 13; for (let q = 0; q < m; q++) { const s = ((q + 0.5) * F.L) / m, g = mobil ? 0.12 : 0.055, t = (q * 7) % 3; for (const o of [0.045, -0.045]) T.yelpaze([F(s - g, y, o), F(s + g, y, o), F(s + g, y + 0.9, o), F(s, y + 1, o), F(s - g, y + 0.9, o)], AH[t], F.n.map((c) => c * o)); } }); }
  // masalar ve tabureler; ikisinin üstünde kızıl brandalı hafif gölgelik
  for (const [x, z, a] of MASA.slice(0, mobil ? 4 : 6)) { const [u, v] = yerel(x, z), y = yer(u, v) + 0.05, c = Math.cos(a), s = Math.sin(a), masa = (cx, cz, g, h0, h1, renk) => { const k = [[-g, g], [g, g], [g, -g], [-g, -g]].map(([i, j]) => [cx + i * c - j * s, cz + i * s + j * c]); B.duvarlar(k, h0, h1, renk, renk); }; masa(u, v, 0.42, y + 0.68, y + 0.73, '#7d5a3c'); masa(u, v, 0.05, y, y + 0.68, '#4b4642'); for (const [i, j] of [[0.72, 0], [-0.72, 0], [0, 0.72], [0, -0.72]]) masa(u + i * c - j * s, v + i * s + j * c, 0.16, y + (mobil ? 0 : 0.38), y + 0.43, '#6b4c33'); }
  { const k = TENTE, y = Y(175, 59); for (const [x, z] of k) { const [u, v] = yerel(x, z); B.direk(u, v, y - 0.2, y + (z > 60 ? 2.3 : 2.75), 0.035, '#b9bcbe'); } const U = k.map(([x, z]) => { const [u, v] = yerel(x, z); return [u, y + (z > 60 ? 2.3 : 2.75), v]; }); T.yelpaze(U, '#8c4a3e', UST); T.yelpaze(U.map(([a, h, b]) => [a, h - 0.03, b]), '#6f3c33', ALT); }
}

// ---- Ulu Cami'nin avlusu: taş döşeme, çalı dizisi, bordür, beyaz gölgelik ----
function uluAvlu(B, yer, yerel, mobil) {
  const { T, yuz } = B, D = '#8d8a84', L = (a, b, t) => a + (b - a) * t, dn = mobil ? 0.5 : 1, n = (k) => Math.max(1, Math.round(k * dn)), dort = (P, ns, nt, renk = D, y) => B.dosemeDort(P.map((q) => yerel(...q)), n(ns), n(nt), yer, renk, y);
  dort([[-1377.5, 136.5], [-1298.6, 136.5], [-1295.6, 161], [-1377.5, 161]], 14, 5, KALD); dort([[-1331.2, 130.5], [-1320, 130.4], [-1320, 136.5], [-1331.2, 136.5]], 2, 1, KALD); dort([[-1298.6, 136.5], [-1295.6, 140], [-1295.6, 161], [-1296, 161]], 1, 4, KALD); // kuzey avlusu, bulvar girişi, kesik köşe
  dort([[-1381, 164], [-1353, 161], [-1355, 177.5], [-1380.6, 177.5]], 5, 3); dort([[-1371, 177.5], [-1356, 177.5], [-1361, 203], [-1370.6, 203]], 3, 5); dort([[-1370.6, 203], [-1364.4, 203], [-1365, 228], [-1371.4, 228]], 1, 5); dort([[-1366, 224.6], [-1318, 211.4], [-1316, 213.2], [-1366, 227.2]], 8, 1, '#a39a88'); // batı yolu, güneydeki patika
  dort([[-1306, 161], [-1299, 161], [-1305.2, 209.6], [-1315, 209]], 2, 9); // doğu yolu
  // yeşil şeritlerin bordürü
  for (const [a, b] of [[[-1379, 136.4], [-1331.4, 136.4]], [[-1331.4, 131.4], [-1379, 131.4]], [[-1331.3, 136.4], [-1331.3, 131.4]], [[-1319.9, 131.4], [-1319.9, 136.4]], [[-1319.8, 136.4], [-1299, 136.4]], [[-1293, 131.4], [-1319.8, 131.4]], [[-1377.6, 164], [-1377.6, 136.5]]]) B.bordur(yerel(...a), yerel(...b), yer);
  // kuzey kenarındaki çalı dizisi
  { const YS = ['#3d4a2f', '#35422b', '#465236', '#3a4530'], ad = mobil ? 2.1 : 1.25; let i = 0; for (const [x0, x1] of [[-1378, -1332.2], [-1319, -1293.8]]) for (let x = x0; x <= x1; x += ad, i++) { const k = ((i * 37) % 11) / 11, [u, v] = yerel(x, 132.5 + k * 0.35); B.cali(u, v, (mobil ? 1.1 : 0.7) + k * 0.16, 0.62 + ((i * 53) % 7) * 0.05, yer(u, v), YS[i % 4]); } }
  // beyaz gölgelik: doğusu yüksek, batısı alçak tek eğimli çatı; altı düz çerçeve. Ortada pencereli alçak duvarlı bölüm
  { const k = GOLGELIK.map((q) => yerel(...q)), o = [0, 1].map((i) => k.reduce((t, q) => t + q[i] / 4, 0)), y = yer(...o), YA = y + 3.85, ust = [y + 4.3, y + 5.9, y + 5.9, y + 4.3], ic = k.map((q) => [L(q[0], o[0], 0.12), L(q[1], o[1], 0.09)]), SC = '#d9d8d3'; T.yelpaze(k.map(([a, b], i) => [a, ust[i], b]), '#eceae4', UST); T.yelpaze(k.map(([a, b]) => [a, YA, b]), '#c2b69d', ALT);
    k.forEach((p, i) => { const j = (i + 1) % 4, F = yuz(p, k[j]), m = Math.max(1, Math.round(F.L / (mobil ? 9 : 4.6))); T.yelpaze([F(0, YA), F(F.L, YA), F(F.L, ust[j]), F(0, ust[i])], '#d3d3ce', F.n); for (let q = 0; q < m; q++) { const c = F((q * F.L) / m, 0, -0.12); B.direk(c[0], c[2], y - 0.4, YA, 0.07, SC); }
      const G = yuz(ic[i], ic[j]); B.levha(G, 0, G.L, y - 0.8, y + 1.45, 0, '#d8c7a2'); B.kutu(G, 0, G.L, y + 1.4, y + 1.55, 0, 0.12, '#b9a884'); const w = Math.max(2, Math.round(G.L / 4)); for (let q = 0; q < w; q++) { const s = ((q + 0.5) * G.L) / w; B.levha(G, s - 1.1, s + 1.1, y + 0.35, y + 1.05, 0.02, '#34302d'); } if (!mobil) { const a = G(0, y + 2.4), b = G(G.L, y + 2.4); B.cubuk(a, b, 0.03, SC); } });
    T.yelpaze(ic.map(([a, b]) => [a, y + 1.5, b]), '#8d8472', UST); }
}

// ================= Ulu Cami =================
// Köşelerde dört krem minare, kabuk gibi köşelere inen iki katlı koyu kenetli çatı (üst katın kenarında siyah lata bandı), ortada siyah kasnak ve basık kubbe.
function uluCami(B, yer, mobil) {
  const { T, A, yuz, dl } = B, DIP = -2.4, U = 20.6, V = 23, EU = 20.2, EV = 22.6, PI = Math.PI, BEYAZ = '#f3e0c4', TEN = '#e6d1ae', KAHVE = '#7a5746', CATI = '#3a3c40', yay = (s, L) => 5.1 + 6.5 * (1 - Math.min(1, Math.abs(s) / L) ** 2), KR = 11.6, KY = 14.4;
  // ---- kabuk ----
  const yuzler = [[[-EU, EV], [EU, EV]], [[EU, EV], [EU, -EV]], [[EU, -EV], [-EU, -EV]], [[-EU, -EV], [-EU, EV]]].map(([p, q]) => yuz(p, q)), n = mobil ? 12 : 28, m = mobil ? 4 : 9;
  for (const F of yuzler) {
    const L = F.L / 2, kabuk = (serit, renk, sik, tA, tB, kal, nn, mm, ilk) => { const nokta = (i, j) => { const s = -L + (2 * L * i) / nn, e = F(s + L, 0), a = Math.atan2(e[2], e[0]), t0 = tA(s), t = t0 + (tB(s) - t0) * (j / mm), y0 = yay(s, L), k = Math.sin(PI * t) * (0.5 + 0.9 * Math.min(1, Math.abs(s) / L)); return [e[0] + (Math.cos(a) * KR - e[0]) * t, y0 + (KY - y0) * t - k + kal(s), e[2] + (Math.sin(a) * KR - e[2]) * t]; };
      const P = []; for (let j = 0; j <= mm; j++) for (let i = 0; i <= nn; i++) P.push(nokta(i, j)); const al = (i, j) => P[Math.max(0, Math.min(mm, j)) * (nn + 1) + Math.max(0, Math.min(nn, i))];
      A.izgara(nn, mm, renk, (i, j) => { const a = al(i - 1, j), b = al(i + 1, j), c = al(i, j - 1), d = al(i, j + 1), e1 = b.map((v, q) => v - a[q]), e2 = d.map((v, q) => v - c[q]); let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const H = Math.hypot(...N) || 1; N = N.map((v) => (N[1] < 0 ? -v : v) / H); return [al(i, j), N, [((-L + (2 * L * i) / nn) / 9.6) * sik, sv(serit, 0.1 + (0.8 * j) / mm)]]; });
      if (ilk) for (let i = 0; i < nn; i++) { const a = al(i, 0), b = al(i + 1, 0), h = (q) => ilk(-L + (2 * L * q) / nn); T.yelpaze([a, b, [b[0], b[1] - h(i + 1), b[2]], [a[0], a[1] - h(i), a[2]]], '#232528', F.n); } }, o = (s) => 1 - (Math.abs(s) / L) ** 2, bir = () => 1;
    kabuk('acik', '#fff3e2', 1, () => 0, bir, () => 0, n, m, () => 0.42); kabuk('koyu', '#fff1de', 1, (s) => 0.4 * o(s) + 0.004, bir, (s) => 0.42 * o(s) + 0.04, n, m, (s) => 0.42 * o(s) + 0.05);
    kabuk('koyu', '#5a544c', 1.45, (s) => 0.37 * o(s) + 0.004, (s) => 0.6 * o(s) + 0.03, (s) => 0.66 * o(s) + 0.06, n, 2, (s) => 0.3 * o(s) + 0.05); // siyah lata bandı
    for (let i = 0; i < n; i++) { const s0 = (2 * L * i) / n, s1 = (2 * L * (i + 1)) / n, a = yay(s0 - L, L) - 0.42, b = yay(s1 - L, L) - 0.42; T.yelpaze([F(s0, a, 0), F(s1, b, 0), F(s1, b + 0.1, -1.6), F(s0, a + 0.1, -1.6)], '#9a8d78', ALT); } // saçak altı
  }
  // ---- kasnak ve kubbe: siyah, düşey latalı halka kubbeden dışarı taşar ----
  B.donel(0, 0, [[KR + 0.12, KY - 1], [KR + 0.12, 16.75]], dl(56), '#ffffff', { serit: 'camkasnak', tekrar: 3 }); if (!mobil) for (let i = 0; i < 32; i++) B.kutu(B.yuzNokta(0, 0, KR + 0.1, (2 * PI * i) / 32), -0.2, 0.2, KY - 0.9, 16.7, 0, 0.22, '#1b1d20', { ustsuz: true });
  B.donel(0, 0, [[KR, 16.7], [KR + 0.42, 16.72], [KR + 0.42, 16.98], [10.05, 17.35]], dl(56), '#2b2d31', { duz: true }); B.kubbe(0, 0, 10.1, 17.3, 6.55, dl(60), mobil ? 7 : 14, 64, { serit: 'koyu', birim: 16, renk: '#f2e5d3' }); B.alem(0, 0, 23.75, 1.25);

  // ---- duvarlar: saçağın 1,5 m içinde, üstü yayı izler ----
  const WU = EU - 1.5, WV = EV - 1.5, D = [[-WU, WV], [WU, WV], [WU, -WV], [-WU, -WV]], [G, DO, K, BA] = D.map((p, i) => yuz(p, D[(i + 1) % 4])), KOSE = 2.4;
  for (const F of [G, DO, K, BA]) { const L = F.L / 2, LE = L + 1.5, k = mobil ? 10 : 20, kb = L - KOSE, yu = (s) => yay(s, LE) - 0.36; for (let i = 0; i < k; i++) { const a = -kb + (2 * kb * i) / k, b = -kb + (2 * kb * (i + 1)) / k; T.yelpaze([F(L + a, DIP), F(L + b, DIP), F(L + b, yu(b)), F(L + a, yu(a))], BEYAZ, F.n); } B.kutu(F, KOSE, F.L - KOSE, DIP, 0.6, 0, 0.1, '#a8987c');
    if (F === K || F === G) { // yayın altındaki pencere kuşağı: kafesli ve dolu gözler sırayla
      const w = 1.32; for (let i = 0, s = -12.54; s < 12.44; s += w, i++) { const y0 = Math.min(yu(s), yu(s + w)) < 8.15 ? 6.55 : 7.15, a = yu(s + 0.06) - 0.75, b = yu(s + w - 0.06) - 0.75; if (Math.min(a, b) < y0 + 0.5) continue; B.resim(F, L + s + 0.06, L + s + w - 0.06, y0, a, 0.05, i % 3 === 1 ? 'uzunDolu' : 'uzun', b); }
      if (!mobil) B.kutu(F, L - 14, L + 14, 6.36, 6.46, 0, 0.08, KAHVE);
    } else { // batı ve doğu: krem payeler arasında yüksek kahve pencereler; güney yarısında ikinci sıra aşağıda
      const w = 1.74; for (let i = 0; i < 16; i++) { const s = -13.92 + i * w, t = Math.min(yu(s), yu(s + w)) - 0.7; if (t > 6.7) B.resim(F, L + s + 0.3, L + s + w - 0.3, 5.75, yu(s + 0.3) - 0.8, 0.03, 'portal', yu(s + w - 0.3) - 0.8); if (yu(s) > 6.4) B.kutu(F, L + s - 0.24, L + s + 0.24, 5.6, yu(s) - 0.25, 0, 0.38, '#f1e4c6', { ustsuz: true }); const gun = F === BA ? s : -s - w; if (gun > 1 && gun < 11) B.resim(F, L + s + 0.3, L + s + w - 0.3, 1.5, 5.05, 0.03, 'portal'); }
      B.kutu(F, L - 14, L + 14, 5.42, 5.6, 0, 0.4, '#dcc9a2', { altli: true }); } }
  // köşe pahları (duvarlar minareye bağlanır)
  for (let i = 0; i < 4; i++) { const p = D[i], a = D[(i + 3) % 4], b = D[(i + 1) % 4], u = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * KOSE) / l, p[1] + ((q[1] - p[1]) * KOSE) / l]; }, F = yuz(u(a), u(b)); B.levha(F, 0, F.L, DIP, 7, 0, BEYAZ); }

  // ---- kuzey girişi: öne çıkan alçak kütle; üst çizgisi portaldan iki yana eğik iner. s doğudan batıya ----
  { const c = K.L / 2, S0 = c - 12.2, S1 = c + 13.4, P0 = c - 4.2, P1 = c + 4.2, O = 3, h = (s) => (s <= P0 ? 5 + (1.25 * (s - S0)) / (P0 - S0) : s >= P1 ? 6.25 - (1.95 * (s - P1)) / (S1 - P1) : 6.9), ar = (s) => Math.min(7.05, h(s) + 0.75);
    const kanat = (a, b) => { const k = mobil ? 2 : 4; for (let i = 0; i < k; i++) { const p = a + ((b - a) * i) / k, q = a + ((b - a) * (i + 1)) / k; T.yelpaze([K(p, DIP, O), K(q, DIP, O), K(q, h(q), O), K(p, h(p), O)], BEYAZ, K.n); T.yelpaze([K(p, ar(p), 0), K(q, ar(q), 0), K(q, h(q), O + 0.3), K(p, h(p), O + 0.3)], '#5a5c60', [K.n[0], 3, K.n[2]]); T.yelpaze([K(p, h(p) - 0.2, O + 0.3), K(q, h(q) - 0.2, O + 0.3), K(q, h(q), O + 0.3), K(p, h(p), O + 0.3)], '#4a3f3b', K.n); T.yelpaze([K(p, h(p) - 0.2, O), K(q, h(q) - 0.2, O), K(q, h(q) - 0.2, O + 0.3), K(p, h(p) - 0.2, O + 0.3)], '#4a3f3b', ALT); for (const e of [0.42, 0.62]) T.yelpaze([K(p, h(p) - e - 0.07, O + 0.02), K(q, h(q) - e - 0.07, O + 0.02), K(q, h(q) - e, O + 0.02), K(p, h(p) - e, O + 0.02)], e > 0.5 ? '#c08f78' : KAHVE, K.n); } };
    kanat(S0, P0); kanat(P1, S1); for (const [s, yon] of [[S0, -1], [S1, 1]]) { T.yelpaze([K(s, DIP, 0), K(s, DIP, O), K(s, h(s), O), K(s, ar(s), 0)], BEYAZ, K.d.map((v) => v * yon)); T.yelpaze([K(s + yon * 0.02, 1.4, 0.8), K(s + yon * 0.02, 1.4, 2.2), K(s + yon * 0.02, 3.4, 2.2), K(s + yon * 0.02, 3.4, 0.8)], '#3b322e', K.d.map((v) => v * yon)); }
    // portal: kat kat çerçeve, iki yüksek kahve kapı
    B.kutu(K, P0, P1, DIP, 6.9, 0, O + 0.5, '#f0e3c6'); const F = (s, y, o = 0) => K(s, y, O + 0.5 + o); F.n = K.n; F.d = K.d; const cerceve = (s0, s1, y1, o, k, renk) => { B.kutu(F, s0, s0 + k, 0.35, y1, 0, o, renk); B.kutu(F, s1 - k, s1, 0.35, y1, 0, o, renk); B.kutu(F, s0 + k, s1 - k, y1 - k, y1, 0, o, renk, { altli: true }); }; cerceve(P0 + 0.05, P1 - 0.05, 6.8, 0.32, 0.62, '#efe2c4'); cerceve(P0 + 0.75, P1 - 0.75, 6.1, 0.17, 0.42, '#d9c49c'); B.kutu(K, P0 - 0.15, P1 + 0.15, 6.9, 7.1, 0, O + 0.95, '#8f7d62', { altli: true });
    B.resim(F, c - 2.75, c - 0.35, 0.35, 5.6, 0.03, 'portal'); B.resim(F, c + 0.35, c + 2.75, 0.35, 5.6, 0.03, 'portal'); B.kutu(F, c - 0.35, c + 0.35, 0.35, 5.6, 0, 0.12, '#f0e3c6');
    const On = (s, y, o = 0) => K(s, y, O + o); On.n = K.n; On.d = K.d; B.resim(On, P0 - 2.35, P0 - 0.25, 0.55, 5, 0.04, 'panel'); B.resim(On, P1 + 0.25, P1 + 2.35, 0.55, 5, 0.04, 'panel'); B.resim(On, S0 + 0.6, P0 - 2.7, 0.55, 4.35, 0.04, 'pano'); B.resim(On, P1 + 2.7, S1 - 1.5, 0.45, 3.95, 0.04, 'pano');
    // önünde koyu granit sahanlık, iki basamak
    for (const [y, o, e] of [[0.34, 5.6, 0], [0.17, 6.1, 0.4]]) B.kutu(K, S0 + 1 - e, c + 9 + e, DIP, y, 0, o, '#454347');
    // sağında (minarenin yanında) kahve çatılı camlı girişlik, solda küçük koyu saçak
    { const s0 = c + 14.2, s1 = c + 18.05, o = 3.3; B.kutu(K, s0, s1, DIP, 2.6, 0, o, '#26282b'); B.kutu(K, s0 - 0.25, s1 + 0.1, 2.6, 2.86, 0, o + 0.3, '#5d3a31', { altli: true }); const Q = (s, y, e = 0) => K(s, y, o + e); Q.n = K.n; Q.d = K.d; const w = (s1 - s0) / 3; for (let i = 0; i < 3; i++) B.levha(Q, s0 + i * w + 0.1, s0 + (i + 1) * w - 0.1, 0.3, 2.45, 0.02, '#4c5358'); }
    { const s = c - 15.2; B.kutu(K, s - 1.6, s + 1.6, 2.7, 2.94, 0, 2.2, CATI, { altli: true }); for (const e of [-1.4, 1.4]) B.kutu(K, s + e - 0.07, s + e + 0.07, DIP, 2.7, 1.9, 2.04, CATI); B.resim(K, s - 0.8, s + 0.8, 0.2, 2.6, 0.06, 'ahsapKapi'); } }
  // ---- yan girişlik: krem kütle, dışa eğimli koyu çatı, kahve kapı (kapi: kapının baktığı uç) ----
  const yanGiris = (F, a, b, o, kapi) => { const y0 = 5.5, y1 = 3.35, e = 0.45; T.yelpaze([F(a, DIP, o), F(b, DIP, o), F(b, y1, o), F(a, y1, o)], BEYAZ, F.n); for (const [s, yon] of [[a, -1], [b, 1]]) T.yelpaze([F(s, DIP, 0), F(s, DIP, o), F(s, y1, o), F(s, y0 - 0.1, 0)], BEYAZ, F.d.map((v) => v * yon));
    const d = (y0 - y1) / o, U4 = [F(a - e, y0 + 0.12, 0), F(b + e, y0 + 0.12, 0), F(b + e, y1 - d * e + 0.12, o + e), F(a - e, y1 - d * e + 0.12, o + e)]; A.yelpaze(U4, '#e6dac9', [F.n[0], 2, F.n[2]], [[0, sv('koyu', 0.9)], [0.8, sv('koyu', 0.9)], [0.8, sv('koyu', 0.1)], [0, sv('koyu', 0.1)]]); T.yelpaze(U4.map(([x, y, z]) => [x, y - 0.2, z]), '#4a4640', ALT); [[0, 3, F.d.map((v) => -v)], [3, 2, F.n], [2, 1, F.d]].forEach(([i, j, N]) => T.yelpaze([U4[i], U4[j], U4[j].map((v, q) => (q === 1 ? v - 0.2 : v)), U4[i].map((v, q) => (q === 1 ? v - 0.2 : v))], '#2f3135', N));
    const s = kapi < 0 ? a : b, H = yuz(...(kapi < 0 ? [[F(s, 0, o)], [F(s, 0, 0)]] : [[F(s, 0, 0)], [F(s, 0, o)]]).map(([q]) => [q[0], q[2]])), k = H.n[0] * F.d[0] * kapi + H.n[2] * F.d[2] * kapi; if (k > 0) B.resim(H, H.L / 2 - 1.2, H.L / 2 + 1.2, 0.2, 2.9, 0.04, 'ahsapKapi'); else { const R = yuz(...(kapi < 0 ? [[F(s, 0, 0)], [F(s, 0, o)]] : [[F(s, 0, o)], [F(s, 0, 0)]]).map(([q]) => [q[0], q[2]])); B.resim(R, R.L / 2 - 1.2, R.L / 2 + 1.2, 0.2, 2.9, 0.04, 'ahsapKapi'); }
    for (let i = 0; i < 3; i++) { const w = (b - a - 0.6) / 3; B.resim(F, a + 0.3 + i * w + 0.1, a + 0.3 + (i + 1) * w - 0.1, 0.5, 3, o + 0.02, 'uzunDolu'); } };
  yanGiris(BA, 5.6, 12.6, 4.6, -1); yanGiris(DO, 17.2, 26.4, 4.2, 1);
  { const a = 0.8, b = 16.8, o = 4.4; B.kutu(DO, a, b, DIP, 3.2, 0, o, BEYAZ); B.kutu(DO, a - 0.2, b, 3.2, 3.42, 0, o + 0.3, '#d9d6cd', { altli: true }); const Q = (s, y, e = 0) => DO(s, y, o + e); Q.n = DO.n; Q.d = DO.d; for (let i = 0; i < 5; i++) B.resim(Q, a + 0.9 + i * 3.05, a + 2.8 + i * 3.05, 0.9, 2.6, 0.03, 'bodrum'); } // doğudaki alçak ek (uydudan; yüzü tahmin)
  // ---- güney (kıble) yüzü, tahmin: mihrap çıkıntısı ve kafesli panolar ----
  { const o = G.L / 2; B.kutu(G, o - 2.6, o + 2.6, DIP, 6, 0, 1.5, BEYAZ); B.kutu(G, o - 2.8, o + 2.8, 6, 6.22, 0, 1.75, '#4a3f3b', { altli: true }); for (const d of [-12.6, -9.4, -6.2, 6.2, 9.4, 12.6]) B.resim(G, o + d - 0.95, o + d + 0.95, 1.3, Math.abs(d) > 11 ? 4.4 : 5.4, 0.04, 'panel'); }

  // ---- köşe minareleri: pahlı kare gövde, tek boğazlı şerefe (ince korkuluk), dilimli koyu külah ----
  const kesit = (h) => { const p = h * 0.42; return [[-h + p, h], [h - p, h], [h, h - p], [h, -h + p], [h - p, -h], [-h + p, -h], [-h, -h + p], [-h, h - p]]; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * U, cz = sz * V, H = (h) => kesit(h).map(([x, z]) => [cx + x, cz + z]), kat = (h0, y0, h1, y1, renk) => { const a = H(h0), b = H(h1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, mx = (a[i][0] + a[j][0]) / 2 - cx, mz = (a[i][1] + a[j][1]) / 2 - cz; T.yelpaze([[a[i][0], y0, a[i][1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[i][0], y1, b[i][1]]], renk, [mx, y1 === y0 ? (h1 < h0 ? 99 : -99) : 0, mz]); } };
    kat(2.45, DIP, 2.45, 0.45, '#a8987c'); kat(2.38, 0.45, 2.38, 4.5, TEN); { const P = H(2.38); for (let i = 0; i < 8; i++) { const F = yuz(P[i], P[(i + 1) % 8]); for (const s of F.L > 2 ? [0.12, F.L / 2, F.L - 0.12] : [0.12]) B.levha(F, s - 0.05, s + 0.05, 0.6, 4.3, 0.02, KAHVE); if (!mobil) B.levha(F, 0, F.L, 4.22, 4.32, 0.02, KAHVE); } }
    kat(2.38, 4.5, 2.52, 4.5, '#c9b48c'); kat(2.52, 4.5, 2.52, 4.72, '#c9b48c'); kat(2.52, 4.72, 2.12, 4.8, TEN); kat(2.12, 4.8, 1.68, 23.6, BEYAZ); kat(1.75, 23.52, 1.75, 23.68, '#b39c7c'); kat(1.7, 23.66, 2.34, 26.6, BEYAZ); kat(2.42, 26.6, 2.42, 26.78, '#f3e8cd'); kat(2.34, 26.6, 2.42, 26.6, '#d9c9a5'); kat(2.36, 26.78, 2.36, 27.42, '#d6cbb4'); kat(2.4, 27.42, 2.4, 27.5, '#8b8478'); kat(2.4, 27.5, 1.7, 27.5, '#b8ad97'); kat(1.76, 27.4, 1.72, 35.1, BEYAZ);
    kat(1.72, 35, 2.02, 35.05, CATI); kat(2.02, 35.05, 2.02, 35.3, CATI); { const y0 = 35.3, y1 = 41.4, a = H(2.02), b = H(0.1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, w = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]) / 9.6, t = i * 0.25; A.yelpaze([[a[i][0], y0, a[i][1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[i][0], y1, b[i][1]]], '#f4e8d8', [(a[i][0] + a[j][0]) / 2 - cx, 0.3, (a[i][1] + a[j][1]) / 2 - cz], [[t, sv('koyu', 0.1)], [t + w, sv('koyu', 0.1)], [t + w * 0.55, sv('koyu', 0.9)], [t + w * 0.45, sv('koyu', 0.9)]]); } } B.alem(cx, cz, 41.2, 0.95);
  }
  // caminin çevresinde koyu taş kaldırım
  B.kaldirim([[-U - 2.4, V + 2.4], [U + 2.4, V + 2.4], [U + 2.4, -V - 2.4], [-U - 2.4, -V - 2.4]], 0.6, yer, GRANIT); const iz = mobil ? 4 : 8; for (let i = 0; i < iz; i++) for (let j = 0; j < iz; j++) { const x = (q) => -U - 2.4 + ((2 * U + 4.8) * q) / iz, z = (q) => -V - 2.4 + ((2 * V + 4.8) * q) / iz; if (i > 0 && i < iz - 1 && j > 0 && j < iz - 1) continue; T.yelpaze([[x(i), z(j)], [x(i + 1), z(j)], [x(i + 1), z(j + 1)], [x(i), z(j + 1)]].map(([a, b]) => [a, yer(a, b) + 0.15, b]), GRANIT, UST); }
}

export function merkezCamiKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'merkez_camiler';
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o }), [renk, isik] = atlasYap(mobil);
  const tas = tasDoku(mobil), mt = mal({ vertexColors: true, map: tas }), ma = mal({ vertexColors: true, map: renk, emissive: '#ffffff', emissiveMap: isik, emissiveIntensity: 0 }), mz = mal({ vertexColors: true, map: tas, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 }); ma.roughness = 0.6;
  let ucgen = 0, cizim = 0; const olcu = {}, basilan = [];
  for (const C of MERKEZ_CAMILER) {
    const [ex, ez] = EKSEN[C.id], ulu = C.id === 'ulu-cami', yarim = ulu ? [21, 23.4] : [20, 24], dunya = dunyaya(C.id), yerel = (x, z) => [(x - C.x) * ex + (z - C.z) * ez, (z - C.z) * ex - (x - C.x) * ez];
    // taban kotu: çevredeki arazinin ortalaması (iki yerde de eğim 1,3 m'den az; temel ve kaldırım farkı kapatır)
    let top = 0, say = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { top += zemin.y(...dunya(i * yarim[0], j * yarim[1])); say++; } const Y0 = top / say + 0.12, yer = (x, z) => zemin.y(...dunya(x, z)) - Y0;
    basilan.push({ ulu, yerel, Y0, x0: C.x - 40, x1: C.x + 40, z0: C.z - 40, z1: C.z + 40 }); const B = kurucu(mobil); (ulu ? uluCami : merkezCamii)(B, yer, mobil); (ulu ? uluAvlu : meydan)(B, yer, yerel, mobil);
    for (const [a, m, ad] of [[B.T, mt, 'tas'], [B.A, ma, 'atlas'], [B.Z, mz, 'doseme']]) { const o = new THREE.Mesh(a.geo(), m); o.name = `${C.id}_${ad}`; o.position.set(C.x, Y0, C.z); o.rotation.y = -Math.atan2(ez, ex); o.castShadow = m !== mz; o.receiveShadow = true; m.userData.outlineParameters = { visible: false }; grup.add(o); ucgen += a.i.length / 3; cizim++; const b = o.geometry.boundingBox; const q = (olcu[C.id] ??= { ucgen: 0, y0: 1e9, y1: -1e9, taban: Y0 }); q.ucgen += a.i.length / 3; q.y0 = Math.min(q.y0, b.min.y); q.y1 = Math.max(q.y1, b.max.y); }
  }
  // ----- içinden geçilmeyenler: masa, branda direği, ardıcın çiti, avludaki çalı ve ladin dizisi, küçük saçağın direkleri -----
  const uluD = dunyaya('ulu-cami');
  inceEngelEkle(zemin, { daire: [...MASA.slice(0, mobil ? 4 : 6).map(([x, z]) => [x, z, 0.85]), ...TENTE.map(([x, z]) => [x, z]), ...LADIN.slice(0, -1).map(([x, z]) => [x, z, 1]), uluD(13.8, -23.07), uluD(16.6, -23.07)], kutu: [[168.4, 54.6, 0, 2.08, 1.78], [-1355.1, 132.75, Math.PI / 2, 0.85, 23.4], [-1306.4, 132.75, Math.PI / 2, 0.85, 13.2]] });
  // ----- basılan yer: caminin dibindeki taş kaldırım (0,15 m), Ulu Cami'nin granit sahanlığı (iki basamak) -----
  const MK = [-24.4, 20.3, -5.9, 20.3, -4.5, 22.7, 4.5, 22.7, 5.9, 20.3, 23.5, 20.3, 23.5, -27.4, -18.3, -27.4, -19.7, -8], eskiY = zemin.yuzeyY;
  zemin.yuzeyY = (x, z, ...k) => {
    let y = eskiY ? eskiY.call(zemin, x, z, ...k) : zemin.y(x, z);
    for (const c of basilan) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) { const [u, v] = c.yerel(x, z); if (c.ulu ? Math.abs(u) < 23 && Math.abs(v) < 25.4 : icinde(u, v, MK)) y = Math.max(y, zemin.y(x, z) + 0.15); if (c.ulu && v < -20 && v > -27.2 && u > -9.4 && u < 11.6) y = Math.max(y, c.Y0 + (v > -26.7 && u > -9 && u < 11.2 ? 0.34 : 0.17)); }
    return y;
  };
  // genç ladinler: fotoğraf dal kartı (hazır olunca eklenir); doku yoksa kodla çizilen etekli ladin (millet-bahcesi.js'teki yöntem)
  const KAT = mobil ? 1 : 2, ladinEkle = (geo, m) => { const o = new THREE.InstancedMesh(geo, m, LADIN.length * KAT), t = new THREE.Matrix4(), q = new THREE.Quaternion(), r = new THREE.Color(), ust = new THREE.Vector3(0, 1, 0); for (let i = 0; i < LADIN.length * KAT; i++) { const [x, z, boy] = LADIN[i % LADIN.length], k = boy / CAM_BOY; o.setMatrixAt(i, t.compose(new THREE.Vector3(x, zemin.y(x, z) - boy * 0.1, z), q.setFromAxisAngle(ust, i * 2.4), new THREE.Vector3(k * 1.5, k * 1.08, k * 1.5))); o.setColorAt(i, r.setRGB(1.2 + (i % 3) * 0.05, 1.6, 1.6 + (i % 2) * 0.2)); } o.name = 'merkez_cami_ladin'; o.castShadow = !mobil; o.computeBoundingSphere(); o.matrixAutoUpdate = false; o.material.userData.outlineParameters = { visible: false }; grup.add(o); o.updateMatrixWorld(true); return o; };
  const hazir = (typeof document === 'undefined' || !globalThis.fetch || !globalThis.window ? Promise.resolve(null) : dalAtlasi().catch(() => null)).then((v) => (v ? ladinEkle(camKartGeometrisi(v.n, 0.6), new THREE.MeshLambertMaterial({ map: v.tex, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4 })) : ladinEkle(camGeometrisi(0.6), mal({ vertexColors: true }))));
  cizim++;
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  let son = -1; const geceAyarla = (g = 0) => { const v = Math.round(g * 20) / 20; if (v === son) return; son = v; ma.emissiveIntensity = v * 0.9; }; geceAyarla(0); // pencere ışığı; yeni ışık kaynağı yok
  return { grup, geceAyarla, hazir, sayi: { cizim, ucgen: ucgen + LADIN.length * KAT * 180, olcu } };
}
