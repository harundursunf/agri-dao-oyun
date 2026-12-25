// Patnos otogarı: 120 derece açılı iki kanatlı, mavi sac damlı terminal, peron saçağı, otobüs yerleri, giriş takı, avlu (kodla çizim).
//   PATNOS_OTOGAR_YER | patnosOtogarVeri(sehir): dunyaKur'dan önce | patnosOtogarBos(x, z) | patnosOtogarKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY, hazir }
//   Baştaki cephe araçlarını patnos-yerleske.js de kullanır.
// Kaynak: uydu (kasabanın batı ucu 2023; Bing yaz karesi): terminalin planı, damın mahya ve dereleri, ortadaki sekizgen aydınlık feneri, pembe peron saçağı ve direkleri, avlunun sınırı,
//   girişteki çitli ada, kulübe ve takın gölgesi, duran iki otobüsün ve arabaların yeri (±1,5 m). Araç kamerası (Nisan 2025) yalnız mavi damı uzaktan gösterir.
// TAHMİN: kat sayısı (gölgeden iki kat, saçak 6,8 m), bütün cepheler (pencere, vitrin, duvar rengi), yazının yeri, takın biçimi, peron çizgileri (uyduda okunmuyor), avlu direkleri.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { TIP, kodUV, cepheKayit, cepheMalzemesi } from './bina-cephe.js';
import { Orgu, bolumKur as hamKur, icinde, sirala, uz, ara, SICAK, cerceve, dik, dunya, yuz, yuzler, levha, kare, kaydir, patnosMi, duzYaz, yerAc, duvarAyikla, renkAl } from './patnos-park.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
// ==================== cephe araçları ====================
// Sıva, sac ve pencere kasaba evlerinin gölgelendiricisiyle çizilir (bina-cephe.js): pencere üçgen değil, duvarın köşelerine yazılan koddur.
class Cephe extends Orgu {
  cok(N, renk, dis, { kod, nk = null } = {}) { const k0 = this.p.length / 3; super.cok(N, renk, dis, { nk }); if (this.p.length / 3 === k0) return; N.forEach((_, i) => { const u = kodUV(...kod(i)), j = (k0 + i) * 2; this.u[j] = u[0]; this.u[j + 1] = u[1]; }); }
}
// yüz üstünde a..b, y0..y1 parçası. iz: { P aralık, w, h, alt, kh kat boyu, stil, cer } pencere ızgarası (y0'dan yukarı kat kat, ortalı).
//   yere: parça toprağın altına iner, y0 altında taş subasman çıkar; o: yüzden öne payı
export function bas(B, F, a, b, y0, y1, renk, { o = 0, tip = TIP.SIVA, iz = null, yere = false } = {}) {
  if (b - a < 0.02 || y1 - y0 < 0.02) return; let K = 0, s0 = a, n = 0, h0 = yere ? y0 : y0 - (iz?.kh ?? 5), alt = y0;
  if (iz) { n = Math.max(1, Math.floor((b - a) / iz.P + 0.05)); s0 = a + (b - a - n * iz.P) / 2; K = cepheKayit({ P: iz.P, W: iz.w, H: iz.h, alt: iz.alt ?? 1, katY: iz.kh, zY: iz.kh, bAr: 1, cerceve: iz.cer ?? '#f1efe9', stil: iz.stil ?? 1 }); }
  if (yere) { const m = Math.max(1, Math.ceil((b - a) / 5)); for (let i = 0; i <= m; i++) { const w = F.P(a + ((b - a) * i) / m, 0); alt = Math.min(alt, B.Y(w[0], w[2]) - 0.6); } }
  const Q = [[a, alt], [b, alt], [b, y1], [a, y1]]; B.C.cok(Q.map(([s, y]) => F.P(s, y, o)), renk, F.n, { kod: (i) => [K, Q[i][0] - s0, tip, n, Q[i][1] - h0] });
}
export const cokgen = (B, N, renk, dis = UST, tip = TIP.SAC) => B.C.cok(N, renk, dis, { kod: () => [0, 40, tip, 0, 5] });
// yüz üstünde biçimli (dışbükey) parça: köşeler [s, y]; kalkan duvar, kemer
export const bicim = (B, F, N, renk, { o = 0, tip = TIP.SIVA } = {}) => { const h0 = Math.min(...N.map((q) => q[1])) - 5; B.C.cok(N.map(([s, y]) => F.P(s, y, o)), renk, F.n, { kod: (i) => [0, N[i][0], tip, 0, N[i][1] - h0] }); };
// yüzden öne çıkan dolu kutu (kiriş, silme, ayak): ön yüz, iki yan, üst; altı yalnız istenirse
export function cikma(B, F, s0, s1, y0, y1, d, renk, { tip = TIP.SIVA, alt = false, o = 0 } = {}) {
  bas(B, F, s0, s1, y0, y1, renk, { o: o + d, tip }); if (d < 0.1 && B.mobil) return; const u = [F.d[0], 0, F.d[1]];
  cokgen(B, [F.P(s0, y0, o), F.P(s0, y0, o + d), F.P(s0, y1, o + d), F.P(s0, y1, o)], renk, u.map((v) => -v), tip); cokgen(B, [F.P(s1, y0, o), F.P(s1, y0, o + d), F.P(s1, y1, o + d), F.P(s1, y1, o)], renk, u, tip);
  cokgen(B, [F.P(s0, y1, o), F.P(s1, y1, o), F.P(s1, y1, o + d), F.P(s0, y1, o + d)], renk, UST, tip); if (alt) cokgen(B, [F.P(s0, y0, o), F.P(s1, y0, o), F.P(s1, y0, o + d), F.P(s0, y0, o + d)], renk, ALT, tip);
}
// köşeleri dik() sırasına çevirir (yüzler dışarı bakar)
export const duzen = (P) => (P.reduce((t, q, i) => { const w = P[(i + 1) % P.length]; return t + q[0] * w[1] - w[0] * q[1]; }, 0) > 0 ? [...P].reverse() : P);
// saçak alnı ve altı; K: saçak köşeleri (dünya)
export function sacak(B, K, y, renk, { h = 0.28, altRenk = '#d9d4c9' } = {}) { yuzler(K).forEach((F) => bas(B, F, 0, F.L, y - h, y, renk, { tip: TIP.METAL })); if (altRenk) for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(K.map((q) => new THREE.Vector2(...q)), [])) cokgen(B, [K[a], K[b], K[c]].map((q) => [q[0], y - h, q[1]]), altRenk, ALT, TIP.PVC); }
// dört köşeli kırma dam: K [0..3] saçak köşeleri, R mahya [K3–K0 yanı, K1–K2 yanı]
export function kirma(B, K, R, y, yuk, renk, alin = renk, ek) { const k = K.map((q) => [q[0], y, q[1]]), [A, C] = R.map((q) => [q[0], y + yuk, q[1]]); cokgen(B, [k[0], k[1], C, A], renk); cokgen(B, [k[1], k[2], C], renk); cokgen(B, [k[2], k[3], A, C], renk); cokgen(B, [k[3], k[0], A], renk); sacak(B, K, y, alin, ek); }
// dikdörtgenin kırma damı; W çerçevesinde [a, b, c, d], s saçak payı, m: mahyanın uçtan payı (verilmezse 45 derece)
export function kirmaDik(B, W, [a, b, c, d], y, s, yuk, renk, alin, { m, ...ek } = {}) {
  const x0 = a - s, z0 = b - s, x1 = c + s, z1 = d + s, xo = (x0 + x1) / 2, zo = (z0 + z1) / 2, K = dunya(W, [x0, z0, x1, z1]), en = Math.min(x1 - x0, z1 - z0) / 2, g = m ?? en - 0.01;
  if (x1 - x0 >= z1 - z0) kirma(B, K, [W(x0 + g, zo), W(x1 - g, zo)], y, yuk, renk, alin, ek); else kirma(B, [K[1], K[2], K[3], K[0]], [W(xo, z1 - g), W(xo, z0 + g)], y, yuk, renk, alin, ek);
}
// dikey silmeli dörtgen prizma gövde: P köşeler (dik sırası), her yüz için ciz(F, i); engel ekler
export function govde(B, P, ciz, { engel = true } = {}) { return yuzler(P).map((F, i) => { ciz(F, i); if (engel) B.engel.push([...F.a, ...F.b, 0.2]); return F; }); }
export const enUst = (B, P) => Math.max(...P.map((q, i) => Math.max(B.Y(...q), B.Y(...ara(q, P[(i + 1) % P.length], 0.5)))));
// düz çizgilerden harf (yalnız genel sözcük): [x, y] 0..4 × 0..6 ızgarasında kalem yolları
const HARF = { O: [[[1, 0], [3, 0], [4, 1.2], [4, 4.8], [3, 6], [1, 6], [0, 4.8], [0, 1.2], [1, 0]]], T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], G: [[[4, 4.9], [3, 6], [1, 6], [0, 4.8], [0, 1.2], [1, 0], [3, 0], [4, 1.1], [4, 2.8], [2.3, 2.8]]], A: [[[0, 0], [2, 6], [4, 0]], [[0.75, 2], [3.25, 2]]], R: [[[0, 0], [0, 6], [2.9, 6], [4, 5.1], [4, 3.9], [2.9, 3], [0, 3]], [[2.2, 3], [4, 0]]] };
export function yazi(B, F, s0, y0, boy, metin, renk, o, gece) { const k = boy / 6, w = 0.52; [...metin].forEach((h, i) => { for (const yol of HARF[h] ?? []) for (let j = 1; j < yol.length; j++) { const [a, b] = [yol[j - 1], yol[j]], l = uz(a, b), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, e = w * 0.42, q = (t, n) => [s0 + (i * 5.6 + a[0] + dx * t - dy * n * w + w) * k, y0 + (a[1] + dy * t + dx * n * w) * k]; levha(B, F, [q(-e, -1), q(l + e, -1), q(l + e, 1), q(-e, 1)], renk, o + (j % 2) * 0.004, gece); } }); }
export const yaziEn = (boy, metin) => ((metin.length * 5.6 - 0.6) * boy) / 6;

