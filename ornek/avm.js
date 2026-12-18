// Doğubayazıt AVM (kodla çizim): Rıfkı Başkaya Cad. No:17, Çiftepınar Mah.; Ağustos 2018'de açıldı.
// Konum: OSM'de AVM olarak işaretli değil; aynı adresi taşıyan Tekzen düğümü (n6041333759: 39,54734 K, 44,08232 D)
// oyunda (-4024, -2993). Yerleşim Bing/Esri uydu görüntüsünden ve kullanıcının dört fotoğrafından (ciktilar/avm/):
//   - ön yüz Rıfkı Başkaya Cd. boyunca ~70 m, yol ekseninden 10 m içeride; derinlik 34 m, güneydoğu ucu 14 m
//     (arkasında kırmızı çatılı başka bir yapı var)
//   - kuzey köşe (T): dışa taşan krem başlık, altı hardal lamelli; üstünde yeşil "Doğubayazıt AVM" yazısı
//   - kuzeybatı yüzü (otopark yanı): koyu bantta LC Waikiki, Migros, Tekzen; altında PlayPark
//   - cadde yüzü: Kemal Tanca, Watsons, yeşil camlı merdiven kulesi, Bowling, FLO, gökkuşağı ışık şeridi
//   - güneydoğu ucunda 12 katlı konut kulesi (beyaz cephe, sarı balkon şeridi); altında yarık pencereli beyaz duvar
// Yerel çerçeve: x köşeden (T) yol boyunca güneydoğuya, z yoldan içeri güneybatıya, y yukarı. Ön yüz z = 0'da -z'ye
// (yola), otopark yüzü x = 0'da -x'e bakar. Duvar L → R: dışarıdan bakana soldan sağa (normal dışarı).
// Marka adları tek yerde (YAZI); logolar kopyalanmaz, düz yazı. Yayın öncesi istenirse YAZI'dan değişir.
// Dış (ilk adım); iç mekân sonra (pasaj.js gibi ayrı katta).
import * as THREE from './lib/three.module.js';

// ---- yerleşim ----
const YOL = [-4003.1, -3012.9];            // Rıfkı Başkaya Cd. düğümü (sehir.json)
const U = [0.799, 0.601];                   // yol yönü: kuzeybatıdan güneydoğuya
const N = [-U[1], U[0]];                    // yoldan içeri (güneybatı)
const YOLDAN = 10, GERI = 14.4;             // ön yüz yol ekseninden 10 m içeride; köşe düğümün 14,4 m kuzeybatısında
const T = [YOL[0] - U[0] * GERI + N[0] * YOLDAN, YOL[1] - U[1] * GERI + N[1] * YOLDAN];
export const dunya = (s, t) => [T[0] + U[0] * s + N[0] * t, T[1] + U[1] * s + N[1] * t];
const yerel = (x, z) => { const dx = x - T[0], dz = z - T[1]; return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1]]; };

const EN = 70, DER = 34, KX = 52, KD = 14;
// podyum tabanı (yerel x, z): yukarıdan saat yönünün tersine; dizin, harita ve bina silme bunu kullanır
const PODYUM = [[0, 0], [0, DER], [KX, DER], [KX, KD], [EN, KD], [EN, 0]];
const MERD = { x0: 22.8, x1: 28.6, d: 1.4, h: 14.2 };          // yeşil camlı merdiven kulesi (ön yüzden taşar)
// çarpışma ve harita tabanı: podyum + merdiven kulesinin çıkıntısı
const TABAN = [...PODYUM, [MERD.x1, 0], [MERD.x1, -MERD.d], [MERD.x0, -MERD.d], [MERD.x0, 0]];
const KULE = { x0: 46, x1: 69.5, z0: 2, z1: 13.5, kat: 12, katH: 3.1 };
const KOSE = { a: 8.5, y0: 12.4, y1: 14.4, cik: 1.8 };          // tabelalı köşe başlığı
const H = { kaide: 0.45, vitrin: 5.0, sacak: 6.2, bant: 10.8, lamel: 11.3, ust: 12.6, dam: 12.0 };
const CIK = 1.0;                                                 // çerçevenin cepheden taşması
const KAPLAMA = 2.4;                                             // ön ve yan kaldırım (bina ile yol kaldırımı arası); Rıfkı Başkaya 13 m (veri/mahalle/yollar.json): 10 − 6,5 − 1,8 ≈ 2,4 (eskiden 7 m yolla 4,7)
const YAN_KAPLAMA = 24;                                          // otopark yanı kaldırımı buraya kadar (arkada batıdaki bina 1-2 m yakın)
const SE_SOKAK = 73.6;                                           // güneydoğudaki sokağın kaldırımı (yerel x)
const OTOPARK = { s0: -36, s1: -KAPLAMA, t0: -KAPLAMA, t1: 22 }; // kuzeybatı yanındaki açık otopark (uydu: park etmiş arabalar)

const [ox, oz] = dunya(35, 14);
export const AVM = {
  ad: 'Doğubayazıt AVM', T, u: U, n: N, x: ox, z: oz, yaricap: 60,
  // ışınlanma: ön kaldırım ortası, binaya bakarak
  durak: (() => { const [x, z] = dunya(31, -3); return { x, z, yon: Math.atan2(N[0], N[1]) }; })(),
  taban: TABAN.map(([s, t]) => dunya(s, t)),
  // oyunun başlangıcı: Rıfkı Başkaya Cd. sağ şerit (yol ekseninden 1,75 m), köşenin 38 m kuzeybatısı, güneydoğuya;
  // takip kamerasında tabelalı köşe ve kule önde sağda, bütünüyle
  baslangic: (() => { const [x, z] = dunya(-38, -YOLDAN + 1.75); return { x, z, yon: Math.atan2(U[0], U[1]) }; })(),
};

export const YAZI = {
  avm: 'Doğubayazıt AVM', lc: 'LC WAIKIKI', migros: 'MIGROS', tekzen: 'TEKZEN', playpark: 'PlayPark',
  kemal: 'KEMAL TANCA', watsons: 'watsons', flo: 'FLO', bowling: 'Bowling', colins: "COLIN'S", eczane: 'TEKİN ECZANESİ',
};

