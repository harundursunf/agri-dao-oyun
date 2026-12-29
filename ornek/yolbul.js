// Yol bulma: OSM yollarından kavşaklı ağ (ortak düğümler aynı koordinatta) ve A* ile en kısa yol.
// Araç için yaya yolları ve toprak yollar isteğe bağlı dışlanır. Saf işlev; Node'da da çalışır.
// bölünmüş yol: 60 m'de bir düğüm (trafik düğümden doğar; uzun düzlük boş kalıyordu) ve çizgilere göre şerit ortaları (yol-malzeme.js tür 11, 13, 14)
const sikNokta = (p) => { const o = [p[0], p[1]]; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 60)); for (let q = 1; q <= k; q++) o.push(ax + (dx * q) / k, az + (dz * q) / k); } return o; };
const seritler = (y) => { const w = y.g / 2, n = w > 5.2 ? 3 : 2, e = (2 * w - 0.9) / n; if (y.halka) return [-3, 1]; if (y.yt === 13 && n === 3) return [-w + 1.625, -w + 4.875, -w + 8.125]; /* refüjün dibinden 3,25 m'lik üç şerit, sağı banket */ return y.yt === 11 ? [(-w - 0.2) / 2, (w - 2.4) / 2] : Array.from({ length: n }, (_, i) => -w + 0.45 + e * (i + 0.5)); };
export class YolAgi {
  constructor(yollar, { arac = true } = {}) {
    this.dugum = []; // [x, z]
    this.komsu = []; // [[hedef, maliyet], ...]
    this.tek = new Set(); // tek yönlü kenarlar (refüjlü caddenin kolları, y.ty; bölünmüş yolun kolları, y.tek): 'u>v'; ters yönde kenar yok
    this.serit = new Map(); // bölünmüş yolun kenarı → şerit ortaları (eksenin sağına m); trafik bunlardan birinde gider
    this.halka = new Set(); // dönel kavşağın halkası (y.halka): 'u>v'; trafik hızlanmaz
    const anahtar = new Map(), K = (x, z) => Math.round(x) + ',' + Math.round(z);
    const ekle = (x, z) => {
      const k = K(x, z);
      let i = anahtar.get(k);
      if (i === undefined) { i = this.dugum.push([x, z]) - 1; this.komsu.push([]); anahtar.set(k, i); }
      return i;
    };
    for (const y of yollar) {
      if (arac && (y.s === 'yaya' || y.s === 'toprak')) continue;
      let onceki = ekle(y.p[0], y.p[1]); const p = y.tek ? sikNokta(y.p) : y.p, S = y.tek ? seritler(y) : null;
      for (let i = 2; i < p.length; i += 2) {
        const s = ekle(p[i], p[i + 1]);
        if (s === onceki) continue;
        const [ax, az] = this.dugum[onceki], [bx, bz] = this.dugum[s], L = Math.hypot(bx - ax, bz - az) * (y.s === 'ana' ? 0.9 : y.s === 'servis' ? 1.3 : 1);
        this.komsu[onceki].push([s, L]); if (y.ty || y.tek) this.tek.add(onceki + '>' + s); else this.komsu[s].push([onceki, L]);
        if (S) this.serit.set(onceki + '>' + s, S); if (y.halka) this.halka.add(onceki + '>' + s);
        onceki = s;
      }
    }
    // en yakın düğüm sorgusu için 64 m'lik kovalar
    this.kova = new Map();
    this.dugum.forEach(([x, z], i) => { if (!this.komsu[i].length) return; const k = Math.floor(x / 64) + ',' + Math.floor(z / 64); if (!this.kova.has(k)) this.kova.set(k, []); this.kova.get(k).push(i); });
  }
  enYakin(x, z) {
    let en = -1, d = Infinity;
    for (let r = 0; r <= 6 && en < 0; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) {
      if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue;
      for (const i of this.kova.get((Math.floor(x / 64) + a) + ',' + (Math.floor(z / 64) + c)) ?? []) {
        const [px, pz] = this.dugum[i], e = Math.hypot(px - x, pz - z);
        if (e < d) { d = e; en = i; }
      }
    }
    return en;
  }
  // { nokta: [[x,z], ...], uzunluk } ya da null
  bul(ax, az, bx, bz) {
    const s = this.enYakin(ax, az), h = this.enYakin(bx, bz);
    if (s < 0 || h < 0) return null;
    const [hx, hz] = this.dugum[h], g = new Map([[s, 0]]), onceki = new Map(), acik = [[Math.hypot(this.dugum[s][0] - hx, this.dugum[s][1] - hz), s]], kapali = new Set();
    while (acik.length) {
      // küçük ikili yığın yerine basit seçim: ağ birkaç bin düğüm, yeterince hızlı
      let bi = 0; for (let i = 1; i < acik.length; i++) if (acik[i][0] < acik[bi][0]) bi = i;
      const [, u] = acik[bi]; acik[bi] = acik[acik.length - 1]; acik.pop();
      if (u === h) break;
      if (kapali.has(u)) continue;
      kapali.add(u);
      for (const [v, m] of this.komsu[u]) {
        const yeni = g.get(u) + m;
        if (yeni < (g.get(v) ?? Infinity)) {
          g.set(v, yeni); onceki.set(v, u);
          acik.push([yeni + Math.hypot(this.dugum[v][0] - hx, this.dugum[v][1] - hz), v]);
        }
      }
    }
    if (!g.has(h)) return null;
    const yol = [];
    for (let u = h; u !== undefined; u = onceki.get(u)) yol.push(this.dugum[u]);
    yol.reverse();
    let uzunluk = 0;
    for (let i = 1; i < yol.length; i++) uzunluk += Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]);
    return { nokta: [[ax, az], ...yol, [bx, bz]], uzunluk: uzunluk + Math.hypot(yol[0][0] - ax, yol[0][1] - az) + Math.hypot(yol.at(-1)[0] - bx, yol.at(-1)[1] - bz) };
  }
}