let ortak = null;
function malzeme(mobil) {
  if (ortak?.mobil === mobil) return ortak; const bos = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const oz = { vertexColors: true, map: bos }, uGece = { value: 0 }, m = cepheMalzemesi(AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.88 }), { mobil }), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { once.call(m, sh, r); sh.uniforms.uGece = uGece; }; m.customProgramCacheKey = () => anahtar() + '|patnos-yerleske'; return (ortak = { mobil, m, uGece }); // cephe gölgelendiricisi geceyi uGece'den okur
}
// patnos-park.js'teki bolumKur + bölüm başına cephe ağı: bölüm başına iki çizim (yapı, cephe)
export function bolumKur(ad, BOLUM, zemin, mobil) {
  const L = [], R = hamKur(ad, BOLUM.map(([ek, o, ciz]) => [ek, o, (B) => { B.M = B.A; B.C = new Cephe(); ciz(B); if (B.C.i.length) L.push([ek, o, B.C]); }]), zemin, mobil), { m, uGece } = malzeme(mobil);
  for (const [ek, [x, z], C] of L) { const K = [x, zemin.y(x, z), z], o = new THREE.Mesh(C.geo(K), m); o.name = `${ad}_${ek}_cephe`; o.position.set(...K); o.castShadow = !mobil; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; R.grup.add(o); o.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += C.i.length / 3; }
  const gece = R.geceAyarla; return { ...R, geceAyarla: (g = 0) => { gece(g); uGece.value = g; } };
}
// benekli beton ya da parke rengi (köşe başına hafif oynar)
export const benek = (renk, k = 0.03) => (q) => { const t = (Math.sin(q[0] * 0.23) + Math.sin(q[2] * 0.29 + 1)) * k; return renkAl(renk).map((v) => v * (1 + t)); };
// sokak direği: kutup, kol, yanan başlık
export function direk(B, [x, z], e = 0, h = 8, yon = 0) { const y = B.Y(x, z) + e, a = Math.sin(yon), b = Math.cos(yon); B.boru([x, y - 0.5, z], [x, y + h, z], 0.09, '#9aa0a3', { r2: 0.05, m: B.mobil ? 4 : 6 }); B.boru([x, y + h - 0.05, z], [x + a * 1.3, y + h + 0.15, z + b * 1.3], 0.04, '#9aa0a3', { m: 4 }); B.kutu(x + a * 1.55, z + b * 1.55, 0.13, 0.32, y + h + 0.08, y + h + 0.2, '#d9dcdc', { U: [b, -a], alt: true, gece: [SICAK, 0.9] }); B.lamba.push([x + a * 1.5, y + h, z + b * 1.5]); B.engel.push([x, z, x, z, 0.2]); }