// ---- veri hazırlığı: AVM'nin (ve önündeki kaldırımın) üstündeki dolgu binalar silinir; taban bina listesine "ozel" girer ----
const icindePoli = (x, z, p) => {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
// boşaltılan alan: podyum (+0,5 m), ön kaldırım, otopark yanı kaldırımının ilk 24 m'si, otopark
const alanda = (s, t) => (s > -0.5 && s < EN + 0.5 && t > -0.5 && t < KD + 0.5) || (s > -0.5 && s < KX + 0.5 && t > -0.5 && t < DER + 0.5)
  || (s > -KAPLAMA && s < SE_SOKAK && t > -KAPLAMA && t <= 0) || (s > -KAPLAMA && s <= 0 && t > -KAPLAMA && t < YAN_KAPLAMA)
  || (s > OTOPARK.s0 && s <= OTOPARK.s1 && t > OTOPARK.t0 && t < OTOPARK.t1);
function cakisir(duz) { // duz: [x0, z0, x1, z1, ...] dünya
  let cx = 0, cz = 0; const n = duz.length / 2, poli = [];
  for (let i = 0; i < duz.length; i += 2) {
    const [s, t] = yerel(duz[i], duz[i + 1]);
    if (alanda(s, t)) return true;
    cx += s / n; cz += t / n; poli.push([s, t]);
  }
  if (alanda(cx, cz)) return true;
  return PODYUM.some(([s, t]) => icindePoli(s, t, poli));
}
export function avmVeriHazirla(sehir, duzen = null) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === 'avm')) return [];
  const silinen = [];
  sehir.binalar = sehir.binalar.filter((b, i) => { const c = b.p?.length >= 6 && cakisir(b.p); if (c) silinen.push(b.id ?? 'i' + i); return !c; });
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (b?.taban?.length >= 6 && cakisir(b.taban)) { delete duzen.binalar[id]; silinen.push(id); }
  const p = []; for (const [x, z] of AVM.taban) p.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10);
  sehir.binalar.push({ id: 'avm', p, kat: 0, tarihi: 0, osm: 0, ozel: 'avm' });
  return silinen;
}

