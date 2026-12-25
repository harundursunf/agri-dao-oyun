// Bölünmüş ana yolda refüjün açık olduğu yerler: karşı kola buradan dönülür. Aynı liste iki yerde kullanılır: bariyer burada kesilir (anayol.js), yol tarifi buradan döner (yol-agi.js).
//   1) köy yolunun ana yola bağlandığı ağız (asfalt ve stabilize; toprak tarla yolu sayılmaz)   2) onların olmadığı yerde 1,2 km'de bir
// Haritada refüj açıklığı yazılı değil: 1. kural varsayım (köy kavşağında dönüş olur), 2. kural oyun için. Saf hesap, three.js gerekmez.
const SH = 40, IZGARA = 1200, YAKIN = 260; // YAKIN: iki açıklık arasında en az (m)
const ana = (y) => y.tur === 'ana' && y.yuzey === 'asfalt' && y.ty && y.n?.length > 1;

export function refujAciklari(yollar) {
  const kova = new Map(), an = (a, c) => (a + 4096) * 8192 + c + 4096;
  for (const y of yollar) if (ana(y)) for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const s = { y, i, ax, az, bx, bz, L, tx: (bx - ax) / L, tz: (bz - az) / L };
    for (let a = Math.floor(Math.min(ax, bx) / SH); a <= Math.floor(Math.max(ax, bx) / SH); a++) for (let c = Math.floor(Math.min(az, bz) / SH); c <= Math.floor(Math.max(az, bz) / SH); c++) { const k = an(a, c), l = kova.get(k); if (l) l.push(s); else kova.set(k, [s]); }
  }
  const bak = (x, z, enCok, uygun) => { // en yakın kol parçası üstündeki nokta
    let en = null; const a0 = Math.floor(x / SH), c0 = Math.floor(z / SH);
    for (let a = a0 - 1; a <= a0 + 1; a++) for (let c = c0 - 1; c <= c0 + 1; c++) for (const s of kova.get(an(a, c)) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.tx + (z - s.az) * s.tz) / s.L)), px = s.ax + (s.bx - s.ax) * t, pz = s.az + (s.bz - s.az) * t, d = Math.hypot(px - x, pz - z);
      if (d < enCok && (!en || d < en.d) && (!uygun || uygun(s, px, pz))) en = { s, t, x: px, z: pz, d };
    }
    return en;
  };
  const L = [], HL = 200, lk = new Map(), yakinVar = (x, z, r) => { const a = Math.floor(x / HL), c = Math.floor(z / HL), m = Math.ceil(r / HL); for (let i = a - m; i <= a + m; i++) for (let j = c - m; j <= c + m; j++) for (const q of lk.get(an(i, j)) ?? []) if (Math.hypot(q.x - x, q.z - z) < r) return true; return false; };
  const ekle = (P, uc = null) => { // P: bir kolun üstünde; karşı kol solda, 9,3–24 m
    const { tx, tz } = P.s, Q = bak(P.x, P.z, 24, (s, x, z) => s.y !== P.s.y && s.tx * tx + s.tz * tz < -0.85 && (x - P.x) * -tz + (z - P.z) * tx < 0); if (!Q || Q.d < 9.3) return false;
    const x = (P.x + Q.x) / 2, z = (P.z + Q.z) / 2; if (yakinVar(x, z, uc ? 40 : YAKIN)) return false;
    const q = { x, z, tx, tz, a: P, b: Q, uc }; L.push(q); const k = an(Math.floor(x / HL), Math.floor(z / HL)); (lk.get(k) ?? lk.set(k, []).get(k)).push(q); return true;
  };
  for (const y of yollar) { if (ana(y) || y.yuzey === 'toprak' || !(y.n?.length > 1)) continue; for (const uc of [y.n[0], y.n.at(-1)]) { const P = bak(uc[0], uc[1], 14); if (P) ekle(P, uc); } }
  for (const y of yollar) if (ana(y)) for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], dx = bx - ax, dz = bz - az, e = Math.abs(dx) > Math.abs(dz), p = e ? ax : az, q = e ? bx : bz; // yolun daha çok ilerlediği eksende ızgara çizgisi
    for (let k = Math.ceil(Math.min(p, q) / IZGARA); k * IZGARA <= Math.max(p, q); k++) { const t = (k * IZGARA - p) / (q - p || 1); if (!(t >= 0 && t <= 1)) continue; const P = bak(ax + dx * t, az + dz * t, 1, (s) => s.y === y); if (P) ekle(P); }
  }
  return L;
}

// Yol tarifi ağı için: açıklığın iki ucu kolların köşesi olur (6 m içinde köşe varsa o) → { yollar: köşe eklenmiş kopya, baglar: [[p, q], …] }
export function refujBagla(yollar) {
  const ek = new Map(), baglar = [], yer = ({ s, t, x, z }) => {
    const u = t * s.L; if (u < 6) return [s.ax, s.az]; if (s.L - u < 6) return [s.bx, s.bz];
    const p = [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; let m = ek.get(s.y); if (!m) ek.set(s.y, (m = [])); const v = m.find((q) => q.i === s.i && Math.abs(q.t - t) * s.L < 6); if (v) return v.p; m.push({ i: s.i, t, p }); return p;
  };
  for (const q of refujAciklari(yollar)) { const p = yer(q.a), r = yer(q.b); baglar.push([p, r]); if (q.uc && Math.hypot(q.uc[0] - p[0], q.uc[1] - p[1]) > 0.5) baglar.push([q.uc, p]); }
  return { baglar, yollar: yollar.map((y) => { const m = ek.get(y); if (!m) return y; const n = []; y.n.forEach((p, i) => { for (const q of m.filter((v) => v.i === i).sort((a, b) => a.t - b.t)) n.push(q.p); n.push(p); }); return { ...y, n }; }) };
}