// ==================== yerler (dünya, metre) ====================
const T = (u, v) => [-2349.1 + u, -650.4 + v]; // damın uydudaki yeri, dam kayması düzeltilmiş
const FENER = T(-4.6, -8.9), YAY = [-45, -68, -90, -114, -138, -158].map((d) => T(-5 + 9.7 * Math.cos((d * Math.PI) / 180), -9 + 9.7 * Math.sin((d * Math.PI) / 180)));
const GB = T(-24, 13.5), J = T(-3.8, 3.4), GD = T(26, 21.5), KD = T(38, 7.5), P2 = T(4, -12), P1 = T(-15, -10), KB = T(-32.5, 0.5);
const SACAK = [GB, J, GD, KD, P2, ...YAY, P1, KB], DUVAR = kaydir(SACAK, -0.8, true);
const KULUBE = cerceve([-2383.8, -596.8], 44), KUL = [-2.6, -1.8, 2.6, 1.8], TAK = [[-2380.4, -591.2], [-2371.9, -580.4], [-2364.4, -570.8]], ADA = [[-2371, -583.4], [-2358, -600.4]];
// avlu (girişin önü dâhil); güneydoğudaki caminin yeri dışarıda bırakıldı
const AVLU = [[-2413.6, -631.5], [-2401.8, -618], [-2392, -606.3], [-2381, -592], [-2391.6, -577], [-2374.4, -560.4], [-2365.6, -570.4], [-2348, -553], [-2335.5, -540.5], [-2333.5, -573.4], [-2303.6, -569.5], [-2297.8, -610], [-2293.4, -634], [-2290.6, -651.5], [-2299.4, -654], [-2317, -662.2], [-2348.3, -676.2], [-2363.4, -684.4], [-2381.8, -679.4], [-2388.6, -673.4], [-2400, -656.8]];
const E = 0.3, DOGU_DUVAR = [[-2289.4, -652], [-2293.6, -621], [-2297.4, -590], [-2302.4, -542]];
const ARAC = [[-2379, -625, 0.7], [-2374.8, -626.3, 0.02], [-2371.3, -626.3, 0.05], [-2326.7, -612.6, 0.6], [-2332.4, -603.4, -0.7], [-2302.8, -614, 0.35], [-2300, -620.6, 0.4], [-2303.2, -601.4, 0.3], [-2324, -581.6, 0.65], [-2312.6, -579.6, 0.45], [-2307, -574.6, 0.1], [-2331.6, -568.6, 1.5], [-2375.6, -599.6, 1.4]];
const AGAC = [[-2300.6, -627, 3.2], [-2301, -607.6, 3], [-2303.4, -590.6, 3.6], [-2304.6, -581.5, 3.2], [-2305.4, -562.8, 4], [-2306.4, -552.6, 4.4], [-2307.6, -541, 4.2], [-2350.6, -551.4, 3.4], [-2341, -541.4, 3.6]];
const OTOBUS = [[-2359, -631.6, Math.PI + 0.13], [-2354.6, -633.6, Math.PI + 0.1]]; // x, z, burnunun baktığı yön
export const PATNOS_OTOGAR_YER = [{ x: -2348, z: -622, r: 78 }];
export const PATNOS_OTOGAR_OLCU = { DUVAR, SACAK, AVLU, TAK, OTOBUS, YURU: [[[-2366, -612], [-2345, -626]], [[-2349, -640], [-2330, -627]], [[-2373, -563], [-2362, -583]]] };
const KUTU = [-2416, -688, -2288, -538];
export const patnosOtogarBos = (x, z) => x > KUTU[0] && x < KUTU[2] && z > KUTU[1] && z < KUTU[3] && (icinde(x, z, AVLU) || icinde(x, z, SACAK) || icinde(x, z, dunya(KULUBE, [-3, -2.2, 3, 2.2])));
export function patnosOtogarVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosOtogar) return 0; sehir.patnosOtogar = true; const n = yerAc(sehir, 'otogar', { terminal: DUVAR, kulube: dunya(KULUBE, KUL) }); duvarAyikla(sehir, patnosOtogarBos);
  (sehir.sehirZemin ??= []).push({ p: duzYaz(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(duzYaz(AVLU)); (sehir.otoparkArac ??= []).push(...ARAC); (sehir.mahalleAgac ??= []).push(...AGAC.map(([x, z, h]) => [x, z, 1, h])); return n;
}

// ==================== çizim ====================
const DU = '#e4dac6', KUSAK = '#c8b592', MAVI = '#3156ad', PEMBE = '#c2656c';
function terminal(B) {
  const m = B.mobil, y0 = enUst(B, DUVAR) + 0.35, kh = 3.35, y1 = y0 + 6.8, cam = { P: 3.4, w: 2.9, h: 2.35, alt: 0.12, kh, cer: '#3f464c' }, ust = { P: 3.4, w: 1.75, h: 1.45, alt: 1, kh: kh + 0.1 }, arka = { P: 3.4, w: 1.4, h: 1.3, alt: 1.1, kh }, dar = { P: 1.6, w: 1.15, h: 2.2, alt: 0.7, kh, cer: '#3f464c' };
  const F = govde(B, DUVAR, (f, i) => {
    const on = i < 2, yay = i > 3 && i < 11, L = f.L, alt = on ? cam : yay ? dar : arka; bas(B, f, 0, L, y0, y0 + kh, DU, { iz: L > 2 ? alt : null, yere: true }); bas(B, f, 0, L, y0 + kh, y1, DU, { iz: L > 2 ? (on ? ust : yay ? { ...dar, alt: 0.6 } : arka) : null });
    cikma(B, f, 0, L, y0 + kh - 0.2, y0 + kh + 0.12, 0.07, KUSAK); if (!yay && !m) for (let k = 0, n = Math.max(1, Math.round(L / 6.8)); k <= n; k++) { const s = Math.min(L - 0.25, Math.max(0.25, (L * k) / n)); cikma(B, f, s - 0.22, s + 0.22, y0 - 0.1, y1 - 0.28, 0.09, KUSAK); }
  });
  // dam: iki kanat ayrı kırma dam, ortada fenerden dağılan yelpaze; derelerde açık renk sac
  const d = (u, v) => T(u, v), Y = (q, h = 0) => [q[0], y1 + h, q[1]], J1 = J, bati = [GB, J1, P1, KB], dogu = [J, GD, KD, P2], yel = [P2, ...YAY, P1, J], tepe = 2.9;
  { const r = [d(-21.4, 3.6), d(-13.6, -0.7)], q = bati.map((a) => Y(a)), [a, b] = r.map((w) => Y(w, 2.6)); cokgen(B, [q[0], q[1], b, a], MAVI); cokgen(B, [q[1], q[2], b], MAVI); cokgen(B, [q[2], q[3], a, b], MAVI); cokgen(B, [q[3], q[0], a], MAVI); }
  { const r = [d(6.6, -1.9), d(28, 10)], q = dogu.map((a) => Y(a)), [a, b] = r.map((w) => Y(w, 2.6)); cokgen(B, [q[0], q[1], b, a], MAVI); cokgen(B, [q[1], q[2], b], MAVI); cokgen(B, [q[2], q[3], a, b], MAVI); cokgen(B, [q[3], q[0], a], MAVI); }
  for (let i = 0; i < yel.length; i++) { const a = yel[i], b = yel[(i + 1) % yel.length]; cokgen(B, [Y(a), Y(b), Y(FENER, tepe)], MAVI); } sacak(B, SACAK, y1, '#23408a', { h: 0.3 });
  for (const q of [P1, P2, J]) { const u = q === J ? FENER : J, h = q === J ? tepe : 0, l = uz(q, u), n = [-(u[1] - q[1]) / l, (u[0] - q[0]) / l], w = 0.16; levhaUst(B, [[q[0] + n[0] * w, y1 + 0.06, q[1] + n[1] * w], [q[0] - n[0] * w, y1 + 0.06, q[1] - n[1] * w], [u[0] - n[0] * w, y1 + h + 0.06, u[1] - n[1] * w], [u[0] + n[0] * w, y1 + h + 0.06, u[1] + n[1] * w]], '#b9c4d6'); }
  { const n = 8, H = sirala(n, (k) => { const a = ((k + 0.5) / n) * 2 * Math.PI; return [FENER[0] + 2.9 * Math.cos(a), FENER[1] + 2.9 * Math.sin(a)]; }), K = duzen(H), t = y1 + 3.3; yuzler(K).forEach((f) => { bas(B, f, 0, f.L, y1 + 1.4, t, '#d8d6cf', { iz: { P: f.L - 0.05, w: f.L - 0.35, h: 0.95, alt: 0.75, kh: 1.9, cer: '#e9ebec' } }); }); K.forEach((a, i) => cokgen(B, [[a[0], t, a[1]], [K[(i + 1) % n][0], t, K[(i + 1) % n][1]], [FENER[0], t + 0.9, FENER[1]]], i % 2 ? '#cfd3d4' : '#e2e4e3', UST, TIP.PVC)); }
  // peron saçağı (batı kanadının önünde): pembe sac, demir direkler; doğu kanadında dar gölgelik
  const f0 = F[0], f1 = F[1], ys = y0 + 3.05; { const s0 = 0.4, s1 = f0.L - 1.2, D = 5.3; for (const [n, r, e] of [[UST, PEMBE, 0], [ALT, '#e2ddd2', -0.1]]) cokgen(B, [f0.P(s0, ys + 0.75 + e, 0), f0.P(s1, ys + 0.75 + e, 0), f0.P(s1, ys + e, D), f0.P(s0, ys + e, D)], r, n); bas(B, f0, s0, s1, ys - 0.24, ys, '#a84f57', { o: D, tip: TIP.METAL });
    for (const s of [s0, s1]) cokgen(B, [f0.P(s, ys + 0.75, 0), f0.P(s, ys, D), f0.P(s, ys - 0.2, D), f0.P(s, ys + 0.55, 0)], '#a84f57', [f0.d[0] * (s === s0 ? -1 : 1), 0, f0.d[1] * (s === s0 ? -1 : 1)], TIP.METAL);
    const n = m ? 4 : 5; for (let k = 0; k <= n; k++) { const s = s0 + 0.25 + ((s1 - s0 - 0.5) * k) / n, a = f0.P(s, 0, D - 0.3); B.boru([a[0], B.Y(a[0], a[2]), a[2]], [a[0], ys - 0.05, a[2]], 0.08, '#6f777c', { m: m ? 4 : 6 }); B.engel.push([a[0], a[2], a[0], a[2], 0.12]); } for (const t of [0.25, 0.75]) { const q = f0.P(s0 + (s1 - s0) * t, ys - 0.02, 2.6); B.kutu(q[0], q[2], 0.6, 0.09, q[1] - 0.05, q[1], '#fff6df', { U: f0.d, alt: true, ust: false, gece: [SICAK, 0.95] }); B.lamba.push(q); } }
  { const s0 = 1.6, s1 = f1.L - 1; cikma(B, f1, s0, s1, ys + 0.02, ys + 0.18, 1.5, '#d9d5ca', { tip: TIP.PVC, alt: true }); for (const t of [0.2, 0.5, 0.8]) { const q = f1.P(s0 + (s1 - s0) * t, ys, 0.9); B.kutu(q[0], q[2], 0.6, 0.09, q[1] - 0.06, q[1], '#fff6df', { U: f1.d, alt: true, ust: false, gece: [SICAK, 0.95] }); B.lamba.push(q); }
    const b = 1.15, w = yaziEn(b, 'OTOGAR'), s = 4.2; cikma(B, f1, s - 0.6, s + w + 0.6, y0 + 3.62, y0 + 5.32, 0.16, '#1d3f8f', { tip: TIP.PVC, alt: true }); yazi(B, f1, s, y0 + 3.9, b, 'OTOGAR', '#ffffff', 0.18, [SICAK, 0.85]); }
  // peron kaldırımı: avludan bir basamak yüksek
  const kal = (f, s0, s1, D) => { const P = [[s0, 0], [s1, 0], [s1, D], [s0, D]].map(([s, o]) => { const q = f.P(s, 0, o); return [q[0], q[2]]; }); B.alan(P, E + 0.15, benek('#b4aea1', 0.02)); B.bordur([P[1], P[2], P[3], P[0]], { h: E + 0.16, alt: 0, kal: 0.18, renk: '#c9c6bd' }); B.yurur(P, E + 0.15); };
  kal(f0, 0.2, f0.L - 0.6, 5.6); kal(f1, 1, f1.L - 0.4, 3.4);
}
const levhaUst = (B, N, renk) => cokgen(B, N, renk, UST, TIP.PVC);
function avlu(B) {
  const m = B.mobil; B.alan(AVLU, E, benek('#a19a8b', 0.035), { adim: m ? 16 : 8 }); B.yurur(AVLU, E);
  const bor = (P) => B.bordur(P, { h: E + 0.14, alt: -0.4, kal: 0.22, renk: '#b9b5ab' }); bor([AVLU[3], AVLU[2], AVLU[1], AVLU[0], ...AVLU.slice(14).reverse()]); bor(AVLU.slice(6, 9)); bor(AVLU.slice(10, 14));
  B.bordur(DOGU_DUVAR, { h: 1.1, kal: 0.25, renk: '#b3a995', ust: '#cfc7b6', engel: true });
  // peron çizgileri (soluk): iki otobüsün durduğu sıra
  for (let k = 0; k < 6; k++) { const a = T(-14.6 + k * 4.35, 12.6 - Math.min(k, 3) * 1.4 + Math.max(0, k - 3) * 2.2), u = [0.12, 0.993], P = [[-0.07, 0], [0.07, 0], [0.07, 12.5], [-0.07, 12.5]].map(([s, t]) => [a[0] + u[0] * t + u[1] * s, a[1] + u[1] * t - u[0] * s]); B.orts(P, E + 0.02, '#d6d2c4'); }
  // giriş: iki yolu ayıran çitli ada, kulübe, tak
  { const [a, b] = ADA, l = uz(a, b), c = ara(a, b, 0.5), U = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y = Math.max(B.Y(...a), B.Y(...b)); B.kutu(...c, l / 2, 0.75, y - 0.9, y + E + 0.2, '#b9b5ab', { U, ustRenk: '#6f7a45' }); B.kutu(...c, l / 2 - 0.5, 0.42, y + E, y + E + 0.95, '#4c5f35', { U, ustRenk: '#5b7040' }); B.engel.push([...a, ...b, 0.6]); }
  { const P = dunya(KULUBE, KUL), y = enUst(B, P) + 0.3; govde(B, P, (f, i) => bas(B, f, 0, f.L, y, y + 2.7, '#e6dfd0', { yere: true, iz: i === 3 ? null : { P: 2.2, w: 1.4, h: 1.2, alt: 0.95, kh: 2.7 } })); kirmaDik(B, KULUBE, KUL, y + 2.72, 0.45, 0.9, '#b8443f', '#933430'); }
  { const [a, , b] = TAK, f = yuz(a, b), y = Math.max(...TAK.map((q) => B.Y(...q))) + E + 5.1, r = '#5d656b'; for (const q of TAK) { B.kutu(...q, 0.16, 0.16, B.Y(...q) - 0.6, y + 1.5, r, { U: f.d }); B.kutu(...q, 0.42, 0.42, B.Y(...q) - 0.6, B.Y(...q) + E + 0.45, '#b9b5ab', { U: f.d }); B.engel.push([...q, ...q, 0.45]); }
    const c = ara(a, b, 0.5); for (const h of [0, 1.42]) B.kutu(...c, f.L / 2, 0.07, y + h, y + h + 0.12, r, { U: f.d, alt: true }); const n = m ? 6 : 12; for (let k = 0; k < n; k++) { const p = f.P((f.L * k) / n, y + (k % 2 ? 1.48 : 0.06)), q = f.P((f.L * (k + 1)) / n, y + (k % 2 ? 0.06 : 1.48)); B.boru(p, q, 0.035, r, { m: 3 }); }
    const w = yaziEn(0.95, 'OTOGAR'); for (const [g, o] of [[f, 6.9], [yuz(b, a), f.L - 6.9]]) { const s = o - w / 2; kare(B, g, s - 0.5, s + w + 0.5, y + 0.02, y + 1.52, '#1d3f8f', 0.1); yazi(B, g, s, y + 0.3, 0.95, 'OTOGAR', '#ffffff', 0.12, [SICAK, 0.85]); } }
  for (const [q, yon] of [[[-2356.6, -602.4], 0.6], [[-2300.4, -613.6], -1.4], [[-2402.6, -640], 1.6]]) direk(B, q, E, 8.5, yon);
}
// duran otobüsler: oyunun yol trafiğindeki şehirlerarası otobüs modeli (araclar-modeller.js, iç mekânsız); bütün otobüsler tek ağ takımı
async function otobusler(R, zemin, mobil) {
  try {
    const { aracModeliOlustur } = await import('./araclar-modeller.js'), { grup } = aracModeliOlustur('otobus', { ic: false, mobil, renk: '#f2f0e8', seritRenk: '#1e4b82' }), L = []; grup.updateMatrixWorld(true); grup.traverse((o) => { if (o.isMesh && o.visible) L.push(o); });
    const ucgen = L.reduce((t, o) => t + (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3, 0); if (L.length > 4 || ucgen > 5000) return; // model değişip ağırlaşırsa peron boş kalır
    const M = OTOBUS.map(([x, z, yon]) => { const s = Math.sin(yon), c = Math.cos(yon), h = (d) => zemin.y(x + s * d, z + c * d) + E, eg = Math.atan2(h(-3) - h(3), 6); return new THREE.Matrix4().compose(new THREE.Vector3(x, (h(3) + h(-3)) / 2 + 0.01, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(eg, yon, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); });
    for (const o of L) { const a = new THREE.InstancedMesh(o.geometry, o.material, M.length); M.forEach((q, i) => a.setMatrixAt(i, q.clone().multiply(o.matrixWorld))); a.name = 'patnos_otogar_otobus'; a.castShadow = !mobil && o.castShadow; a.receiveShadow = true; a.computeBoundingSphere(); R.grup.add(a); a.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += (ucgen * M.length) / L.length; } R.sayi.ucgen = Math.round(R.sayi.ucgen);
  } catch (h) { console.warn('patnos-otogar: otobüs modeli yüklenemedi', h?.message); }
}
export function patnosOtogarKur(zemin, { mobil = false } = {}) {
  const R = bolumKur('patnos_otogar', [['yapi', [-2350, -622], (B) => { for (const [x, z, yon] of OTOBUS) { const s = Math.sin(yon) * 4.6, c = Math.cos(yon) * 4.6; B.engel.push([x - s, z - c, x + s, z + c, 1.3]); } terminal(B); avlu(B); }]], zemin, mobil); R.hazir = otobusler(R, zemin, mobil); return R;
}