// ---- ağ kurucu: tek malzemeli birleşik parça (dörtgen, duvar, kutu, prizma) ----
class Parca {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  dortgen(a, b, c, d, nr, uv) { // a, b, c, d normalin tarafından saat yönünün tersine
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.n.push(nr[0], nr[1], nr[2]);
    this.uv.push(...uv[0], ...uv[1], ...uv[2], ...uv[0], ...uv[2], ...uv[3]);
  }
  // dikey duvar: L → R dışarıdan bakana soldan sağa; u metre (u0'dan), v = (y - v0) / sv
  duvar(L, R, y0, y1, { su = 1, sv = 1, u0 = 0, v0 = 0, d = 0 } = {}) {
    const dx = R[0] - L[0], dz = R[1] - L[1], len = Math.hypot(dx, dz);
    if (len < 1e-4 || y1 - y0 < 1e-4) return len;
    const nr = [-dz / len, 0, dx / len], ox = nr[0] * d, oz = nr[2] * d;
    const ua = u0 / su, ub = (u0 + len) / su, va = (y0 - v0) / sv, vb = (y1 - v0) / sv;
    this.dortgen([L[0] + ox, y0, L[1] + oz], [R[0] + ox, y0, R[1] + oz], [R[0] + ox, y1, R[1] + oz], [L[0] + ox, y1, L[1] + oz], nr, [[ua, va], [ub, va], [ub, vb], [ua, vb]]);
    return len;
  }
  // uv'si verilmiş dikey dörtgen (levha): [u0, v0, u1, v1]
  levha(L, R, y0, y1, [u0, v0, u1, v1], d = 0) {
    const dx = R[0] - L[0], dz = R[1] - L[1], len = Math.hypot(dx, dz), nr = [-dz / len, 0, dx / len], ox = nr[0] * d, oz = nr[2] * d;
    this.dortgen([L[0] + ox, y0, L[1] + oz], [R[0] + ox, y0, R[1] + oz], [R[0] + ox, y1, R[1] + oz], [L[0] + ox, y1, L[1] + oz], nr, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  yatay(x0, z0, x1, z1, y, alt = false, su = 1, sv = 1) {
    const uv = (x, z) => [x / su, z / sv];
    if (!alt) this.dortgen([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], [uv(x0, z0), uv(x0, z1), uv(x1, z1), uv(x1, z0)]);
    else this.dortgen([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [uv(x0, z0), uv(x1, z0), uv(x1, z1), uv(x0, z1)]);
  }
  kutu(x0, y0, z0, x1, y1, z1, { su = 1, sv = 1, v0 = 0, ust = true, alt = false, yuzler = null } = {}) {
    const k = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]; let u = 0;
    for (let i = 0; i < 4; i++) {
      const L = k[i], R = k[(i + 1) % 4], len = Math.hypot(R[0] - L[0], R[1] - L[1]);
      if (!yuzler || yuzler[i]) this.duvar(L, R, y0, y1, { su, sv, u0: u, v0 });
      u += len;
    }
    if (ust) this.yatay(x0, z0, x1, z1, y1, false, su, su);
    if (alt) this.yatay(x0, z0, x1, z1, y0, true, su, su);
  }
  prizma(poli, y0, y1, { su = 1, sv = 1, v0 = 0, ust = true } = {}) {
    let u = 0;
    for (let i = 0; i < poli.length; i++) u += this.duvar(poli[i], poli[(i + 1) % poli.length], y0, y1, { su, sv, u0: u, v0 });
    if (ust) this.kapak(poli, y1, su);
  }
  kapak(poli, y, s = 1) {
    const ucg = THREE.ShapeUtils.triangulateShape(poli.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of ucg) {
      let a = poli[i], b = poli[j], c = poli[k];
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; // yukarı bakan sıra
      this.p.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
      for (let q = 0; q < 3; q++) this.n.push(0, 1, 0);
      this.uv.push(a[0] / s, a[1] / s, b[0] / s, b[1] / s, c[0] / s, c[1] / s);
    }
  }
  geometri() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// ---- dokular (tuval) ----
function rastgele(tohum) { let s = tohum >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return [c, c.getContext('2d')]; };
function doku(c, maxAniso, tekrar = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const ton = (hex, d) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, d); return '#' + c.getHexString(); };

// kompozit panel: 3 × 1,5 m'lik modülde 2 × 2 levha, ince derz, levhadan levhaya hafif ton farkı
function panelDoku(renk, derz, maxAniso, ppm, tohum) {
  const W = 3 * ppm, Hh = 1.5 * ppm, [c, x] = tuval(W, Hh), r = rastgele(tohum);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    x.fillStyle = ton(renk, (r() - 0.5) * 0.025); x.fillRect(i * W / 2, j * Hh / 2, W / 2, Hh / 2);
    const g = x.createLinearGradient(0, j * Hh / 2, 0, (j + 1) * Hh / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.05)');
    x.fillStyle = g; x.fillRect(i * W / 2, j * Hh / 2, W / 2, Hh / 2);
  }
  const d = Math.max(1, Math.round(ppm * 0.014));
  x.fillStyle = derz; x.fillRect(0, 0, W, d); x.fillRect(0, Hh / 2 - d / 2, W, d); x.fillRect(0, 0, d, Hh); x.fillRect(W / 2 - d / 2, 0, d, Hh);
  return doku(c, maxAniso);
}
// hardal lamel: 1 × 0,5 m'de 10 dikey çıta
function lamelDoku(maxAniso, ppm) {
  const W = ppm, Hh = ppm / 2, [c, x] = tuval(W, Hh);
  x.fillStyle = '#5a4120'; x.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 10; i++) {
    const g = x.createLinearGradient(i * W / 10, 0, (i + 0.78) * W / 10, 0);
    g.addColorStop(0, '#e0b45a'); g.addColorStop(0.5, '#c99a3e'); g.addColorStop(1, '#a87b2c');
    x.fillStyle = g; x.fillRect(i * W / 10, 0, W / 10 * 0.78, Hh);
  }
  return doku(c, maxAniso);
}
// vitrin: iki modül yan yana (sol: dükkân camı, sağ: kayar kapılı giriş), 6,5 × 4,55 m; ikinci tuval gece ışığı
function vitrinDoku(maxAniso, ppm) {
  const W = 2 * 6.5 * ppm, Hh = 4.55 * ppm, [c, x] = tuval(W, Hh), [ci, xi] = tuval(W, Hh), r = rastgele(31);
  const m = W / 2, py = (yM) => Hh - yM * ppm; // metre yüksekliği (alttan) → piksel
  xi.fillStyle = '#000'; xi.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 2; k++) {
    const x0 = k * m;
    // iç: tavan ışıkları, raflar, döşeme
    const ic = x.createLinearGradient(0, 0, 0, Hh); ic.addColorStop(0, '#e8e4dc'); ic.addColorStop(0.22, '#9d968a'); ic.addColorStop(0.75, '#6e675e'); ic.addColorStop(1, '#c9c0b0');
    x.fillStyle = ic; x.fillRect(x0, 0, m, Hh);
    const ii = xi.createLinearGradient(0, 0, 0, Hh); ii.addColorStop(0, '#fff6e4'); ii.addColorStop(0.25, '#a89a80'); ii.addColorStop(0.8, '#5e5444'); ii.addColorStop(1, '#b8a888');
    xi.fillStyle = ii; xi.fillRect(x0, 0, m, Hh);
    for (let i = 0; i < 9; i++) { const lx = x0 + (i + 0.5) * m / 9; x.fillStyle = '#fffaf0'; x.fillRect(lx - ppm * 0.25, py(4.35), ppm * 0.5, ppm * 0.06); xi.fillStyle = '#ffffff'; xi.fillRect(lx - ppm * 0.25, py(4.35), ppm * 0.5, ppm * 0.06); }
    if (k === 0) { // giysi askıları, raflar, manken
      const renk = ['#7a2f3a', '#2f4a6e', '#d8cfc0', '#3e5d48', '#b0603a', '#22252a', '#c9a84c', '#8a8f96'];
      for (let i = 0; i < 14; i++) {
        const lx = x0 + r() * m * 0.92, w = ppm * (0.5 + r() * 0.9), y1 = 1.2 + r() * 1.3;
        x.fillStyle = renk[Math.floor(r() * renk.length)]; x.fillRect(lx, py(y1), w, (y1 - 0.5) * ppm);
        xi.fillStyle = 'rgba(70,60,50,0.9)'; xi.fillRect(lx, py(y1), w, (y1 - 0.5) * ppm);
      }
      for (let i = 0; i < 2; i++) { const lx = x0 + m * (0.2 + 0.55 * i); x.fillStyle = '#ece6da'; x.beginPath(); x.ellipse(lx, py(2.05), ppm * 0.12, ppm * 0.14, 0, 0, 7); x.fill(); x.fillRect(lx - ppm * 0.2, py(1.9), ppm * 0.4, ppm * 1.0); x.fillStyle = '#2c3140'; x.fillRect(lx - ppm * 0.18, py(0.9), ppm * 0.36, ppm * 0.45); }
    } else { // derin giriş holü: koyu, uzakta ışık
      x.fillStyle = 'rgba(40,38,34,0.55)'; x.fillRect(x0 + m * 0.18, py(3.2), m * 0.64, 3.2 * ppm);
      x.fillStyle = '#d8d2c4'; x.fillRect(x0 + m * 0.3, py(3.0), m * 0.4, 0.5 * ppm);
    }
    // cam: mavimsi gri ton ve çapraz yansıma
    x.fillStyle = 'rgba(70,96,112,0.32)'; x.fillRect(x0, 0, m, Hh);
    x.save(); x.beginPath(); x.rect(x0, 0, m, Hh); x.clip();
    for (let i = 0; i < 3; i++) { const g = x.createLinearGradient(x0 + m * (0.1 + i * 0.33), 0, x0 + m * (0.3 + i * 0.33), Hh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(x0, 0, m, Hh); }
    x.restore();
    // doğramalar (koyu gri), alt dolu panel, üst kayıt
    const dog = (ctx, renk) => {
      ctx.fillStyle = renk; const t = Math.max(2, ppm * 0.07);
      ctx.fillRect(x0, py(0.4), m, 0.4 * ppm);          // dolu alt şerit
      ctx.fillRect(x0, py(3.62), m, t);                  // üst kayıt
      ctx.fillRect(x0, 0, m, t); ctx.fillRect(x0, py(0.45), m, t);
      const bol = k === 0 ? 3 : 4;
      for (let i = 0; i <= bol; i++) ctx.fillRect(x0 + (i * m) / bol - t / 2, 0, t, Hh);
      if (k === 1) { ctx.fillRect(x0 + m * 0.25, py(3.62), m * 0.5, t * 1.6); for (const f of [0.47, 0.53]) ctx.fillRect(x0 + m * f - t / 3, py(1.6), t * 0.7, ppm * 0.6); } // kayar kapı kolları
    };
    dog(x, '#2a2c2f'); dog(xi, '#000');
  }
  return [doku(c, maxAniso, false), doku(ci, maxAniso, false)];
}
// kule cephesi: 4 aks × 4 kat (12 × 12,4 m); beyaz levha, döşeme bandı, pencere; gece tuvalinde rastgele yanan pencereler
function kuleDoku(maxAniso, ppm) {
  const W = 12 * ppm, Hh = 12.4 * ppm, [c, x] = tuval(W, Hh), [ci, xi] = tuval(W, Hh), r = rastgele(57);
  const ax = W / 4, kt = Hh / 4;
  x.fillStyle = '#e9e7e1'; x.fillRect(0, 0, W, Hh);
  xi.fillStyle = '#000'; xi.fillRect(0, 0, W, Hh);
  for (let j = 0; j < 4; j++) {
    const y0 = j * kt;
    x.fillStyle = '#cfccc4'; x.fillRect(0, y0 + kt - 0.3 * ppm, W, 0.3 * ppm);           // döşeme bandı
    x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(0, y0 + kt - 0.34 * ppm, W, 0.04 * ppm);
    for (let i = 0; i < 4; i++) {
      const pw = 1.75 * ppm, ph = 1.55 * ppm, px = i * ax + (ax - pw) / 2, pyy = y0 + kt - 0.3 * ppm - 0.85 * ppm - ph;
      x.fillStyle = '#f7f6f2'; x.fillRect(px - 0.08 * ppm, pyy - 0.08 * ppm, pw + 0.16 * ppm, ph + 0.16 * ppm);
      const g = x.createLinearGradient(px, pyy, px + pw, pyy + ph); g.addColorStop(0, '#5d7484'); g.addColorStop(0.55, '#34434f'); g.addColorStop(1, '#465866');
      x.fillStyle = g; x.fillRect(px, pyy, pw, ph);
      const perde = r();
      if (perde < 0.45) { x.fillStyle = perde < 0.2 ? '#d9cfbf' : '#b9b2a6'; x.fillRect(px + (perde < 0.25 ? 0 : pw * 0.55), pyy, pw * 0.45, ph); }
      x.fillStyle = '#f3f2ee'; x.fillRect(px + pw / 2 - 0.03 * ppm, pyy, 0.06 * ppm, ph);
      if (r() < 0.38) { // gece yanan pencere
        xi.fillStyle = r() < 0.7 ? '#ffd6a0' : '#e8eeff'; xi.fillRect(px, pyy, pw, ph);
        if (perde < 0.45) { xi.fillStyle = '#ffb870'; xi.fillRect(px + (perde < 0.25 ? 0 : pw * 0.55), pyy, pw * 0.45, ph); }
        xi.fillStyle = '#000'; xi.fillRect(px + pw / 2 - 0.03 * ppm, pyy, 0.06 * ppm, ph);
      }
    }
  }
  return [doku(c, maxAniso), doku(ci, maxAniso)];
}
// yeşil camlı merdiven kulesi: 5,8 × 15,2 m (y -1 … 14,2); kayıtlar, arkada merdiven kolları; gece kol ışıkları
function yesilCamDoku(maxAniso, ppm) {
  const W = 5.8 * ppm, Hh = 15.2 * ppm, [c, x] = tuval(W, Hh), [ci, xi] = tuval(W, Hh);
  const py = (yM) => Hh - (yM + 1) * ppm;
  const g = x.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#4f9c78'); g.addColorStop(0.5, '#2f6f57'); g.addColorStop(1, '#3f8a68');
  x.fillStyle = g; x.fillRect(0, 0, W, Hh);
  xi.fillStyle = '#000'; xi.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 3; k++) { // merdiven kolları (her kat iki kol)
    const y0 = k * 5, y1 = y0 + 2.5, y2 = y0 + 5;
    x.strokeStyle = 'rgba(20,45,35,0.75)'; x.lineWidth = ppm * 0.35;
    x.beginPath(); x.moveTo(0.3 * ppm, py(y0 + 0.2)); x.lineTo(W - 0.3 * ppm, py(y1)); x.lineTo(0.3 * ppm, py(y2 - 0.2)); x.stroke();
    xi.strokeStyle = '#9fffd0'; xi.lineWidth = ppm * 0.08;
    xi.beginPath(); xi.moveTo(0.3 * ppm, py(y0 + 1.1)); xi.lineTo(W - 0.3 * ppm, py(y1 + 0.9)); xi.lineTo(0.3 * ppm, py(y2 - 0.2 + 0.9)); xi.stroke();
  }
  const t = Math.max(2, ppm * 0.06);
  x.fillStyle = '#26453a';
  for (let yM = -1; yM <= 14.2; yM += 1.2) x.fillRect(0, py(yM) - t / 2, W, t);
  for (let i = 0; i <= 4; i++) x.fillRect((i * W) / 4 - t / 2, 0, t, Hh);
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(W * 0.08, 0, W * 0.1, Hh);
  return [doku(c, maxAniso, false), doku(ci, maxAniso, false)];
}
// gökkuşağı ışık şeridi: yan yana yedi renkli dikey çizgi
function gokkusagiDoku(maxAniso) {
  const [c, x] = tuval(70, 8), R = ['#e8344a', '#f2852c', '#f6d33a', '#43b649', '#2c9ad8', '#6a4bc4', '#d94aa8'];
  R.forEach((r, i) => { x.fillStyle = r; x.fillRect(i * 10, 0, 8, 8); x.fillStyle = '#1d1f22'; x.fillRect(i * 10 + 8, 0, 2, 8); });
  return doku(c, maxAniso, false);
}
// kaldırım taşı: 2 × 2 m'de 0,5 m'lik açık gri karolar
function kaplamaDoku(maxAniso, ppm) {
  const W = 2 * ppm, [c, x] = tuval(W, W), r = rastgele(91), k = W / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = ton('#b9b4aa', (r() - 0.5) * 0.06); x.fillRect(i * k, j * k, k, k); }
  x.fillStyle = '#8d877c'; const d = Math.max(1, ppm * 0.02);
  for (let i = 0; i < 4; i++) { x.fillRect(i * k, 0, d, W); x.fillRect(0, i * k, W, d); }
  return doku(c, maxAniso);
}

