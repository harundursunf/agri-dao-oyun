// Eleşkirt'in büyük kamu yapıları (kodla çizim): hastane, kuleli büyük okul, doğudaki okul yerleşkesi, çok kollu tek katlı yapı, batıdaki okul; yapı araçları ve malzeme ornek/diyadin-kamu.js ile ortak.
//   KAMU_YER | kamuVeri(sehir): dunyaKur'dan önce, otomatik kutuları kaldırır | kamuBos(x, z) | kamuKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Uydudan ölçülen: tabanlar (dam kayması düşülmüş, ±2 m), dam rengi ve biçimi, kat (gölge boyundan, ±1), beton saha, avlular, hastanenin yeşil bölmeli otoparkı. Hastane ve batıdaki okul haritada adıyla var.
// TAHMİN (uyduda görünmez): cephelerin rengi ve pencere düzeni, kapıların çoğunun yeri, tabelaların yeri, bayrak direkleri, hastanenin iç avlusunun damı; doğudaki iki eş bloğun ve çok kollu yapının ne olduğu (yazısız çizildi).
// Yazı yalnız "HASTANE", "ACİL", "OKUL"; kurum adı ve arma yok.
import { birlesim, cerceve, icinde, orta, uz, ara, bir, sirala, cift, bolumKur } from './diyadin-kamu.js';

