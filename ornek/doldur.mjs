// Şehir merkezini sıklaştırma: haritada (OSM + Microsoft) bulunmayan cephe binalarını üretir.
// Doğubayazıt merkezinde caddeler boyunca bitişik nizam, zemin katı çoğu yerde dükkân apartmanlar var; açık veride
// bunların bir kısmı eksik. Burada her caddenin iki yanına, kaldırım arkasından, gerçek binalara/yollara/birbirine
// binmeyen parseller dizilir. Üretilenler `uretilmis: 1` taşır; düzenleyicide silinip değiştirilebilir.
const karistir = (x, z, t = 0) => {
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + t * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const icindeMi = (x, z, p) => {
  let ic = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
class Kova {
  constructor(H) { this.H = H; this.m = new Map(); }
  ekle(x0, z0, x1, z1, deger) {
    for (let a = Math.floor(x0 / this.H); a <= Math.floor(x1 / this.H); a++) for (let c = Math.floor(z0 / this.H); c <= Math.floor(z1 / this.H); c++) {
      const k = a + ',' + c; if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(deger);
    }
  }
  al(x, z) { return this.m.get(Math.floor(x / this.H) + ',' + Math.floor(z / this.H)) ?? []; }
}
const kutu = (p) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [x0, z0, x1, z1]; };

// ayar: { merkez: [x, z], yaricap, sinir: (x, z) => bool, yuvarla }
export function merkeziDoldur(yollar, binalar, ayar) {
  const [MX, MZ] = ayar.merkez, R = ayar.yaricap, yuvarla = ayar.yuvarla ?? ((v) => Math.round(v * 10) / 10);
  // yol parçaları dizini (kenar uzaklığı)
  const yolK = new Kova(24), S = [];
  for (const y of yollar) for (let i = 2; i < y.p.length; i += 2) {
    const s = { ax: y.p[i - 2], az: y.p[i - 1], bx: y.p[i], bz: y.p[i + 1], g: y.g };
    const pay = y.g / 2 + 4;
    yolK.ekle(Math.min(s.ax, s.bx) - pay, Math.min(s.az, s.bz) - pay, Math.max(s.ax, s.bx) + pay, Math.max(s.az, s.bz) + pay, S.push(s) - 1);
  }
  const yolKenari = (x, z) => {
    let en = Infinity;
    for (const k of yolK.al(x, z)) {
      const s = S[k], ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2));
      en = Math.min(en, Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) - s.g / 2);
    }
    return en;
  };
  // bina dizini (gerçek + üretilen)
  const binaK = new Kova(32), tabanlar = [];
  const binaEkle = (p) => { const [x0, z0, x1, z1] = kutu(p); binaK.ekle(x0, z0, x1, z1, tabanlar.push(p) - 1); };
  for (const b of binalar) binaEkle(b.p);
  const carpisir = (p) => { // dikdörtgen p (4 köşe) bir binaya biniyor mu
    const [x0, z0, x1, z1] = kutu(p), gorulen = new Set();
    for (let x = x0; x <= x1 + 31; x += 32) for (let z = z0; z <= z1 + 31; z += 32)
      for (const k of binaK.al(Math.min(x, x1), Math.min(z, z1))) {
        if (gorulen.has(k)) continue; gorulen.add(k);
        const q = tabanlar[k];
        for (let i = 0; i < q.length; i += 2) if (icindeMi(q[i], q[i + 1], p)) return true;
        for (let i = 0; i < p.length; i += 2) if (icindeMi(p[i], p[i + 1], q)) return true;
        // merkez ve kenar ortaları
        const cx = (p[0] + p[4]) / 2, cz = (p[1] + p[5]) / 2;
        if (icindeMi(cx, cz, q)) return true;
      }
    return false;
  };

  const SIRA = { ana: 0, ara: 1, yaya: 1, sokak: 2 };
  const adaylar = yollar.filter((y) => y.s in SIRA && !y.k).sort((a, b) => SIRA[a.s] - SIRA[b.s]);
  const yeni = [];
  let sayac = 0;
  for (const y of adaylar) {
    // yolu 1 m'lik noktalarla örnekle (yay uzunluğu)
    const pts = [[y.p[0], y.p[1], 0]];
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L));
      for (let k = 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, pts[pts.length - 1][2] + L / n]);
    }
    const Ltop = pts[pts.length - 1][2];
    if (Ltop < 12) continue;
    const at = (s) => { // yay uzunluğu s'deki nokta ve teğet
      let i = Math.min(pts.length - 2, Math.max(0, Math.floor((s / Ltop) * (pts.length - 1))));
      while (i > 0 && pts[i][2] > s) i--;
      while (i < pts.length - 2 && pts[i + 1][2] < s) i++;
      const a = pts[i], b = pts[i + 1], t = (s - a[2]) / Math.max(1e-6, b[2] - a[2]);
      const a2 = pts[Math.max(0, i - 3)], b2 = pts[Math.min(pts.length - 1, i + 4)], tl = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b2[0] - a2[0]) / tl, (b2[1] - a2[1]) / tl];
    };
    for (const yan of [1, -1]) {
      let s = 3 + karistir(y.p[0], y.p[1], yan + 3) * 5;
      while (s < Ltop - 5) {
        const r1 = karistir(s, y.p[0] * yan, 11), r2 = karistir(y.p[1], s * yan, 12), r3 = karistir(s * yan, s, 13);
        const w = 7 + r1 * 7, der = 10 + r2 * 7, on = y.g / 2 + 2.0 + r3 * 0.6;
        const [mx, mz, tx, tz] = at(s + w / 2), nx = -tz * yan, nz = tx * yan;
        const P = (a, b) => [mx + tx * a + nx * b, mz + tz * a + nz * b];
        const p = [...P(-w / 2, on), ...P(w / 2, on), ...P(w / 2, on + der), ...P(-w / 2, on + der)];
        const cx = mx + nx * (on + der / 2), cz = mz + nz * (on + der / 2), d = Math.hypot(cx - MX, cz - MZ);
        let olur = d < R && ayar.sinir(cx, cz);
        if (olur) for (let i = 0; i < 8 && olur; i += 2) if (!ayar.sinir(p[i], p[i + 1])) olur = false;
        if (olur) { // yolun içine girmesin (ön kenar hariç tüm örneklerde yol kenarından en az 0,3 m uzak)
          for (const a of [-0.45, 0, 0.45]) for (const b of [0.15, 0.5, 0.9]) {
            const [qx, qz] = P(a * w, on + b * der);
            if (yolKenari(qx, qz) < 0.3) { olur = false; break; }
          }
        }
        if (olur && carpisir(p)) olur = false;
        if (!olur) { s += 2; continue; }
        // merkezden uzaklaştıkça boş arsa olasılığı artar
        if (karistir(cx, cz, 14) < 0.06 + 0.12 * (d / R)) { s += w; continue; }
        const r4 = karistir(cx, cz, 15);
        const kat = d < 350 ? 4 + Math.floor(r4 * 3) : d < 750 ? 3 + Math.floor(r4 * 3) : d < 1100 ? 2 + Math.floor(r4 * 2) : 1 + Math.floor(r4 * 2);
        const dukkan = y.s !== 'sokak' ? kat >= 2 : d < 450 && r4 < 0.5;
        const b = { id: `u${Math.round(cx)}_${Math.round(cz)}_${sayac++}`, p: p.map(yuvarla), kat, tarihi: 0, osm: 0, uretilmis: 1, dukkan };
        yeni.push(b);
        binaEkle(b.p);
        s += w + (karistir(cz, cx, 16) < 0.15 ? 2 + r1 * 3 : 0); // çoğu bitişik, arada dar boşluk
      }
    }
  }
  return yeni;
}
