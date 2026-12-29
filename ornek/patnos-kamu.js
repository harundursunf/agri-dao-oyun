// Patnos'un merkezindeki ve dönel kavşağının çevresindeki büyük binalar (kodla çizim). Batı yolu boyundaki yerleşkeler ve spor tesisleri burada değil.
//   PATNOS_KAMU_YER | patnosKamuVeri(sehir): dunyaKur'dan önce | patnosKamuBos(x, z) | patnosKamuKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: Nisan 2025 tarihli uydu görüntüsü (tabanlar ve damlar, ±1 m; dam kayması düzeltildi) ve kullanıcının verdiği videolar (havadan 2025 yazı ve güzü, araç kamerası Nisan 2025): kat sayısı, cephe düzeni, renkler.
//   1 lacivert-gri damlı geniş taş bina (−526, −402) · 2 krem yüksek bina (−531, −499) · 3 yanındaki alçak, şeftali rengi yapı (−489, −485) · 4 (−125, −30) artık burada değil: 100. Yıl İlkokulu, patnos-yuzyil.js
//   5 bitmemiş büyük beton yapı (−194, −202), etrafı mavi sac perdeli · 6 (−216, 707) artık burada değil: 75. Yıl Ortaokulu, patnos-yetmisbes.js
// TAHMİN: yükseklikler (gölgeden, ±1,5 m), pencere sayıları, videoda görünmeyen yüzler (1'in kuzeyi, 2'nin doğusu ve kuzeyi), kapıların yeri, 5'in çelik iskeletinin aralığı ve vinç boyu.
//   Yapıların adı yazılmaz: tabela ve arma yok, yalnız iki bayrak direği.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { TIP, kodUV, cepheKayit, cepheMalzemesi } from './bina-cephe.js';
import { Orgu, bolumKur as hamKur, icinde, sirala, uz, ara, orta, SICAK, cerceve, dik, dunya, yuz, yuzler, levha, kare, donel, parkLambasi, bayrak, patnosMi, duzYaz, yerAc, duvarAyikla, yolOturt, yolIt, renkAl } from './patnos-park.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
// ==================== cephe: kasaba evlerinin malzemesi (bina-cephe.js) büyük yapılarda ====================
//   Pencereler üçgen değil: duvarın köşelerine yazılan kodla gölgelendiricide çizilir; geometri olarak yalnız söve ve denizlik eklenir (telefonda onlar da yok).
class Cephe extends Orgu {
  cok(N, renk, dis, { kod, nk = null } = {}) { const k0 = this.p.length / 3; super.cok(N, renk, dis, { nk }); if (this.p.length / 3 === k0) return; N.forEach((_, i) => { const u = kodUV(...kod(i)), j = (k0 + i) * 2; this.u[j] = u[0]; this.u[j + 1] = u[1]; }); }
}
function bas(B, F, a, b, y0, y1, o, renk, { K = 0, s0 = 0, tip = TIP.SIVA, nB = 0, kot = y0 } = {}) { if (b - a < 0.01 || y1 - y0 < 0.01) return; const Q = [[a, y0], [b, y0], [b, y1], [a, y1]]; B.C.cok(Q.map(([s, y]) => F.P(s, y, o)), renk, F.n, { kod: (i) => [K, Q[i][0] - s0, tip, nB, Q[i][1] - kot] }); }
const parca = (B, F, a, b, y0, y1, renk, o = 0.03, tip = TIP.SIVA) => bas(B, F, a, b, y0, y1, o, renk, { tip, kot: y0 - 0.5 });
const cokgen = (B, N, renk, dis, tip = TIP.SIVA) => B.C.cok(N, renk, dis, { kod: () => [0, 40, tip, 0, 5] });
// eğik ya da yatay düzlem: doku kaymasın diye kod dünya konumundan
const duzlem = (B, N, renk, dis, tip = TIP.DAM) => B.C.cok(N, renk, dis, { kod: (i) => [0, ((N[i][0] % 300) + 300) % 300, tip, 0, (((N[i][2] % 80) + 80) % 80) + 5] });
// duvarı kaydeder; pencere düzeni izgara() ile sonradan gelir, duvarBas çizer. askida: yerden başlamayan (altı açık) duvar
function duvarKaydet(B, F, y0, ust, renk, { tip = TIP.SIVA, askida = false } = {}) { let alt = y0; if (!askida) { const n = Math.max(1, Math.ceil(F.L / 4)); for (let i = 0; i <= n; i++) { const w = F.P((F.L * i) / n, 0); alt = Math.min(alt, B.Y(w[0], w[2]) - 0.6); } } F.duvar = { y0, ust, alt, renk, tip, iz: null, ek: [], kes: [] }; B.duvarL.push(F); }
function duvarBas(B) {
  for (const F of B.duvarL) {
    const { y0, ust, alt, renk, tip, iz, ek, kes } = F.duvar, K = iz ? cepheKayit({ P: iz.P, W: iz.w, H: iz.h, alt: iz.alt, katY: iz.kh, zY: iz.kh, bAr: 1, cerceve: iz.cerceve, stil: iz.stil }) : 0, o = { K, s0: iz?.pay ?? 0, tip, nB: iz?.n ?? 0, kot: y0 }, sade = { ...o, K: 0, nB: 0 };
    if (!iz) bas(B, F, 0, F.L, alt, ust, 0, renk, sade); else {
      const yokMu = (s, k) => { const y = y0 + k * iz.kh + iz.alt; return !!iz.atla?.(s, k) || kes.some(([a, b, c, e]) => s + iz.w / 2 + 0.12 > a && s - iz.w / 2 - 0.12 < b && y + iz.h > c && y < e); };
      for (let k = 0; k < iz.kat; k++) for (let e = 0; e < iz.n; e++) { const s = iz.pay + (e + 0.5) * iz.P; if (!yokMu(s, k) && iz.sove) cevre(B, F, s, y0 + k * iz.kh + iz.alt, iz.w, iz.h, iz.sove, iz.so ?? 0); }
      const tepe = y0 + iz.kat * iz.kh, sinir = ust > tepe + iz.alt - 0.15 ? tepe : ust; let bek = alt;
      for (let k = 0; k < iz.kat; k++) { const yok = Array.from({ length: iz.n }, (_, e) => yokMu(iz.pay + (e + 0.5) * iz.P, k)); if (!yok.some(Boolean)) continue; const a0 = k ? y0 + k * iz.kh : alt, a1 = k === iz.kat - 1 ? sinir : y0 + (k + 1) * iz.kh;
        if (a0 > bek) bas(B, F, 0, F.L, bek, a0, 0, renk, o); for (let e = 0; e < iz.n; ) { let j = e; while (j < iz.n && yok[j] === yok[e]) j++; bas(B, F, e ? iz.pay + e * iz.P : 0, j === iz.n ? F.L : iz.pay + j * iz.P, a0, a1, 0, renk, yok[e] ? sade : o); e = j; } bek = a1; }
      if (sinir > bek) bas(B, F, 0, F.L, bek, sinir, 0, renk, o); if (ust > sinir) bas(B, F, 0, F.L, sinir, ust, 0, renk, sade);
    }
    for (const [a, b, c, d, r, oo] of ek) bas(B, F, a, b, c, d, oo, r, c < y0 + 0.4 && d < y0 + 1.3 ? { ...sade, kot: c - 0.6 } : o); // etek bandında pencere yok, yüksek panoda pencereler sürer
  }
}
// pencerenin çevresi: iki yan ve üst söve, öne çıkan denizlik (yalnız bilgisayarda)
function cevre(B, F, s, y, w, h, sove, o = 0, k = 0.1) {
  if (B.mobil) return; const a = s - w / 2, b = s + w / 2, d = o + 0.05; parca(B, F, a - k, a, y - 0.06, y + h + k, sove, d); parca(B, F, b, b + k, y - 0.06, y + h + k, sove, d); parca(B, F, a, b, y + h, y + h + k, sove, d); parca(B, F, a - k, b + k, y - 0.1, y, sove, d + 0.04);
}
function izgara(B, F, { kat, kh, n, P, pay = 0, w, h, alt = 1.05, atla, stil = 1, cerceve: c = '#f1efe9', sove = '#f3f1ec', so }) { const D = F.duvar; if (!D || D.iz || n < 1) return; D.iz = { kat, kh, n, P, pay, w, h: Math.min(h, kh - alt - 0.2), alt, atla, stil, cerceve: c, sove, so }; }
function tekPencere(B, F, s, y, w, h, { stil = 1, cerceve: c = '#f1efe9', sove = '#f3f1ec', o = 0.045 } = {}) { const P = w + 0.5, K = cepheKayit({ P, W: w, H: h, alt: 1, katY: h + 1.6, zY: 0.5, bAr: 1, cerceve: c, stil }); bas(B, F, s - w / 2, s + w / 2, y, y + h, o, sove, { K, s0: s - P / 2, nB: 1, kot: y - 1.5 }); cevre(B, F, s, y, w, h, sove); }
function camKapi(B, F, s0, s1, y0, y1, { cerceve: c = '#e8eae9', kanat = 0.95, o = 0.06 } = {}) { const n = Math.max(1, Math.round((s1 - s0) / kanat)), P = (s1 - s0) / n, K = cepheKayit({ P, W: P - 0.03, H: y1 - y0 - 0.05, alt: 0, katY: y1 - y0 + 1, zY: 0.5, bAr: 1, cerceve: c, stil: 1 }); F.duvar?.kes.push([s0, s1, y0, y1]); bas(B, F, s0, s1, y0, y1, o, c, { K, s0, nB: n, kot: y0 - 0.5 }); }
// kapı önü: sahanlık ve toprağa inen basamaklar; yaya üstünde yürür
function basamak(B, F, s, en, derin, y0, renk = ['#c6c0b4', '#bdb7ab']) {
  const o = (v) => { const p = F.P(s, 0, v); return [p[0], p[2]]; }, uc = o(derin + 0.6), yer = Math.min(B.Y(...o(derin * 0.5)), B.Y(...uc)), g = Math.max(0.04, y0 - B.Y(...uc)), n = Math.min(9, Math.max(1, Math.ceil(g / 0.18))), D = 0.3;
  for (let i = 0; i < n; i++) { const d = derin + i * D; B.kutu(...o(d / 2), en + i * 0.02, d / 2, yer - 0.5, y0 - (g * i) / n - 0.015, renk[i % 2], { U: F.d }); }
  const f = (x, z) => { const dx = x - F.a[0], dz = z - F.a[1], a = dx * F.d[0] + dz * F.d[1], v = dx * F.n[0] + dz * F.n[2]; return Math.abs(a - s) < en && v > 0 && v < derin + (n - 1) * D ? y0 - (v <= derin ? 0 : (g * Math.ceil((v - derin) / D)) / n) : null; }; f.yer = [o(derin / 2)]; B.yuru.push(f);
}
// nervürlü sac kırma dam; alin: saçak alnının boyu
function kirma(B, W, [a, b, c, d], y, sacak, yuk, renk, alt, alin = 0.3) {
  const x0 = a - sacak, z0 = b - sacak, x1 = c + sacak, z1 = d + sacak, uzun = x1 - x0 >= z1 - z0, g = Math.min(x1 - x0, z1 - z0) / 2, xo = (x0 + x1) / 2, zo = (z0 + z1) / 2, q = (u, v, h = 0) => { const w = W(u, v); return [w[0], y + h, w[1]]; };
  const T0 = uzun ? [x0 + g, zo] : [xo, z0 + g], T1 = uzun ? [x1 - g, zo] : [xo, z1 - g], K = dik([x0, z0, x1, z1]), t = (p) => q(...p, yuk), k = K.map((p) => q(...p));
  const YZ = uzun ? [[k[0], k[1], t(T1), t(T0)], [k[1], k[2], t(T1)], [k[2], k[3], t(T0), t(T1)], [k[3], k[0], t(T0)]] : [[k[0], k[1], t(T1)], [k[1], k[2], t(T0), t(T1)], [k[2], k[3], t(T0)], [k[3], k[0], t(T1), t(T0)]];
  YZ.forEach((N, i) => { cokgen(B, N, renk, UST, TIP.SAC); const F = yuz(W(...K[i]), W(...K[(i + 1) % 4])); parca(B, F, 0, F.L, y - alin, y, alt, 0, TIP.METAL); }); cokgen(B, K.map((p) => q(...p, -alin)), '#d9d4c9', ALT, TIP.PVC);
}
let ortak = null;
function malzeme(mobil) {
  if (ortak?.mobil === mobil) return ortak; const bos = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const oz = { vertexColors: true, map: bos }, uGece = { value: 0 }, m = cepheMalzemesi(AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.88 }), { mobil }), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { once.call(m, sh, r); sh.uniforms.uGece = uGece; }; m.customProgramCacheKey = () => anahtar() + '|patnos-kamu'; return (ortak = { mobil, m, uGece }); // cephe gölgelendiricisi geceyi uGece'den okur
}
// patnos-park.js'teki bolumKur + bölüm başına cephe ağı; metal ağı yok (bölüm başına iki çizim)
function bolumKur(ad, BOLUM, zemin, mobil) {
  const L = [], R = hamKur(ad, BOLUM.map(([ek, o, ciz]) => [ek, o, (B) => { B.M = B.A; B.C = new Cephe(); B.duvarL = []; ciz(B); duvarBas(B); if (B.C.i.length) L.push([ek, o, B.C]); }]), zemin, mobil), { m, uGece } = malzeme(mobil);
  for (const [ek, [x, z], C] of L) { const K = [x, zemin.y(x, z), z], o = new THREE.Mesh(C.geo(K), m); o.name = `${ad}_${ek}_cephe`; o.position.set(...K); o.castShadow = !mobil; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; R.grup.add(o); o.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += C.i.length / 3; }
  const gece = R.geceAyarla; return { ...R, geceAyarla: (g = 0) => { gece(g); uGece.value = g; } };
}