const KIR = '#b23a3c', YAPI = [
  { ad: 'buyuk', O: [63.6, -17.5], U: [0.9936, -0.113], kat: 4, r: [[-29.7, -12.3, -20.5, 14.3], [-29.7, 2.4, -10.5, 14.3]], es: 'buyuk2', ek: [{ r: [-20.7, -9.4, 6.6, 2.5], kat: 3 }, { r: [-9.6, -9.4, 6.5, 10.2], kat: 3 }, { r: [6.4, -9.7, 18.4, 0.9], kat: 5 }], kapi: [-1.5, 10.2], duvar: '#efe0d2', dam: '#b8393c', yazi: 'yaziO', bayrak: [-1.5, 19] },
  { ad: 'buyuk2', es: 'buyuk', O: [63.6, -17.5], U: [0.9936, -0.113], kat: 4, r: [[18.3, -14.2, 29.7, 13.2], [11.5, 1.5, 29.7, 13.2]], duvar: '#efe0d2', dam: '#b8393c' }, // büyük okulun doğu kanadı (öteki kanada değmiyor, ayrı halka)
  { ad: 'yerleske', O: [732.2, 169.2], U: [1, 0], kat: 4, r: [[-13.1, -30.9, 17.5, -17.8], [-15.6, -22.8, -9, -15.3], [-11.2, -20.3, 9.4, 22.8], [-13.7, 20.3, 10, 30.9], [-17.5, 15.3, -8.1, 21.6]], kapi: [9.4, -5], duvar: '#ead9c2', dam: '#ab353a', yazi: 'yaziO', bayrak: [21, 4] },
  { ad: 'blok1', O: [749.1, 106.7], U: [1, 0], kat: 3, r: [[-11.5, -10.3, 11.5, 10.3]], kapi: [0, 10.3], duvar: '#ead9c2', dam: '#ab353a' }, { ad: 'blok2', O: [786.5, 106.7], U: [1, 0], kat: 3, r: [[-11.5, -10.3, 11.5, 10.3]], kapi: [0, 10.3], duvar: '#ead9c2', dam: '#ab353a' },
  { ad: 'kollu', O: [833.7, 149.1], U: [0.9637, 0.267], kat: 1, KH: 3.7, r: [[-6.5, -16.8, 3.7, 8.2], [-26.7, -17.1, -6, -7.1], [3.2, -16.4, 24.2, -5.9], [-26.6, -2.6, -6, 7.7], [3, -1.7, 23.5, 8.4]], ek: [{ r: [-10.9, 10.8, 7.2, 22.4], kat: 1 }], kapi: [-1.4, -16.8], duvar: '#efeae1', dam: '#cb8376', egim: 0.3 },
  { ad: 'bati', O: [-480, 55.2], U: [0.9656, 0.2599], kat: 4, r: [[-15.9, -25.5, 16.8, -13.9], [-11.4, -15.1, 6.2, 18.7], [-17.8, 16.4, 9.1, 27.1]], kapi: [6.2, 3], duvar: '#eee2cf', dam: '#ad373b', yazi: 'yaziO', bayrak: [16, 8] },
  { ad: 'hastane', O: [373, 61.3], U: [0.957, -0.29], kat: 4, KH: 3.6, bant: 'hast', r: [[0, -14, 38, 0], [0, -37.5, 14, 0], [0, -37.5, 27, -28]], ek: [{ r: [13.8, -28.2, 34, -13.8], kat: 2, duz: true }], kapi: [15, 0], der: 2.4, kapi2: [38, -7], duvar: '#f0eee8', dam: '#a8343a', yazi: 'yaziH', bayrak: [27, 4] },
].map((s) => { const W = cerceve(s.O, s.U), { halka, enb } = birlesim(s.r); return { ...s, W, halka: halka.map((q) => W(...q)), enb, ekT: (s.ek ?? []).map((e) => birlesim([e.r]).halka.map((q) => W(...q))) }; });
const TABAN = Object.fromEntries(YAPI.flatMap((s) => [[s.ad, s.halka], ...s.ekT.map((p, i) => [`${s.ad}-ek${i + 1}`, p])]));
const H = YAPI.at(-1).W, AVLU = [[[22, 2], [96.5, -3.5], [98, 13], [24, 18.5]], [[752.5, 122], [791.5, 119], [792, 200], [746, 201]], [[-505, 84], [-480, 90.8], [-483, 97], [-507, 91.5]], [H(-4, 3), H(41, 3), H(50, 44), H(33, 52), H(14, 47)]];
const SAHA = { p: [[763.4, 208.5], [779.6, 208.5], [779.6, 239.4], [763.4, 239.4]], tur: 'pota', renk: '#e3d4ba' };
const YESIL = [[[8, 13], [34, 13], [34, 15.6], [8, 15.6]], [[8, 15.6], [11, 15.6], [11, 21], [8, 21]], [[26, 38], [44, 38], [44, 41], [26, 41]], [[40.6, 24], [43.6, 24], [43.6, 38], [40.6, 38]]]; // hastane önündeki çim bölmeler (H çerçevesinde)
export const KAMU_YER = [{ x: 62, z: -15, r: 45 }, { x: 760, z: 165, r: 95 }, { x: 834, z: 150, r: 35 }, { x: -481, z: 57, r: 45 }, { x: 392, z: 60, r: 55 }];
const SINIR = [...AVLU, SAHA.p], KUTU = [...Object.values(TABAN), ...SINIR].map((p) => [Math.min(...p.map((q) => q[0])) - 1.5, Math.min(...p.map((q) => q[1])) - 1.5, Math.max(...p.map((q) => q[0])) + 1.5, Math.max(...p.map((q) => q[1])) + 1.5]), HEP = [...Object.values(TABAN), ...SINIR], kenarda = (x, z, p, d) => p.some((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < d; });
export const kamuBos = (x, z) => KUTU.some((k, i) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && (icinde(x, z, HEP[i]) || (i < HEP.length - SINIR.length && kenarda(x, z, HEP[i], 1.2))));
const SACAK = [[-465, 54.4], [747.6, 164.4]]; // iki okulun kapı saçağı: veride ayrı kutu olarak duruyor, kapıyla birlikte çiziliyor
const yapida = (x, z) => Object.values(TABAN).some((p) => icinde(x, z, p) || kenarda(x, z, p, 0.8));

