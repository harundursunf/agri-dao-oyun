// Köy yollarının köşelerini yumuşatır: harita yolu düz parçalardan kurulu, virajlar kırık duruyordu. Köşe, iki yanından
// kısaltılır: hafif köşe tek kirişle, sert köşe eğriyle (Bezier) bağlanır; yol ölçülen yerinden en çok SAPMA kadar ayrılır.
// Uçlar ve başka yolla ortak noktalar (kavşak) yerinden oynamaz. Çizim, fizik (koyler.js) ve trafik (yol-agi.js) aynı sonucu kullanır.
const SAPMA = 0.8, EN_AZ = (18 * Math.PI) / 180, SERT = (34 * Math.PI) / 180, no = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);

export function koseleriYumusat(yollar, sapma = SAPMA) { // [{ n: [[x, z], …] }, …] → aynı yollar, yeni n ile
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