// ==================== yerler ====================
const RW = cerceve([-526.3, -402.4], 9.6), RR = [[-32.6, -9.4, 32.6, 6.3], [-43, -11.6, -32.6, 12.1], [32.6, -11.6, 43, 12.1]], RO = [-9.6, 6.3, 10.8, 17.4]; // resmî taş bina: ana kol, iki uç, ortadaki çıkma
const KW = cerceve([-545.6, -518.1], 8.7), KR = [0.6, 0.6, 28.2, 37.2], TW = cerceve([-488.9, -485.4], 13.5), TR = [[-14.4, -15.8, 4.6, 15.8], [4.6, -20.8, 13, 17]];
const IW = cerceve([-194.05, -202], 25.5), IR = [-43, -24.6, 62.5, 24.6], IB = [-62.5, -29, -43, 24.6];
const AVLU = [[-577.2, -408], [-577, -374.4], [-563, -359], [-540.5, -344], [-509, -328.2], [-503.8, -325.6], [-499.6, -327.4], [-485.6, -371], [-475.8, -412.4], [-577.4, -429.2]], BETON = [[-577, -408], [-577, -386], [-570.5, -384], [-563, -367], [-552, -354], [-540, -346.5], [-520, -339], [-510, -341], [-495.6, -341.6], [-486.2, -371], [-476.2, -412.2], [-577.2, -428.9]];
const AVLU_AGAC = [[-568.9, -382.6], [-566.6, -374.2], [-561.1, -366.9], [-555.3, -360.3], [-548.6, -355], [-540.6, -350.8]];
const PERDE = [[-64.1, 26.2], [63, 26.2]].map((q) => IW(...q)), PERDE_B = [[-64.1, 26.2], [-64.1, -30]].map((q) => IW(...q));
const TABAN = { tas0: dunya(RW, RR[0]), tas1: dunya(RW, RR[1]), tas2: dunya(RW, RR[2]), krem: dunya(KW, KR), alcak0: dunya(TW, TR[0]), alcak1: dunya(TW, TR[1]), beton0: dunya(IW, IR), beton1: dunya(IW, IB) };
const IALAN = dunya(IW, [-64.3, -30.2, 63.2, 26.4]), KALAN = dunya(KW, [-3, -4, 30, 42]);
export const PATNOS_KAMU_YER = [{ x: -526, z: -420, r: 115 }, { x: -165, z: -120, r: 145 }];
const T = Object.values(TABAN), BOS = [...T, dunya(RW, RO), AVLU, IALAN];
export const patnosKamuBos = (x, z) => ((x > -580 && x < -472 && z > -530 && z < -322) || (x > -270 && x < -80 && z > -260 && z < 10)) && BOS.some((p) => icinde(x, z, p));
export function patnosKamuVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosKamu) return 0; sehir.patnosKamu = true; const n = yerAc(sehir, 'kamu', TABAN, { temiz: [dunya(RW, RO), AVLU, IALAN] }); duvarAyikla(sehir, patnosKamuBos);
  yolOturt(sehir, [[[-116.7, -204.9], [-134.3, -169.5], [-149.9, -137.1]]]); yolIt(sehir, [IALAN, AVLU, ...T.slice(0, 6)]); // otomatik oturtmada yapının içine kayan dar sokaklar dışarı alınır
  (sehir.sehirZemin ??= []).push({ p: duzYaz(AVLU), t: 'bahce' }, ...[BETON, IALAN, KALAN].map((p) => ({ p: duzYaz(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(duzYaz(AVLU), duzYaz(IALAN)); (sehir.mahalleAgac ??= []).push(...AVLU_AGAC.map(([x, z], i) => [x, z, 1, 4.2 + (i % 3) * 0.4])); return n;
}

// ==================== çizim ====================
const enUst = (B, P) => Math.max(...P.map((q, i) => Math.max(B.Y(...q), B.Y(...ara(q, P[(i + 1) % P.length], 0.5)))));
// öne çıkan yatay silme: alın, üst ve alt yüz
function silme(B, F, s0, s1, y0, y1, o, renk) { parca(B, F, s0, s1, y0, y1, renk, o, TIP.MERMER); if (o < 0.08) return; cokgen(B, [F.P(s0, y1, 0), F.P(s1, y1, 0), F.P(s1, y1, o), F.P(s0, y1, o)], renk, UST, TIP.MERMER); if (!B.mobil) cokgen(B, [F.P(s0, y0, 0), F.P(s1, y0, 0), F.P(s1, y0, o), F.P(s0, y0, o)], renk, ALT, TIP.MERMER); }
// iç içe geçen bölümler: R[i] duvarı; başka bölümün içinde kalan pencere ve süs çizilmez. ciz(F, i, k, acik(s, y))
function govde(B, W, R, H, y0, renk, ciz, ek = {}) { const Q = R.map((r) => dunya(W, r)); return Q.map((P, i) => yuzler(P).map((F, k) => { duvarKaydet(B, F, y0, y0 + H[i], renk, ek); B.engel.push([...F.a, ...F.b, 0.15]); const acik = (s, y = 0) => { const w = F.P(s, 0, 0.4); return !Q.some((q, j) => j !== i && y < H[j] - 0.5 && icinde(w[0], w[2], q)); }; ciz(F, i, k, acik); return F; })); }

// 1: koyu gri taş bodrum, iki kat boyu düşey kanatçıklı pencere bandı, üstte çekme kat, geniş beyaz saçak, lacivert-gri kırma dam
function tasBina(B) {
  const m = B.mobil, W = RW, y0 = enUst(B, dunya(W, [-43, -11.6, 43, 17.4])) + 0.25, kh = 3.9, h = 15.6, DU = '#cdb9a2', KANAT = '#bda78e', KOYU = '#5a554e', DAM = '#465062', SAC = '#efede8', dizi = (F, acik, yk, kat, y1) => { // yk: duvarın başladığı kat
    const n = Math.max(1, Math.round(F.L / 2.7)), P = F.L / n, gor = (e, y = 5) => acik((e + 0.5) * P, y) && acik((e + 0.12) * P, y) && acik((e + 0.88) * P, y), t = y0 - yk; izgara(B, F, { kat, kh, n, P, w: 1.35, h: 2, alt: 1.05, so: 0.03, sove: null, atla: (s, k) => !gor(Math.floor(s / P), k * kh + yk + 0.5) });
    for (let e = 0; e < n; ) { if (!gor(e)) { e++; continue; } let j = e; while (j < n && gor(j)) j++; const a = e * P, b = j * P; if (!yk) { F.duvar.ek.push([a, b, y0 - 0.5, y0 + 4.05, '#8b8882', 0.02]); silme(B, F, a, b, y0 + 4.05, y0 + 4.4, 0.14, SAC); } F.duvar.ek.push([a + 0.3, b - 0.3, y0 + 4.6, y0 + 11.35, KOYU, 0.02]); silme(B, F, a, b, y0 + 11.5, y0 + 11.95, m ? 0.05 : 0.55, '#8f7d69');
      for (let q = e; q <= j; q++) { const s = Math.min(b - 0.16, Math.max(a + 0.16, q * P)); if (m) { parca(B, F, s - 0.18, s + 0.18, y0 + 4.4, y0 + 11.5, KANAT, 0.06); continue; } const c = F.P(s, 0, 0.24); B.kutu(c[0], c[2], 0.15, 0.24, y0 + 4.4, y0 + 11.5, KANAT, { U: F.d, ust: false }); if (q < j) { const o = F.P(s + P / 2, 0, 0.16); B.kutu(o[0], o[2], 0.05, 0.12, y0 + 4.6, y0 + 11.4, '#a8947c', { U: F.d, ust: false }); } } if (!m) for (let q = e; q < j; q++) { const s = (q + 0.5) * P; cevre(B, F, s, y0 + 3 * kh + 1.05, 1.35, 2, '#f3f1ec', 0.02); if (!yk) cevre(B, F, s, y0 + 1.05, 1.35, 2, '#f3f1ec', 0.02); } e = j; }
  };
  const L = govde(B, W, RR, [h, h, h], y0, DU, (F, i, k, acik) => dizi(F, acik, 0, 4)); // orta çıkma ana kolun güney yüzünü üst katlarda örter
  { const P = dunya(W, RO), t = y0 + 4.2; yuzler(P).forEach((F, k) => { if (k === 2) return; duvarKaydet(B, F, y0 + kh, y0 + h, DU, { askida: true }); dizi(F, () => true, kh, 3); }); cokgen(B, P.map((q) => [q[0], y0 + kh, q[1]]), '#d8d0c2', ALT, TIP.SIVA);
    for (const u of [-8.8, -2.9, 3.9, 10]) for (const v of [16.6, 11]) { const q = W(u, v); B.kutu(...q, 0.38, 0.38, B.Y(...q) - 0.6, t, '#c3b29b', { U: W.U, ust: false }); B.engel.push([...q, ...q, 0.45]); } const F = L[0][0], s = F.L / 2 + 0.6; camKapi(B, F, s - 3, s + 3, y0, y0 + 2.9); basamak(B, F, s, 4.4, 2.4, y0); for (const d of [-6, 6]) B.lamba.push(F.P(s + d, y0 + 3.4, 5)); B.kutu(...W(0.6, 11.8), 3.5, 0.16, y0 + 3.74, y0 + 3.88, '#fff4dc', { U: W.U, alt: true, gece: [SICAK, 0.95] }); }
  kirma(B, W, [RR[0][0] - 4, RR[0][1], RR[0][2] + 4, RR[0][3]], y0 + h + 0.45, 1.25, 3.4, DAM, SAC, 0.45); kirma(B, W, RR[1], y0 + h + 0.47, 1.25, 2.7, DAM, SAC, 0.45); kirma(B, W, RR[2], y0 + h + 0.47, 1.25, 2.7, DAM, SAC, 0.45); kirma(B, W, [RO[0], RO[1] - 8, RO[2], RO[3]], y0 + h + 0.46, 1.25, 4, DAM, SAC, 0.45);
  for (const u of [-38, 38]) { const c = [u - 3, -7.5, u + 3, -1.5], y = y0 + h + 1.2; yuzler(dunya(W, c)).forEach((F) => { parca(B, F, 0, F.L, y, y + 2.6, '#c9b49c', 0); for (const s of [1.7, 4.3]) tekPencere(B, F, s, y + 1.5, 1.2, 0.8); }); kirma(B, W, c, y + 2.95, 1.3, 1.4, DAM, SAC, 0.35); }
  // avlu: beton döşeme, güneybatı kenarında yeşil şerit, alçak taş duvar, bayrak
  B.alan(AVLU, 0.1, '#6a7a3a'); B.alan(BETON, 0.16, (q) => { const t = (Math.sin(q[0] * 0.21) + Math.sin(q[2] * 0.27 + 1)) * 0.02; return renkAl('#b7b1a4').map((v) => v + t); }, { adim: 8 }); B.bordur(AVLU.slice(0, 6), { h: 1.05, kal: 0.35, renk: '#b9ad9b', ust: '#d5ccbd', engel: true }); B.bordur([...AVLU.slice(6), AVLU[0]], { h: 1.05, kal: 0.35, renk: '#b9ad9b', ust: '#d5ccbd', engel: true }); bayrak(B, [-523.6, -369], 11, 1.8, 0.5, 0.16); for (const q of [[-556, -376], [-534, -353], [-505, -350], [-497, -378]]) parkLambasi(B, q, 0.16, 5);
}
// 2: krem yüksek bina: öne ve yukarı çıkan köşe ayakları, dar uzun yarık pencereler, üstünde ve altında küçük pencere sırası
function kremBina(B) {
  const m = B.mobil, W = KW, y0 = enUst(B, dunya(W, KR)) + 0.3, D = '#ece4cf', G = [1.7, 1.7, 27.1, 36.1], h = 25, CAM = '#262d33', cam = (F, s, w, a, b, g = 0.1) => { if (!m) parca(B, F, s - w / 2 - 0.14, s + w / 2 + 0.14, y0 + a - 0.14, y0 + b + 0.14, '#f7f3e8', 0.04, TIP.MERMER); kare(B, F, s - w / 2, s + w / 2, y0 + a, y0 + b, CAM, 0.07, [SICAK, g], B.A); if (!m) for (let y = a + 1.6; y < b - 0.8; y += 1.6) kare(B, F, s - w / 2, s + w / 2, y0 + y, y0 + y + 0.07, '#5b646b', 0.085, undefined, B.A); };
  const P = yuzler(dunya(W, G)); P.forEach((F, k) => { duvarKaydet(B, F, y0, y0 + h, D); F.duvar.ek.push([0, F.L, y0 - 0.5, y0 + 1.1, '#77736d', 0.03]); const uzun = k % 2, a = uzun ? 4 : 3.4, b = F.L - a;
    if (!uzun) for (let e = 0; e < 8; e++) { const s = a + ((b - a) * (e + 0.5)) / 8; cam(F, s, 0.95, 8.4, 18.6, 0.16); tekPencere(B, F, s, y0 + 3.4, 1.1, 1.7); tekPencere(B, F, s, y0 + 21, 1.1, 1.7); }
    else { const c = F.L / 2; cam(F, c, 2.2, 3, 23.4, 0.2); for (const [s0, s1] of [[4.1, 12.1], [F.L - 12.1, F.L - 4.1]]) { parca(B, F, s0 - 0.2, s1 + 0.2, y0 + 7.9, y0 + 19.1, '#f7f3e8', 0.03); for (let e = 0; e < 5; e++) { const s = s0 + ((s1 - s0) * (e + 0.5)) / 5; cam(F, s, 0.95, 8.4, 18.6, 0.16); tekPencere(B, F, s, y0 + 3.4, 1.1, 1.7); tekPencere(B, F, s, y0 + 21, 1.1, 1.7); } } } B.engel.push([...F.a, ...F.b, 0.3]); });
  const ayak = [[0.6, 0.6, 5, 5], [23.8, 0.6, 28.2, 5], [23.8, 32.8, 28.2, 37.2], [0.6, 32.8, 5, 37.2], [0.6, 14.4, 2.6, 16.9], [0.6, 20.9, 2.6, 23.4], [26.2, 14.4, 28.2, 16.9], [26.2, 20.9, 28.2, 23.4]]; ayak.forEach((r, i) => { const yk = i < 4 ? 26.6 : 25.6; yuzler(dunya(W, r)).forEach((F) => { duvarKaydet(B, F, y0, y0 + yk, '#f1ead7'); F.duvar.ek.push([0, F.L, y0 - 0.5, y0 + 1.1, '#77736d', 0.03]); }); duzlem(B, dunya(W, r).map((q) => [q[0], y0 + yk, q[1]]), '#e9e5da', UST, TIP.SIVA); });
  kirma(B, W, [2.2, 2.2, 26.6, 35.6], y0 + h + 0.3, 0.3, 1.5, '#e6ecef', '#dfe3e2', 0.35); const F = P[3], s = F.L / 2; camKapi(B, F, s - 1.7, s + 1.7, y0, y0 + 2.7, { o: 0.1 }); const c = F.P(s, 0, 1.6); B.kutu(c[0], c[2], 3, 1.6, y0 + 3, y0 + 3.3, '#d9d2c2', { U: F.d, alt: true }); for (const d of [-2.6, 2.6]) { const q = F.P(s + d, 0, 2.8); B.kutu(q[0], q[2], 0.18, 0.18, B.Y(q[0], q[2]) - 0.5, y0 + 3, '#d9d2c2', { U: F.d, ust: false }); B.engel.push([q[0], q[2], q[0], q[2], 0.25]); } basamak(B, F, s, 2.8, 3, y0); B.lamba.push(F.P(s, y0 + 2.8, 2)); bayrak(B, W(-6, 30), 10, 1.6, 2.4);
}
// 3: alçak, tek eğimli beyaz damlı şeftali rengi yapı; doğusunda ters eğimli dar ek
function alcakYapi(B) {
  const W = TW, y0 = enUst(B, dunya(W, [-14.4, -20.8, 13, 17])) + 0.2, DU = '#d9a88b', H = [[6.2, 8.8], [7.2, 5.6]]; TR.forEach((r, i) => { const [ha, hb] = H[i], P = dunya(W, r), al = Math.min(ha, hb); yuzler(P).forEach((F, k) => { const yk = k === 1 ? hb : k === 3 ? ha : al; duvarKaydet(B, F, y0, y0 + yk, DU); B.engel.push([...F.a, ...F.b, 0.15]); F.duvar.ek.push([0, F.L, y0 - 0.5, y0 + 0.7, '#b9ae9f', 0.03]); if (k % 2 === 0) { const sol = k === 0 ? ha : hb, sag = k === 0 ? hb : ha; cokgen(B, [F.P(0, y0 + al), F.P(F.L, y0 + al), F.P(F.L, y0 + sag), F.P(0, y0 + sol)], DU, F.n); if (i === 0) { const n = 7; for (let e = 0; e < n; e++) tekPencere(B, F, 2 + ((F.L - 4) * (e + 0.5)) / n, y0 + 3, 1, 1.5); } else tekPencere(B, F, F.L / 2, y0 + 2.6, 1.4, 1.4); } else if ((i === 0) === (k === 3)) { const n = Math.round(F.L / 4.2); for (let e = 0; e < n; e++) tekPencere(B, F, (F.L * (e + 0.5)) / n, y0 + 2.6, 1.3, 1.4); } });
    const [a, b, c, d] = r, s = 0.5, eg = (hb - ha) / (c - a), q = (u, v, o = 0) => { const w = W(u, v); return [w[0], y0 + ha + eg * (u - a) + 0.22 + o, w[1]]; }, a1 = i ? a : a - s, c1 = i ? c + s : c + 0.15, K = dik([a1, b - s, c1, d + s]); cokgen(B, K.map((p) => q(...p)), '#eceff0', UST, TIP.SAC); cokgen(B, K.map((p) => q(...p, -0.24)), '#d9d4c9', ALT, TIP.PVC); K.forEach((p, j) => { const o = K[(j + 1) % 4], F = yuz(W(...p), W(...o)); cokgen(B, [q(...p, -0.24), q(...o, -0.24), q(...o), q(...p)], '#dfe3e4', F.n, TIP.METAL); }); });
  const F = yuz(W(13, 17), W(13, -20.8)); parca(B, F, 14, 18, y0, y0 + 3.2, '#7c868d', 0.05, TIP.KEPENK); parca(B, F, 22, 23.2, y0, y0 + 2.2, '#6a747b', 0.05, TIP.METAL);
}
// 4: L biçimli bina 100. Yıl İlkokulu çıktı; fotoğrafından patnos-yuzyil.js çizer
// 5: bitmemiş beton yapı: geri çekik kolonlu zemin kat, penceresiz beton bant, üstte açıkta kolonlar ve çelik iskelet, sarı vinç, mavi sac perde
function insaat(B) {
  const m = B.mobil, W = IW, y0 = enUst(B, dunya(W, [-62.5, -29, 62.5, 24.6])) + 0.1, U = W.U, BET = ['#b4b0a7', '#a9a59c', '#bdb8ae'], DOS = 12.1, k = (u, v, a, b, h0, h1, r, o) => B.kutu(...W(u, v), a, b, y0 + h0, y0 + h1, r, { U, ...o }), p3 = (u, v, h) => { const w = W(u, v); return [w[0], y0 + h, w[1]]; };
  for (const [i, r] of [IR, IB].entries()) { const [a, b, c, d] = r; k((a + c) / 2, (b + d) / 2, (c - a) / 2 - 3, (d - b) / 2 - 3, -1, 4.5, '#3b3d3f', { ust: false }); // zemin kat karanlık
    yuzler(dunya(W, r)).forEach((F, e) => { if ((i === 0 && e === 3) || (i === 1 && e === 1 && false)) return; const n = Math.max(1, Math.round(F.L / 7.5)); for (let s = 0; s < n; s++) bas(B, F, (F.L * s) / n, (F.L * (s + 1)) / n, y0 + 4.4, y0 + 12.6, 0, BET[(s * 2 + e) % 3], { tip: TIP.BETON, kot: y0 }); if (!m) { for (let s = 1; s < n; s++) parca(B, F, (F.L * s) / n - 0.04, (F.L * s) / n + 0.04, y0 + 4.4, y0 + 12.6, '#8b877f', 0.012, TIP.BETON); parca(B, F, 0, F.L, y0 + 8.45, y0 + 8.53, '#8f8b83', 0.012, TIP.BETON); } const N = [F.n[0] * -0.25, F.n[2] * -0.25], q = (s, o, y) => F.P(s, y, o); if (!m) cokgen(B, [q(0, 0, y0 + 12.6), q(F.L, 0, y0 + 12.6), q(F.L, -0.3, y0 + 12.6), q(0, -0.3, y0 + 12.6)], '#c4bfb5', UST, TIP.BETON);
      B.engel.push([...F.a, ...F.b, 0.3]); for (let s = 0; s <= n; s += m ? 2 : 1) { const w = F.P(Math.min(F.L - 0.5, Math.max(0.5, (F.L * s) / n)), 0, -0.6); B.kutu(w[0], w[2], 0.32, 0.32, B.Y(w[0], w[2]) - 0.6, y0 + 4.5, '#9d998f', { U: F.d, ust: false }); } });
    cokgen(B, dunya(W, r).map((q) => [q[0], y0 + 4.4, q[1]]), '#77736b', ALT, TIP.BETON); duzlem(B, dunya(W, r).map((q) => [q[0], y0 + (i ? 12.55 : DOS), q[1]]), i ? '#c0bbb0' : '#aca89d', UST, TIP.BETON); }
  for (const [a, b, c, d] of [[-40, -10.5, -33.5, 4.7], [30, -8.5, 36.5, 6.8]]) { cokgen(B, dunya(W, [a, b, c, d]).map((q) => [q[0], y0 + DOS + 0.03, q[1]]), '#26282a', UST, TIP.BOS); if (!m) dunya(W, [a, b, c, d]).forEach((q, i, L) => { const F = yuz(q, L[(i + 1) % 4]), o = ara(F.a, F.b, 0.5); B.kutu(...o, F.L / 2, 0.12, y0 + DOS, y0 + DOS + 0.35, '#b9b4aa', { U: F.d }); }); } // ışıklıklar
  for (const [u, v] of [[-58, -20], [-49.5, -21.5], [-57.5, -8.5], [-49, -10], [-58, 3], [-49.5, 2], [-57.5, 15], [-48.5, 14.5]]) donel(B, W(u, v), y0 + 12.55, [[2.5, 0], [2.3, 0.28], [1.4, 0.42], [0, 0.45]], '#cbc6bb', { m: m ? 7 : 14, G: B.A }); // batı damındaki yuvarlak kabartılar
  // ortadaki yükseltilmiş çerçeve: iki döşeme, açıkta kolonlar; öbür açıkta kolon öbekleri
  for (const [a, b, c, d, L] of [[-9.8, -5, 15, 12, [15.3, 18.5]], [20, -20, 36, -11, [15.3]], [-36, -22, -24, -13.5, [15.2]]]) { L.forEach((h) => k((a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, h - 0.32, h, '#c3beb3', { alt: true })); const n = m ? 2 : Math.round((c - a) / 6), t = m ? 1 : 2; for (let i = 0; i <= n; i++) for (let j = 0; j <= t; j++) k(a + 0.5 + ((c - a - 1) * i) / n, b + 0.5 + ((d - b - 1) * j) / t, 0.28, 0.28, DOS, L.at(-1), '#aaa69c', { ust: false }); if (!m && L.length > 1) for (let i = 0; i <= n; i += 1) B.boru(p3(a + 0.5 + ((c - a - 1) * i) / n, b + 0.5, 18.5), p3(a + 0.5 + ((c - a - 1) * i) / n, b + 0.5, 19.5), 0.05, '#7a4b36', { m: 3 }); }
  // ince koyu çelik iskelet
  { const X = sirala(m ? 5 : 9, (i) => -41 + (i * 80) / (m ? 4 : 8)), Z = sirala(m ? 3 : 5, (j) => -21 + (j * 42) / (m ? 2 : 4)), r = '#3d4448', c = { m: m ? 3 : 4, duz: true }, st = 18.3; for (const u of X) { for (const v of Z) { if (u > -10 && u < 15 && v > -5 && v < 12) continue; B.boru(p3(u, v, DOS), p3(u, v, st), 0.13, r, c); } B.boru(p3(u, Z[0], st), p3(u, Z.at(-1), st), 0.12, r, c); } for (const v of Z) B.boru(p3(X[0], v, st + 0.1), p3(X.at(-1), v, st + 0.1), 0.12, r, c); if (!m) for (let i = 0; i + 1 < X.length; i += 2) for (const v of [Z[0], Z.at(-1)]) B.boru(p3(X[i], v, DOS + 0.3), p3(X[i + 1], v, st - 0.2), 0.06, r, { m: 3 }); }
  { const q = (u, v, h) => p3(u, v, h), sac = (a, b, c, d, h0, h1, r) => { for (const [e, dn] of [[0, UST], [-0.12, ALT]]) cokgen(B, [q(a, b, h0 + e), q(c, b, h1 + e), q(c, d, h1 + e), q(a, d, h0 + e)], r, dn, TIP.SAC); }; sac(39.5, -22, 62, 22, 19.2, 18.5, '#575e63'); sac(26, -15, 38, -7, 18.6, 18.6, '#8f2438'); for (const u of [45, 53.5, 61.5]) for (const v of m ? [-21, 21] : [-21, -7, 7, 21]) B.boru(p3(u, v, DOS), p3(u, v, 18.5), 0.13, '#3d4448', { m: m ? 3 : 4, duz: true }); }
  // sarı kule vinç: kafes gövde, ok, karşı ağırlık
  { const o = [44, 24.9], r = '#d9a520', st = 27, a = 0.65, q = (du, dv, h) => p3(o[0] + du, o[1] + dv, h), B4 = [[-a, -a], [a, -a], [a, a], [-a, a]], n = m ? 0 : 13; for (const [u, v] of B4) B.boru(q(u, v, -0.8), q(u, v, st), 0.07, r, { m: 3 }); for (let i = 0; i < n; i++) B4.forEach(([u, v], j) => { const [u2, v2] = B4[(j + 1) % 4], h = (st * i) / n; if ((i + j) % 2) return; B.boru(q(u, v, h), q(u2, v2, h + st / n), 0.04, r, { m: 3 }); }); k(o[0], o[1], 0.8, 0.8, st, st + 1.4, '#e8e4da', { alt: true }); const y1 = st + 1.5; for (const [v, h] of [[-0.5, 0], [0.5, 0], [0, 0.9]]) B.boru(q(9, v, y1 + h), q(-34, v, y1 + h), 0.07, r, { m: 3 }); for (let i = 0, s = m ? 9 : 22; i < s; i++) { const u = 8 - (42 * i) / s; B.boru(q(u, i % 2 ? 0.5 : -0.5, y1), q(u - 21 / s, 0, y1 + 0.9), 0.035, r, { m: 3 }); } B.boru(q(0, 0, y1), q(0, 0, y1 + 5), 0.12, r, { m: 3 }); for (const u of [8, -20]) B.boru(q(0, 0, y1 + 5), q(u, 0, y1 + 0.9), 0.03, '#555b60', { m: 3 }); k(o[0] + 8, o[1], 1.1, 0.7, y1 - 1.6, y1, '#b9b4aa', { alt: true }); B.boru(q(-22, 0, y1), q(-22, 0, 16), 0.02, '#555b60', { m: 3 }); B.engel.push([...W(...o), ...W(...o), 1.1]); }
  // mavi sac perde: sokak yüzünde ve batı ucunda
  for (const [P, Q] of [PERDE, PERDE_B]) { const L = uz(P, Q), n = Math.round(L / (m ? 14 : 5)), d = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], N = [-d[1], 0, d[0]]; for (let i = 0; i < n; i++) { const a = ara(P, Q, i / n), b = ara(P, Q, (i + 1) / n), ya = B.Y(...a), yb = B.Y(...b), r = ['#2f63a8', '#2b5a9b', '#356bb2'][i % 3]; for (const s of [1, -1]) cokgen(B, [[a[0], ya - 0.3, a[1]], [b[0], yb - 0.3, b[1]], [b[0], yb + 2.2, b[1]], [a[0], ya + 2.2, a[1]]], r, N.map((v) => v * s), TIP.SAC); if (!m) B.kutu(...a, 0.05, 0.05, ya - 0.4, ya + 2.3, '#8d9398', { U: d }); } B.engel.push([...P, ...Q, 0.12]); }
}
export function patnosKamuKur(zemin, { mobil = false } = {}) {
  return bolumKur('patnos_kamu', [['bati', [-526, -430], (B) => { tasBina(B); kremBina(B); alcakYapi(B); }], ['merkez', [-165, -120], (B) => { insaat(B); }]], zemin, mobil);
}
// deneme betiği için: yürünen hatlar (avlular ve kapı önleri)
export const PATNOS_KAMU_OLCU = { TABAN, YURU: [[[-560, -376], [-535, -372], [-528, -362], [-510, -352]]] };