// ---- tabela atlası: her tabela kendi dikdörtgeninde (renk tuvali + gece ışığı tuvali) ----
const TABELA = {
  avm:      { en: 9.6, boy: 1.25 },
  lc:       { en: 7.0, boy: 1.6 },
  migros:   { en: 7.2, boy: 1.7 },
  tekzen:   { en: 5.6, boy: 1.45 },
  playpark: { en: 6.2, boy: 1.35 },
  kemal:    { en: 9.0, boy: 1.25 },
  watsons:  { en: 4.6, boy: 0.9 },
  flo:      { en: 2.8, boy: 0.9 },
  bowling:  { en: 6.6, boy: 1.5 },
  colins:   { en: 5.6, boy: 1.15 },
  eczane:   { en: 6.4, boy: 0.9 },
};
function tabelaAtlasi(maxAniso, mobil) {
  const W = mobil ? 1024 : 2048, PPM = mobil ? 52 : 104, BOS = 6;
  // raf yerleşimi
  let x = BOS, y = BOS, satir = 0; const yer = {};
  for (const [ad, t] of Object.entries(TABELA)) {
    const w = Math.round(t.en * PPM), h = Math.round(t.boy * PPM);
    if (x + w + BOS > W) { x = BOS; y += satir + BOS; satir = 0; }
    yer[ad] = { x, y, w, h }; x += w + BOS; satir = Math.max(satir, h);
  }
  const Hh = 2 ** Math.ceil(Math.log2(y + satir + BOS));
  const [c, g] = tuval(W, Hh), [ci, gi] = tuval(W, Hh);
  gi.fillStyle = '#000'; gi.fillRect(0, 0, W, Hh);
  const SANS = '"Arial", "Helvetica", sans-serif', SERIF = '"Georgia", "Times New Roman", serif';
  const yaz = (ctx, metin, r, renk, { font = SANS, kalin = 'bold', oran = 0.72, sx = 0.5, hiza = 'center', genis = 0.9 } = {}) => {
    let px = r.h * oran; ctx.font = `${kalin} ${px}px ${font}`;
    const olc = ctx.measureText(metin).width, sig = r.w * genis;
    if (olc > sig) { px *= sig / olc; ctx.font = `${kalin} ${px}px ${font}`; }
    ctx.fillStyle = renk; ctx.textAlign = hiza; ctx.textBaseline = 'middle';
    ctx.fillText(metin, r.x + r.w * sx, r.y + r.h * 0.54);
  };
  const kutuCiz = (ctx, r, renk, yc = 0.08) => { ctx.fillStyle = renk; const k = r.h * yc; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(r.x, r.y, r.w, r.h, k) : ctx.rect(r.x, r.y, r.w, r.h); ctx.fill(); };
  const ikisi = (fn) => { fn(g, false); fn(gi, true); };
  ikisi((ctx, i) => yaz(ctx, YAZI.avm, yer.avm, i ? '#4fd36a' : '#2f8f3e', { kalin: 'bold', oran: 0.78 }));
  ikisi((ctx, i) => { kutuCiz(ctx, yer.lc, i ? '#d8dde8' : '#ffffff', 0.04); yaz(ctx, YAZI.lc, yer.lc, '#1c3f95', { oran: 0.62, genis: 0.86 }); });
  ikisi((ctx, i) => yaz(ctx, YAZI.migros, yer.migros, i ? '#ff9a3c' : '#f07d1e', { oran: 0.8, genis: 0.95 }));
  ikisi((ctx, i) => { kutuCiz(ctx, yer.tekzen, i ? '#ff8a30' : '#ec6f1c', 0.06); yaz(ctx, YAZI.tekzen, yer.tekzen, '#ffffff', { oran: 0.62 }); });
  ikisi((ctx, i) => { // PlayPark: koyu levha, harf harf renkli
    kutuCiz(ctx, yer.playpark, i ? '#000' : '#2b2e34', 0.18);
    const r = yer.playpark, harf = [...YAZI.playpark], R = ['#e8344a', '#f2852c', '#f6d33a', '#43b649', '#2c9ad8', '#6a4bc4', '#d94aa8', '#1fb6a8'];
    let px = r.h * 0.66; ctx.font = `bold ${px}px ${SANS}`;
    const top = ctx.measureText(YAZI.playpark).width; if (top > r.w * 0.86) { px *= (r.w * 0.86) / top; ctx.font = `bold ${px}px ${SANS}`; }
    let lx = r.x + (r.w - ctx.measureText(YAZI.playpark).width) / 2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    harf.forEach((h, k) => { ctx.fillStyle = R[k % R.length]; ctx.fillText(h, lx, r.y + r.h * (k % 2 ? 0.5 : 0.57)); lx += ctx.measureText(h).width; });
  });
  ikisi((ctx) => yaz(ctx, YAZI.kemal, yer.kemal, '#f4f1ea', { font: SERIF, kalin: 'bold', oran: 0.7 }));
  ikisi((ctx, i) => yaz(ctx, YAZI.watsons, yer.watsons, i ? '#2ad6e0' : '#0f9aa6', { oran: 0.82 }));
  ikisi((ctx) => { kutuCiz(ctx, yer.flo, '#e21f26', 0.08); yaz(ctx, YAZI.flo, yer.flo, '#ffffff', { oran: 0.75 }); });
  ikisi((ctx) => { // Bowling: lobut resmi + yazı
    const r = yer.bowling, cx = r.x + r.h * 0.45, cy = r.y + r.h / 2;
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(cx, cy + r.h * 0.16, r.h * 0.17, r.h * 0.26, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy - r.h * 0.26, r.h * 0.09, r.h * 0.12, 0, 0, 7); ctx.fill(); ctx.fillRect(cx - r.h * 0.06, cy - r.h * 0.2, r.h * 0.12, r.h * 0.22);
    ctx.fillStyle = '#e8344a'; ctx.fillRect(cx - r.h * 0.08, cy - r.h * 0.13, r.h * 0.16, r.h * 0.04);
    yaz(ctx, YAZI.bowling, { x: r.x + r.h * 0.9, y: r.y, w: r.w - r.h * 0.9, h: r.h }, '#f4f1ea', { font: SERIF, kalin: 'italic bold', oran: 0.74 });
  });
  ikisi((ctx, i) => { kutuCiz(ctx, yer.colins, i ? '#22335a' : '#1b2846', 0.05); yaz(ctx, YAZI.colins, yer.colins, '#ffffff', { oran: 0.6 }); });
  ikisi((ctx) => { // eczane: kırmızı levha, solda beyaz kutuda kırmızı E
    const r = yer.eczane; kutuCiz(ctx, r, '#d3202a', 0.06);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(r.x + r.h * 0.12, r.y + r.h * 0.12, r.h * 0.76, r.h * 0.76);
    yaz(ctx, 'E', { x: r.x + r.h * 0.12, y: r.y + r.h * 0.1, w: r.h * 0.76, h: r.h * 0.76 }, '#d3202a', { oran: 0.95 });
    yaz(ctx, YAZI.eczane, { x: r.x + r.h, y: r.y, w: r.w - r.h, h: r.h }, '#ffffff', { oran: 0.56 });
  });
  const uv = {};
  for (const [ad, r] of Object.entries(yer)) uv[ad] = [r.x / W, 1 - (r.y + r.h) / Hh, (r.x + r.w) / W, 1 - r.y / Hh];
  const t = doku(c, maxAniso, false), ti = doku(ci, maxAniso, false);
  t.flipY = ti.flipY = true;
  return { t, ti, uv };
}