export function kamuVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.eleskirtKamu) return 0; const M = sehir.binalar.map((b) => (b.p ? orta(cift(b.p)) : null)), T = Object.values(TABAN), O = T.map(orta); if (YAPI.filter((s) => M.some((q) => q && uz(q, orta(s.halka)) < 16)).length < 4) return 0;
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b, i) => { if (b.ozel || !M[i] || !KAMU_YER.some((k) => uz(M[i], [k.x, k.z]) < k.r + 30)) return true; const p = cift(b.p), k = p.map((q, j) => ara(q, p[(j + 1) % p.length], 0.5)), n = [...p, ...k].filter((q) => yapida(...q)).length; return !(yapida(...M[i]) || SACAK.some((q) => icinde(...q, p)) || O.some((q) => icinde(...q, p)) || n >= (p.length * 2) / 3); });
  for (const [k, p] of Object.entries(TABAN)) sehir.binalar.push({ id: 'ozel-eleskirt-' + k, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !yapida(x, z) && !icinde(x, z, SAHA.p)); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => yapida(...q) || icinde(...q, SAHA.p) || (i && yapida(...ara(L[i - 1], q, 0.5))) || icinde(...q, AVLU[3])));
  (sehir.sehirZemin ??= []).push(...AVLU.map((p) => ({ p: p.flat().map(bir), t: 'otopark' })), ...YESIL.map((p) => ({ p: p.flatMap((q) => H(...q)).map(bir), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(...[...AVLU, SAHA.p].map((p) => p.flat().map(bir)));
  (sehir.otoparkArac ??= []).push(...[[15, 24], [18, 24], [24, 24], [30, 24], [20, 33], [26, 33], [32, 33]].map(([u, v]) => [...H(u, v).map(bir), Math.atan2(-0.29, 0.957)])); sehir.eleskirtKamu = true; return once + T.length - sehir.binalar.length;
}

function yapiCiz(B, adlar) {
  for (const s of YAPI.filter((q) => adlar.includes(q.ad))) {
    const { W, halka, kat, KH = 3.4, bant = 'okul' } = s, y = B.kot([s, ...YAPI.filter((q) => q.ad === s.es)].flatMap((q) => [...q.halka, ...q.ekT.flat()])) + 0.35, Fs = halka.map((a, i) => B.yuz(a, halka[(i + 1) % halka.length], y)), tum = [...Fs], egim = s.egim ?? 0.34, ekler = [s, ...YAPI.filter((q) => q.ad === s.es)].flatMap((q) => q.ekT), kisa = (F) => { const m = F.xz(F.L / 2, 0.4); return ekler.some((p) => icinde(...m, p)); };
    for (const F of Fs) { B.cephe(F, { kat, kh: KH, bant, renk: s.duvar, sagir: kisa(F) && F.L < 14 }); B.dip(F); } B.damlar(W, s.enb, y + kat * KH, 0.65, s.dam, { egim });
    for (const [i, e] of (s.ek ?? []).entries()) { const P = s.ekT[i]; P.forEach((a, j) => { const F = B.yuz(a, P[(j + 1) % 4], y); tum.push(F); B.cephe(F, { kat: e.kat, kh: KH, bant, renk: s.duvar }); B.dip(F); }); if (e.duz) B.duzDam(W, e.r, y + e.kat * KH, { renk: '#c4c6c4' }); else B.damlar(W, [e.r], y + e.kat * KH, e.kat > kat ? 0.8 : 0.5, s.dam, { egim: e.kat > kat ? 0.55 : egim }); }
    const kapi = (nokta, o) => { const kp = W(...nokta); let en = 1e9, K = null; for (const F of tum) { const p = F.xz(0), t = Math.min(F.L, Math.max(0, (kp[0] - p[0]) * F.d[0] + (kp[1] - p[1]) * F.d[2])), d = uz(F.xz(t), kp); if (d < en - 0.05) { en = d; K = [F, t]; } } B.giris(K[0], K[1], o); }; if (s.kapi) kapi(s.kapi, { en: s.yazi ? 4.4 : 3, der: s.der ?? (s.yazi ? 3.8 : 2.4), yazi: s.yazi ?? null, renk: s.duvar, sac: s.ad === 'hastane' ? '#b03034' : '#9c2f31' }); if (s.kapi2) kapi(s.kapi2, { en: 4, der: 2.6, yazi: 'yaziA', renk: s.duvar, sac: '#b03034' }); if (s.bayrak) B.bayrak(...W(...s.bayrak));
  }
}
export function kamuKur(zemin, { mobil = false } = {}) {
  return bolumKur('eleskirt_kamu', [['bati', [-480, 55], (B) => yapiCiz(B, ['bati'])], ['merkez', [230, 20], (B) => yapiCiz(B, ['buyuk', 'buyuk2', 'hastane'])], ['dogu', [780, 150], (B) => { yapiCiz(B, ['yerleske', 'blok1', 'blok2', 'kollu']); B.saha(SAHA.p, SAHA.tur, SAHA.renk); }]], zemin, mobil);
}
export const KAMU_OLCU = { TABAN, YURU: [[[62, 14], [62, 5]], [[760, 195], [760, 125]], [H(15, 8), H(15, 40)]] }; // deneme betiği için
