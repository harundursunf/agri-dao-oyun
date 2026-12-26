// Köy yollarının köşelerini yumuşatır: harita yolu düz parçalardan kurulu, virajlar kırık duruyordu. Köşe, iki yanından
// kısaltılır: hafif köşe tek kirişle, sert köşe eğriyle (Bezier) bağlanır; yol ölçülen yerinden en çok SAPMA kadar ayrılır.
// Uçlar ve başka yolla ortak noktalar (kavşak) yerinden oynamaz. Çizim, fizik (koyler.js) ve trafik (yol-agi.js) aynı sonucu kullanır.
const SAPMA = 0.8, EN_AZ = (18 * Math.PI) / 180, SERT = (34 * Math.PI) / 180, no = (p) => Math.round(p[0] * 10) * 16777216 + Math.round(p[1] * 10); // sayı anahtar (10 cm; eskiden "x,z" yazısı)

// Şehirlerarası yol (tur 'ana', asfalt): 1–18° arası köşeler de eğri olur, yoksa uzun yolda çizgi ve bariyer köşe köşe kırılıyordu. Eğri iki parçaya değil bütün yola
// göre çizilir: yol haritada bölünmüşse (biri biter, öbürü aynı noktada başlar) ek yeri de yumuşar; o noktaya bağlanan yan yolun ucu eğriyle birlikte kayar (en çok SAPMA).
const ANA_EN_AZ = (1 * Math.PI) / 180, ANA_EN_COK = (40 * Math.PI) / 180, ANA_KES = 60, anaMi = (y) => y.tur === 'ana' && y.yuzey === 'asfalt' && y.n?.length > 1;
function anaYumusat(yollar) {
  const dugum = new Map(); // ana yol noktası → komşuları (ana yol boyunca)
  for (const y of yollar) if (anaMi(y)) y.n.forEach((p, i) => { const k = no(p); let d = dugum.get(k); if (!d) dugum.set(k, (d = { p, kom: [] })); if (i) d.kom.push(y.n[i - 1]); if (i < y.n.length - 1) d.kom.push(y.n[i + 1]); });
  const egri = new Map(); // nokta → { a: önceki komşunun anahtarı, L: eğri (a'dan c'ye), m: ortası }
  for (const [k, { p: B, kom }] of dugum) {
    if (kom.length !== 2) continue; // uç ya da ana yol kavşağı: yerinde kalır
    const [A, C] = kom, ax = A[0] - B[0], az = A[1] - B[1], cx = C[0] - B[0], cz = C[1] - B[1], la = Math.hypot(ax, az), lc = Math.hypot(cx, cz); if (!la || !lc) continue;
    const aci = Math.PI - Math.acos(Math.max(-1, Math.min(1, (ax * cx + az * cz) / (la * lc)))); if (aci < ANA_EN_AZ || aci > ANA_EN_COK) continue;
    const kes = Math.min(0.45 * la, 0.45 * lc, (2 * SAPMA) / Math.sin(aci / 2), ANA_KES); if (kes < 2) continue;
    const m = Math.max(1, Math.min(5, Math.ceil(aci / 0.055), Math.floor(kes / 2))), L = []; // parça başına ~1,6°, en az ~2 m
    for (let q = 0; q <= 2 * m; q++) { const t = q / (2 * m), u = 1 - t; L.push([0, 1].map((e) => { const w = e ? az : ax, v = e ? cz : cx; return +(B[e] + (u * u * w * kes) / la + (t * t * v * kes) / lc).toFixed(2); })); }
    egri.set(k, { a: no(A), L, m });
  }
  if (!egri.size) return yollar;
  return yollar.map((y) => {
    if (!y.n?.some((p) => egri.has(no(p)))) return y;
    if (!anaMi(y)) return { ...y, n: y.n.map((p) => { const e = egri.get(no(p)); return e ? e.L[e.m] : p; }) };
    const n = [], son = y.n.length - 1;
    y.n.forEach((p, i) => {
      const e = egri.get(no(p)); if (!e) return n.push(p);
      const duz = i ? no(y.n[i - 1]) === e.a : no(y.n[1]) !== e.a, L = duz ? e.L : [...e.L].reverse(); // yolun gidiş yönü eğrinin yönüyle aynı mı
      n.push(...L.slice(i ? 0 : e.m, i < son ? L.length : e.m + 1));
    });
    return { ...y, n };
  });
}

// Aynı yol listesi iki yerde yumuşatılıyor (koyler.js çizim, yol-agi.js yol tarifi): liste aynıysa (aynı nesneler, aynı sıra) son sonuç verilir.
// Sonuçtaki yol nesneleri ortaktır: çağıran onları değiştirmez, kopyasını alır (ikisi de öyle yapıyor).
let sonHam = null, sonSonuc = null;
export function koseleriYumusat(ham, sapma = SAPMA) {
  if (sapma !== SAPMA) return yumusatHesap(ham, sapma);
  if (sonHam && sonHam.length === ham.length && ham.every((y, i) => y === sonHam[i])) { const r = sonSonuc; sonHam = sonSonuc = null; return r; } // iki kullanıcı var: ikincisi alınca bellekten bırakılır
  sonSonuc = yumusatHesap(ham, sapma); sonHam = ham.slice(); return sonSonuc.slice();
}
function yumusatHesap(ham, sapma) { // [{ n: [[x, z], …] }, …] → aynı yollar, yeni n ile
  const yollar = anaYumusat(ham);
  const say = new Map();
  for (const y of yollar) for (const p of y.n) { const k = no(p); say.set(k, (say.get(k) ?? 0) + 1); }
  return yollar.map((y) => {
    if (y.n.length < 3) return y;
    const n = y.n, r = [n[0]]; let degisti = false;
    for (let i = 1; i < n.length - 1; i++) {
      const A = n[i - 1], B = n[i], C = n[i + 1], ax = A[0] - B[0], az = A[1] - B[1], cx = C[0] - B[0], cz = C[1] - B[1], la = Math.hypot(ax, az), lc = Math.hypot(cx, cz);
      const aci = la && lc ? Math.PI - Math.acos(Math.max(-1, Math.min(1, (ax * cx + az * cz) / (la * lc)))) : 0;
      const kes = aci < EN_AZ || say.get(no(B)) > 1 ? 0 : Math.min(0.45 * la, 0.45 * lc, ((aci > SERT ? 2 : 1) * sapma) / Math.sin(aci / 2));
      if (kes < 0.8) { r.push(B); continue; }
      const P = [B[0] + (ax / la) * kes, B[1] + (az / la) * kes], Q = [B[0] + (cx / lc) * kes, B[1] + (cz / lc) * kes], m = aci > SERT ? 2 : 1;
      for (let k = 0; k <= m; k++) { const t = k / m, u = 1 - t; r.push([0, 1].map((e) => +(u * u * P[e] + 2 * u * t * B[e] + t * t * Q[e]).toFixed(2))); }
      degisti = true;
    }
    if (!degisti) return y;
    r.push(n.at(-1)); return { ...y, n: r };
  });
}