// ---- kurulum ----
export function avmKur(zemin, { maxAniso = 4, mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'avm';
  // taban: ön yüz boyunca arazinin ortalaması (kuzey köşe ~0,7 m alçak, güneydoğu ~0,6 m yüksek; kaldırım rampayla bağlanır)
  let top = 0, say = 0;
  for (let s = 0; s <= EN; s += 5) { const [x, z] = dunya(s, 0); top += zemin.y(x, z); say++; }
  const Y0 = top / say;
  grup.position.set(T[0], Y0, T[1]); grup.rotation.y = Math.atan2(-U[1], U[0]); // yerel x → U, yerel z → N

  const PPM = mobil ? 48 : 96;
  const kremT = panelDoku('#e9e2cf', '#bdb5a0', maxAniso, PPM, 3), koyuT = panelDoku('#3c3f43', '#26282b', maxAniso, PPM, 5);
  const [vitrinT, vitrinI] = vitrinDoku(maxAniso, mobil ? 40 : 80), [kuleT, kuleI] = kuleDoku(maxAniso, mobil ? 21 : 42);
  const [yesilT, yesilI] = yesilCamDoku(maxAniso, mobil ? 24 : 48), gokT = gokkusagiDoku(maxAniso), atlas = tabelaAtlasi(maxAniso, mobil);
  const S = (ek) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...ek });
  const M = {
    krem: S({ map: kremT, roughness: 0.7 }),
    koyu: S({ map: koyuT, roughness: 0.5, metalness: 0.15 }),
    lamel: S({ map: lamelDoku(maxAniso, PPM), roughness: 0.6 }),
    granit: S({ color: '#4a4744', roughness: 0.45, metalness: 0.05 }),
    vitrin: S({ map: vitrinT, emissive: '#ffffff', emissiveMap: vitrinI, emissiveIntensity: 0.2, roughness: 0.15, metalness: 0.25 }),
    kule: S({ map: kuleT, emissive: '#ffffff', emissiveMap: kuleI, emissiveIntensity: 0, roughness: 0.55 }),
    sari: S({ color: '#e3b23c', roughness: 0.55 }),
    beyaz: S({ color: '#f1efe9', roughness: 0.6 }),
    korkuluk: S({ color: '#4c5a63', roughness: 0.2, metalness: 0.4 }),
    cam: S({ color: '#b4c6cf', roughness: 0.12, metalness: 0.35 }),
    yesil: S({ map: yesilT, emissive: '#ffffff', emissiveMap: yesilI, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }),
    gok: S({ map: gokT, emissive: '#ffffff', emissiveMap: gokT, emissiveIntensity: 0.35, roughness: 0.4 }),
    tabela: S({ map: atlas.t, emissive: '#ffffff', emissiveMap: atlas.ti, emissiveIntensity: 0.05, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    dam: S({ color: '#8e8b85', roughness: 0.95 }),
    metal: S({ color: '#a3a8ab', roughness: 0.5, metalness: 0.4 }),
    kaplama: S({ map: kaplamaDoku(maxAniso, mobil ? 64 : 128), roughness: 0.9 }),
    asfalt: S({ color: '#4a4c4f', roughness: 0.95 }),
    cizgi: S({ color: '#e9e7e0', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
  };
  const P = {}; const pa = (ad) => (P[ad] ??= new Parca());
  const KP = { su: 3, sv: 1.5 }; // panel ölçeği

  // ===== podyum =====
  // granit kaide (gömülü temelden vitrin altına) ve arka/yan dolu duvarlar
  const DIP = -4;
  pa('granit').duvar([0, 0], [0, DER], DIP, H.kaide); pa('granit').duvar([EN, 0], [0, 0], DIP, H.kaide);
  pa('granit').yatay(0, 0, EN, 0.3, H.kaide); pa('granit').yatay(0, 0.3, 0.3, DER, H.kaide);
  // arka ve güneydoğu yüzleri: krem panel (dam korkuluğu dahil), içte korkuluğun arka yüzü
  const arka = [[[0, DER], [KX, DER]], [[KX, DER], [KX, KD]], [[KX, KD], [EN, KD]], [[EN, KD], [EN, 0]]];
  for (const [L, R] of arka) { pa('krem').duvar(L, R, DIP, H.ust, KP); pa('krem').duvar(R, L, H.dam, H.ust, KP); pa('krem').yatay(Math.min(L[0], R[0]) - 0.15, Math.min(L[1], R[1]) - 0.15, Math.max(L[0], R[0]) + 0.15, Math.max(L[1], R[1]) + 0.15, H.ust + 0.001); }
  // güneydoğu yüzündeki yarık pencereler (fotoğraf: kulenin altındaki beyaz dolu duvar)
  for (let i = 0; i < 5; i++) { const z = 1.6 + i * 2.6; pa('korkuluk').duvar([EN, z + 0.5], [EN, z], 1.8, 10.4, { d: 0.03 }); }
  // arka servis kapıları
  for (const x of [12, 38]) pa('korkuluk').duvar([x, DER], [x + 3.2, DER], 0, 3.4, { d: 0.03 });
  // dam: membran, klima makineleri
  pa('dam').kapak(PODYUM, H.dam);
  const r = rastgele(13);
  for (const [x, z, w, d, h] of [[9, 12, 6, 3, 1.8], [17, 20, 4, 4, 2.2], [26, 10, 7, 2.5, 1.5], [33, 22, 5, 3.5, 2.0], [12, 26, 3, 3, 1.2], [38, 14, 3.5, 2.2, 1.6], [24, 28, 8, 1.6, 1.1]]) {
    pa('metal').kutu(x, H.dam, z, x + w, H.dam + h, z + d);
    if (r() < 0.6) pa('korkuluk').kutu(x + 0.4, H.dam + h, z + 0.4, x + 1.4, H.dam + h + 0.3, z + 1.4);
  }
  pa('metal').kutu(9, H.dam + 0.5, 15, 33, H.dam + 1.1, 15.6); // kanal

  // ---- iki sokak yüzü (ön: z = 0, otopark: x = 0) ortak düzeni ----
  // yüz: L → R yön vektörü ve dışarı normali; konum a (yüzün başından), d (dışarı) → yerel x, z
  const YUZ = {
    on:  { bas: [EN, 0], r: [-1, 0], n: [0, -1], uzun: EN },
    yan: { bas: [0, 0], r: [0, 1], n: [-1, 0], uzun: DER },
  };
  const yp = (Y, a, d) => [Y.bas[0] + Y.r[0] * a + Y.n[0] * d, Y.bas[1] + Y.r[1] * a + Y.n[1] * d];
  // yüz koordinatında kutu (a0..a1 boyunca, d0..d1 dışarı) → yerel kutu
  const yKutu = (ad, Y, a0, a1, y0, y1, d0, d1, o) => {
    const p = yp(Y, a0, d0), q = yp(Y, a1, d1);
    pa(ad).kutu(Math.min(p[0], q[0]), y0, Math.min(p[1], q[1]), Math.max(p[0], q[0]), y1, Math.max(p[1], q[1]), o);
  };
  const yDuvar = (ad, Y, a0, a1, y0, y1, d = 0, o = {}) => pa(ad).duvar(yp(Y, a0, d), yp(Y, a1, d), y0, y1, { u0: a0, ...o });
  const yLevha = (ad, Y, a0, a1, y0, y1, uv, d) => pa(ad).levha(yp(Y, a0, d), yp(Y, a1, d), y0, y1, uv);
  // ön yüzde a = EN - x (dışarıdan bakana sağ -x); otopark yüzünde a = z
  const onA = (x) => EN - x;

  // her yüz: vitrin cephesi (0,3 m içeride), saçak (çerçevenin alt kolu), koyu bant, lamel, üst alın; araya krem dikmeler
  const cephe = (Y, { vitrinler, dikmeler, kapilar }) => {
    // koyu bant, lamel bandı (duvar düzleminde)
    yDuvar('koyu', Y, 0, Y.uzun, H.sacak, H.bant, 0, KP);
    yDuvar('lamel', Y, 0, Y.uzun, H.bant, H.lamel, 0, { su: 1, sv: 0.5 });
    // vitrin camları: her bölme kendi modülü (doku u 0 … 0,5), kapılar sağ yarı
    const v0 = H.kaide, vv = (y) => (y - v0) / 4.55;
    for (const [a0, a1] of vitrinler) yLevha('vitrin', Y, a0, a1, v0, H.vitrin, [0, 0, 0.5 * Math.min(1, (a1 - a0) / 6.5), vv(H.vitrin)], -0.3);
    for (const [a0, a1] of kapilar) yLevha('vitrin', Y, a0, a1, v0, H.vitrin, [0.5, 0, 1, vv(H.vitrin)], -0.28);
    // vitrin arası koyu ayaklar
    for (const a of dikmeler.ayak) yKutu('koyu', Y, a - 0.25, a + 0.25, H.kaide, H.vitrin, -0.3, 0, KP);
    // saçak ve üst alın (taşan çerçeve), alın altı lamel
    // köşede çakışmasın: ön yüzün kutuları köşeyi (x < 0) kapsar, otopark yüzününkiler ön kutunun arkasından başlar
    const onMu = Y === YUZ.on, a1 = Y.uzun + (onMu ? CIK : 0);
    yKutu('krem', Y, onMu ? 0 : 0.3, a1, H.vitrin, H.sacak, -0.3, CIK, { ...KP, alt: true });
    yKutu('krem', Y, 0, a1, H.lamel, H.ust, 0, CIK, KP);
    // saçak ve alın altları
    const p0 = yp(Y, 0, 0), p1 = yp(Y, Y.uzun, CIK);
    pa('lamel').yatay(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), H.lamel - 0.001, true, 1, 0.5);
    // krem dikmeler (çerçeveyi bölümlere ayırır)
    for (const a of dikmeler.ust) yKutu('krem', Y, a - 0.3, a + 0.3, H.vitrin - 0.05, H.ust + 0.05, 0, CIK + 0.05, KP);
  };
  // ön yüz: a = 0 güneydoğu ucu (B), a = 70 kuzey köşe (T)
  const onBolmeler = (araliklar) => araliklar.map(([x0, x1]) => [onA(x1), onA(x0)]);
  cephe(YUZ.on, {
    vitrinler: onBolmeler([[0.6, 7.2], [7.7, 14.3], [14.8, 22.6], [35.9, 42.5], [43, 49.6], [50.1, 56.7], [57.2, 63.8], [64.3, 69.8]]),
    kapilar: onBolmeler([[28.8, 35.4]]),
    dikmeler: { ayak: [7.45, 14.55, 35.65, 42.75, 49.85, 56.95, 64.05, 69.75].map(onA), ust: [8.5, 29.3, 45.6, 69.75].map(onA) },
  });
  // otopark yüzü: a = z (köşeden içeri)
  cephe(YUZ.yan, {
    vitrinler: [[7.7, 14.3], [14.8, 21.4], [21.9, 28.5], [29, 33.8]],
    kapilar: [[0.6, 7.2]],
    dikmeler: { ayak: [7.45, 14.55, 21.65, 28.75, 33.75], ust: [8.5, 33.75] },
  });
  // köşe dikmesi: iki yüzün çerçevesini bağlar
  pa('krem').kutu(-CIK - 0.05, H.kaide, -CIK - 0.05, 0.6, H.ust + 0.05, 0.6, KP);
  // tabelalı köşe başlığı (iki yöne taşar), altı lamel
  pa('krem').kutu(-KOSE.cik, KOSE.y0, -KOSE.cik, KOSE.a, KOSE.y1, KOSE.a, KP);
  pa('lamel').yatay(-KOSE.cik, -KOSE.cik, KOSE.a, 0, KOSE.y0 - 0.001, true, 1, 0.5);
  pa('lamel').yatay(-KOSE.cik, 0, 0, KOSE.a, KOSE.y0 - 0.001, true, 1, 0.5);
  pa('krem').kutu(0, H.dam, 0, KOSE.a, KOSE.y0, KOSE.a, { ...KP, ust: false }); // başlığın altı dama kadar dolu

  // yeşil camlı merdiven kulesi (ön yüzden 1,4 m taşar, korkuluğun üstüne çıkar)
  { const { x0, x1, d, h } = MERD, sv = 15.2, v0 = -1, wu = x1 - x0;
    pa('yesil').levha([x1, -d], [x0, -d], v0, h, [0, 0, 1, 1]);
    pa('yesil').levha([x0, -d], [x0, 0], v0, h, [0, 0, d / wu, 1]);
    pa('yesil').levha([x1, 0], [x1, -d], v0, h, [1 - d / wu, 0, 1, 1]);
    pa('yesil').levha([x0, 0], [x1, 0], H.ust, h, [0, (H.ust - v0) / sv, 1, 1]); // dam üstünde kalan arka yüz
    pa('krem').kutu(x0 - 0.15, h, -d - 0.15, x1 + 0.15, h + 0.35, 0.3, KP); }
  // gökkuşağı ışık şeritleri (ön yüzde kulenin yanında, otopark yüzünde Tekzen'in ardında)
  pa('gok').kutu(44.4, 0.5, -1.1, 45.2, H.ust - 0.2, 0);
  pa('gok').kutu(-1.1, 0.5, 29.6, 0, H.ust - 0.2, 30.3);

  // tabelalar (koyu bantta ve saçak alnında)
  const UV = atlas.uv;
  const onT = (ad, xOrta, yOrta, en = TABELA[ad].en, boy = TABELA[ad].boy, d = 0.04) => yLevha('tabela', YUZ.on, onA(xOrta + en / 2), onA(xOrta - en / 2), yOrta - boy / 2, yOrta + boy / 2, UV[ad], d);
  const yanT = (ad, zOrta, yOrta, en = TABELA[ad].en, boy = TABELA[ad].boy, d = 0.04) => yLevha('tabela', YUZ.yan, zOrta - en / 2, zOrta + en / 2, yOrta - boy / 2, yOrta + boy / 2, UV[ad], d);
  const bantY = (H.sacak + H.bant) / 2, sacakY = (H.vitrin + H.sacak) / 2;
  onT('kemal', 16.0, bantY + 0.2);
  onT('bowling', 37.3, bantY + 0.4);
  onT('colins', 57.8, bantY + 0.2);
  onT('watsons', 13.5, sacakY, undefined, undefined, CIK + 0.03);
  onT('flo', 52.8, sacakY, undefined, undefined, CIK + 0.03);
  onT('eczane', 61.4, sacakY, undefined, undefined, CIK + 0.03);
  yanT('lc', 12.3, bantY + 0.75, 6.6);
  yanT('migros', 19.6, bantY + 0.75, 6.8);
  yanT('tekzen', 26.2, bantY + 0.75, 5.2);
  yanT('playpark', 12.6, H.sacak + 0.85, undefined, undefined, 0.04);
  // köşe başlığında "Doğubayazıt AVM" (iki yüzde)
  { const yO = (KOSE.y0 + KOSE.y1) / 2, { en, boy } = TABELA.avm, m = (KOSE.a - KOSE.cik) / 2;
    pa('tabela').levha([m + en / 2, -KOSE.cik - 0.03], [m - en / 2, -KOSE.cik - 0.03], yO - boy / 2, yO + boy / 2, UV.avm);
    pa('tabela').levha([-KOSE.cik - 0.03, m - en / 2], [-KOSE.cik - 0.03, m + en / 2], yO - boy / 2, yO + boy / 2, UV.avm); }

  // ===== kule =====
  { const { x0, x1, z0, z1, kat, katH } = KULE, yT = H.dam + kat * katH, KS = { su: 12, sv: 12.4, v0: H.dam };
    pa('kule').prizma([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], H.dam, yT, { ...KS, ust: false });
    pa('krem').kutu(x0 - 0.1, yT, z0 - 0.1, x1 + 0.1, yT + 1.1, z1 + 0.1, KP);       // korkuluk/kapak
    pa('krem').kutu(55, yT + 1.1, 5.5, 61, yT + 3.6, 10, KP);                         // asansör odası
    pa('metal').kutu(63, yT + 1.1, 9, 64.2, yT + 2.4, 10.2);
    // balkonlar: ön yüzde üç aks (ilki sarı), otopark yanındaki dar yüzde sarı şerit, arkada iki aks
    for (let k = 1; k < kat; k++) {
      const y = H.dam + k * katH;
      for (const [b0, b1, sari] of [[x0 + 1.2, x0 + 6.2, true], [x0 + 9.5, x0 + 13.5, false], [x1 - 6, x1 - 1.4, false]]) {
        pa('beyaz').kutu(b0, y - 0.18, z0 - 1.3, b1, y, z0, { alt: true });
        pa(sari ? 'sari' : 'cam').kutu(b0, y, z0 - 1.3, b1, y + 1.05, z0 - 1.18);
        pa(sari ? 'sari' : 'beyaz').kutu(b0, y + 1.05, z0 - 1.32, b1, y + 1.12, z0 - 1.16); // küpeşte
        for (const bx of [b0, b1 - 0.08]) pa(sari ? 'sari' : 'beyaz').kutu(bx, y, z0 - 1.3, bx + 0.08, y + 1.12, z0);
      }
      pa('beyaz').kutu(x0 - 1.3, y - 0.18, z1 - 5.2, x0, y, z1 - 0.6, { alt: true });
      pa('sari').kutu(x0 - 1.3, y, z1 - 5.2, x0 - 1.18, y + 1.05, z1 - 0.6);
      for (const bx of [x0 + 2, x1 - 7]) { pa('beyaz').kutu(bx, y - 0.18, z1, bx + 4.5, y, z1 + 1.2, { alt: true }); pa('cam').kutu(bx, y, z1 + 1.08, bx + 4.5, y + 1.05, z1 + 1.2); }
    }
  }

  // ===== kaldırım: ön ve otopark yanı; binaya yaklaştıkça taban kotuna rampayla çıkar =====
  const kaplamaY = (s, t) => { // dünya y
    const [x, z] = dunya(s, t), g = zemin.y(x, z) + 0.06, d = Math.max(-s, -t);
    const f = d <= 1.5 ? 1 : Math.max(0, (KAPLAMA - d) / (KAPLAMA - 1.5));
    return g + Math.max(0, Y0 + 0.03 - g) * f;
  };
  const kaplamada = (s, t) => (t >= -KAPLAMA && t <= 0 && s >= -KAPLAMA && s <= SE_SOKAK) || (s >= -KAPLAMA && s <= 0 && t >= 0 && t <= YAN_KAPLAMA);
  { const ag = (s0, t0, s1, t1, adim) => {
      const ns = Math.max(1, Math.ceil((s1 - s0) / adim)), nt = Math.max(1, Math.ceil((t1 - t0) / adim)), P = [], UVs = [], I = [];
      for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
        const s = s0 + (s1 - s0) * (i / ns), t = t0 + (t1 - t0) * (j / nt);
        P.push(s, kaplamaY(s, t) - Y0, t); UVs.push(s / 2, t / 2);
      }
      for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1; I.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); g.setIndex(I);
      g.computeVertexNormals(); return g;
    };
    const adim = mobil ? 2.4 : 1.2;
    for (const g of [ag(-KAPLAMA, -KAPLAMA, SE_SOKAK, 0, adim), ag(-KAPLAMA, 0, 0, YAN_KAPLAMA, adim)]) {
      const m = new THREE.Mesh(g, M.kaplama); m.receiveShadow = true; m.name = 'avm_kaplama'; grup.add(m);
    } }

  // otopark: araziyi izleyen asfalt; dışta bir sıra, ortada sırt sırta iki sıra dik park yeri (5 m derin, 2,5 m aralık), aralarda geçiş
  { const { s0, s1, t0, t1 } = OTOPARK, adim = mobil ? 3 : 1.5;
    const ns = Math.ceil((s1 - s0) / adim), nt = Math.ceil((t1 - t0) / adim), Pp = [], I = [];
    const yy = (s, t) => { const [x, z] = dunya(s, t); return zemin.y(x, z) + 0.05 - Y0; };
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const s = s0 + (s1 - s0) * (i / ns), t = t0 + (t1 - t0) * (j / nt); Pp.push(s, yy(s, t), t); }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.asfalt); m.receiveShadow = true; m.name = 'avm_otopark'; grup.add(m);
    const cz = pa('cizgi'), w = 0.12, ta = t0 + 1.5, tb = t1 - 1;
    const tY = (sa, sb, ta_, tb_) => Math.max(yy(sa, ta_), yy(sb, ta_), yy(sa, tb_), yy(sb, tb_)) + 0.03; // çizgi araziye gömülmesin
    for (const [sa, sb] of [[s0 + 0.5, s0 + 5.5], [s0 + 11.5, s0 + 16.5], [s0 + 16.5, s0 + 21.5]])
      for (let t = ta; t <= tb + 1e-6; t += 2.5) cz.yatay(sa, t - w / 2, sb, t + w / 2, tY(sa, sb, t, t));
    for (const sd of [s0 + 0.5, s0 + 16.5]) cz.yatay(sd - w / 2, ta, sd + w / 2, tb, tY(sd, sd, ta, tb)); // dip çizgileri
  }

  // parçaları ağa çevir
  const GOLGESIZ = new Set(['tabela', 'gok', 'vitrin', 'cizgi']);
  for (const [ad, p] of Object.entries(P)) {
    const g = p.geometri(); if (!g) continue;
    const m = new THREE.Mesh(g, M[ad]); m.name = 'avm_' + ad;
    m.castShadow = !GOLGESIZ.has(ad); m.receiveShadow = ad !== 'tabela';
    grup.add(m);
  }
  grup.updateMatrixWorld(true);
  for (const c of grup.children) c.matrixAutoUpdate = false;

  // yürüme/sürüş yüzeyi: kaldırım rampası (köyler.js gibi zemin.yuzeyY sarılır)
  const yx0 = Math.min(...[[-KAPLAMA, -KAPLAMA], [SE_SOKAK, -KAPLAMA], [-KAPLAMA, YAN_KAPLAMA], [0, YAN_KAPLAMA], [SE_SOKAK, 0]].map(([s, t]) => dunya(s, t)[0])) - 1;
  const yx1 = Math.max(...[[-KAPLAMA, -KAPLAMA], [SE_SOKAK, -KAPLAMA], [-KAPLAMA, YAN_KAPLAMA], [0, YAN_KAPLAMA], [SE_SOKAK, 0]].map(([s, t]) => dunya(s, t)[0])) + 1;
  const yz0 = Math.min(...[[-KAPLAMA, -KAPLAMA], [SE_SOKAK, -KAPLAMA], [-KAPLAMA, YAN_KAPLAMA], [0, YAN_KAPLAMA], [SE_SOKAK, 0]].map(([s, t]) => dunya(s, t)[1])) - 1;
  const yz1 = Math.max(...[[-KAPLAMA, -KAPLAMA], [SE_SOKAK, -KAPLAMA], [-KAPLAMA, YAN_KAPLAMA], [0, YAN_KAPLAMA], [SE_SOKAK, 0]].map(([s, t]) => dunya(s, t)[1])) + 1;
  const eskiYuzey = zemin.yuzeyY;
  if (eskiYuzey) zemin.yuzeyY = (x, z) => {
    if (x >= yx0 && x <= yx1 && z >= yz0 && z <= yz1) { const [s, t] = yerel(x, z); if (kaplamada(s, t)) return kaplamaY(s, t); }
    return eskiYuzey(x, z);
  };

  let sonGece = -1;
  return {
    grup, Y0,
    guncelle(gece = 0) { // gece 0…1 (zaman.js)
      const g = Math.round(gece * 20) / 20; if (g === sonGece) return; sonGece = g;
      M.vitrin.emissiveIntensity = 0.2 + 0.85 * g;
      M.kule.emissiveIntensity = 0.95 * g;
      M.yesil.emissiveIntensity = 0.7 * g;
      M.gok.emissiveIntensity = 0.35 + 1.1 * g;
      M.tabela.emissiveIntensity = 0.05 + 1.25 * g;
    },
  };
}
