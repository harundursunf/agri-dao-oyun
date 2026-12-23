// Doğubayazıt AVM (kodla çizim): Rıfkı Başkaya Cad. No:17, Çiftepınar Mah.; Ağustos 2018'de açıldı.
// Konum: OSM'de AVM olarak işaretli değil; aynı adresi taşıyan Tekzen düğümü (n6041333759: 39,54734 K, 44,08232 D)
// oyunda (-4024, -2993). Yerleşim Bing/Esri uydu görüntüsünden ve kullanıcının dört fotoğrafından (ciktilar/avm/):
//   - ön yüz Rıfkı Başkaya Cd. boyunca ~70 m, yol ekseninden 10 m içeride; derinlik 34 m, güneydoğu ucu 14 m
//     (arkasında kırmızı çatılı başka bir yapı var)
//   - beyaz çerçeve (üst alın ve saçak) iki sokak yüzünü köşede kesilmeden dolanır; "Doğubayazıt AVM" yazısı otopark yüzünün başında
//   - çerçevenin içi: altta gri pano (tabelalar), üstte köşede koyu yeşil cam, uca doğru hardal lamel; sonra dolu beyaz duvar
//   - otopark yüzü: LC Waikiki, Migros, Tekzen; altında PlayPark ve Big Yellow Taxi; zemin katı koyu yeşil cam
//   - cadde yüzü: köşede kapalı otopark girişi, Kemal Tanca, Colin's, Watsons, yeşil çıtalı merdiven kulesi, Bowling, FLO
//   - beyaz duvarlarda dikey yarıklar; gece renkli ışık verir (akşam fotoğrafı)
//   - güneydoğu ucunda 12 katlı konut kulesi (beyaz cephe, sarı balkon şeridi); altında üç yarıklı beyaz duvar
//   - kulenin otopark yüzü geniş: 2026-12-22 videosunda (ciktilar/merkez/gercek/video3) iki kareden ölçüldü, köşeden 46 m geride,
//     ~41 m boyunda; gri balkon bantları, sarı blok, sağda ve üstte beyaz çerçeve. Arka kanadın kalınlığı görünmüyor (6 m varsayım)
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
const MERD = { x0: 22.8, x1: 28.6, d: 1.4, h: 15.2 };          // yeşil çıtalı merdiven kulesi (ön yüzden taşar)
const KULE = { x0: 46, x1: 69.5, z0: 2, z1: 13.5, kat: 12, katH: 3.1, kanat: { x1: KX, z1: 42.5 } }; // kanat: otopark yüzü boyunca arkaya uzanan dar kol
// çarpışma ve harita tabanı: podyum + kulenin arka kanadı + merdiven kulesinin çıkıntısı
const TABAN = [[0, 0], [0, DER], [KULE.x0, DER], [KULE.x0, KULE.kanat.z1], [KX, KULE.kanat.z1], [KX, KD], [EN, KD], [EN, 0], [MERD.x1, 0], [MERD.x1, -MERD.d], [MERD.x0, -MERD.d], [MERD.x0, 0]];
const H = { kaide: 0.45, vitrin: 4.6, sacak: 6.4, bant: 10.6, cam: 11.0, alin: 12.7, ust: 14.4, dam: 12.0 }; // bant: gri panonun üstü; cam … alin: teras camı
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
  avm: 'Doğubayazıt AVM', lc: 'LC WAIKIKI', migros: 'MIGROS', tekzen: 'TEKZEN', playpark: 'PlayPark', taksi: 'BIG YELLOW TAXI',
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
  || (s > KULE.x0 - 0.5 && s < KX + 0.5 && t >= DER && t < KULE.kanat.z1 + 0.5)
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
    dog(x, '#1c3a31'); dog(xi, '#000');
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
// koyu yeşil atlas, 12 × 15,2 m: solda merdiven kulesinin yatay çıtaları (u 0 … 0,5), sağda altta zemin kat camı (4,2 m),
// üstünde teras camı (1,8 m), en üstte kapalı otoparkın karanlık ağzı; sol alt köşe düz doğrama rengi
const YESIL = { cita: [0, 0, 0.5, 1], zemin: [0.5, 0, 1, 4.2 / 15.2], teras: [0.5, 4.6 / 15.2, 1, 6.4 / 15.2], agiz: [0.6, 9 / 15.2, 0.9, 12 / 15.2] };
function yesilDoku(maxAniso, ppm) {
  const W = 12 * ppm, Hh = 15.2 * ppm, m = W / 2, [c, x] = tuval(W, Hh), [ci, xi] = tuval(W, Hh), py = (yM) => Hh - yM * ppm, DOG = '#173b30';
  x.fillStyle = DOG; x.fillRect(0, 0, W, Hh); xi.fillStyle = '#000'; xi.fillRect(0, 0, W, Hh);
  for (let yM = 0.35; yM < 15; yM += 0.4) { // çıtalar: üstü aydınlık, arası karanlık
    x.fillStyle = '#0c211b'; x.fillRect(ppm * 0.2, py(yM + 0.4), m - ppm * 0.4, ppm * 0.4);
    const g = x.createLinearGradient(0, py(yM + 0.26), 0, py(yM)); g.addColorStop(0, '#3f7f68'); g.addColorStop(1, '#1f4d3f');
    x.fillStyle = g; x.fillRect(ppm * 0.2, py(yM + 0.26), m - ppm * 0.4, ppm * 0.26);
  }
  for (const k of [1, 2]) x.fillRect(m * k / 3 - ppm * 0.04, 0, ppm * 0.08, Hh);
  xi.fillStyle = '#0d2a20'; xi.fillRect(ppm * 0.2, 0, m - ppm * 0.4, Hh);
  const t = ppm * 0.08, camlar = (y0, y1, bol, renk, acik) => {
    for (let i = 0; i < bol; i++) {
      const cx = m + i * m / bol, w = m / bol, g = x.createLinearGradient(cx, py(y1), cx + w, py(y0));
      const R = acik.includes(i) ? ['#1a2423', '#121a1a'] : renk; g.addColorStop(0, R[0]); g.addColorStop(1, R[1]);
      x.fillStyle = g; x.fillRect(cx + t / 2, py(y1) + t / 2, w - t, (y1 - y0) * ppm - t);
      xi.fillStyle = '#2c6b55'; xi.fillRect(cx + t / 2, py(y1) + t / 2, w - t, (y1 - y0) * ppm - t);
    }
  };
  camlar(0, 4.2, 4, ['#235748', '#12352b'], []); camlar(4.6, 6.4, 3, ['#4d7a78', '#274b4a'], [1]);
  x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(m * 1.1, py(4.2), m * 0.08, 4.2 * ppm);
  x.fillStyle = '#0e1111'; x.fillRect(m, py(13), m, 5 * ppm); xi.fillStyle = '#3a3222'; xi.fillRect(m, py(13), m, 5 * ppm);
  return [doku(c, maxAniso, false), doku(ci, maxAniso, false)];
}
// beyaz duvardaki yarıkların gece ışığı: yan yana yedi renk (yarık kendi renginin sütununu kullanır)
function gokkusagiDoku(maxAniso) {
  const [c, x] = tuval(70, 8), R = ['#e8344a', '#f2852c', '#f6d33a', '#43b649', '#2c9ad8', '#6a4bc4', '#d94aa8'];
  R.forEach((r, i) => { x.fillStyle = r; x.fillRect(i * 10, 0, 10, 8); });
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
  taksi:    { en: 5.4, boy: 1.2 },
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
  ikisi((ctx, i) => { // LC Waikiki: panoya doğrudan takılı mavi harfler, açık kenarlı
    const r = yer.lc; yaz(ctx, YAZI.lc, r, i ? '#5d7cf0' : '#2f459c', { oran: 0.72, genis: 0.94 });
    if (!i) { ctx.strokeStyle = '#c9cfe6'; ctx.lineWidth = r.h * 0.022; ctx.strokeText(YAZI.lc, r.x + r.w * 0.5, r.y + r.h * 0.54); }
  });
  ikisi((ctx) => { // Big Yellow Taxi: koyu levha, üç renk
    const r = yer.taksi, soz = YAZI.taksi.split(' '), R = ['#4aa3e0', '#f4d23c', '#e2574c']; kutuCiz(ctx, r, '#23262b', 0.05);
    let px = r.h * 0.6; ctx.font = `bold ${px}px ${SANS}`; const top = ctx.measureText(YAZI.taksi).width; px *= Math.min(1, (r.w * 0.9) / top); ctx.font = `bold ${px}px ${SANS}`;
    let lx = r.x + (r.w - ctx.measureText(YAZI.taksi).width) / 2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    soz.forEach((h, k) => { ctx.fillStyle = R[k % 3]; ctx.fillText(h, lx, r.y + r.h * 0.54); lx += ctx.measureText(h + ' ').width; });
  });
  ikisi((ctx, i) => yaz(ctx, YAZI.migros, yer.migros, i ? '#ff8a3c' : '#ea6420', { oran: 0.8, genis: 0.95 }));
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
  const kremT = panelDoku('#e2dfd5', '#b7b3a8', maxAniso, PPM, 3), koyuT = panelDoku('#6c6b6e', '#535256', maxAniso, PPM, 5);
  const [vitrinT, vitrinI] = vitrinDoku(maxAniso, mobil ? 40 : 80), [kuleT, kuleI] = kuleDoku(maxAniso, mobil ? 21 : 42);
  const [yesilT, yesilI] = yesilDoku(maxAniso, mobil ? 24 : 48), gokT = gokkusagiDoku(maxAniso), atlas = tabelaAtlasi(maxAniso, mobil);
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
    yesil: S({ map: yesilT, emissive: '#ffffff', emissiveMap: yesilI, emissiveIntensity: 0, roughness: 0.3, metalness: 0.2 }),
    gok: S({ map: gokT, color: '#4a4a4e', emissive: '#ffffff', emissiveMap: gokT, emissiveIntensity: 0, roughness: 0.6 }),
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
  // güneydoğu yüzü: zeminde dükkân camı, üstte iki yarık (fotoğraf: kulenin altındaki beyaz dolu duvar)
  for (const z of [7, 13.4]) pa('vitrin').levha([EN, z], [EN, z - 6.2], H.kaide, H.vitrin, [0, 0, 0.5, (H.vitrin - H.kaide) / 4.55], 0.03);
  for (const z of [8.4, 11.6]) pa('koyu').duvar([EN, z + 1], [EN, z], 7, 12.2, { d: 0.03, ...KP });
  // ön ve otopark alınının dam tarafı (cam bandı tek yüzlü)
  pa('krem').duvar([0, 0], [EN, 0], H.dam, H.alin, KP); pa('krem').duvar([0, DER], [0, 0], H.dam, H.alin, KP);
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

  // her yüz: zemin kat camları (0,3 m içeride), saçak, gri pano, üstünde teras camı ya da lamel, üst alın; dolu beyaz duvarlar çerçeveyle aynı düzlemde
  const yesilKutu = (Y, a0, a1, y0, y1, d0, d1) => yKutu('yesil', Y, a0, a1, y0, y1, d0, d1, { su: 1e6, sv: 1e6, v0: y0 }); // düz doğrama rengi
  const cephe = (Y, { camlar, kapilar = [], yesiller = [], agiz = [], ayak, dolu, teras, yarik }) => {
    const v0 = H.kaide, vu = (H.vitrin - v0) / 4.55;
    for (const [a0, a1] of camlar) yLevha('vitrin', Y, a0, a1, v0, H.vitrin, [0, 0, 0.5 * Math.min(1, (a1 - a0) / 6.5), vu], -0.3);
    for (const [a0, a1] of kapilar) yLevha('vitrin', Y, a0, a1, v0, H.vitrin, [0.5, 0, 1, vu], -0.28);
    for (const [a0, a1] of yesiller) yLevha('yesil', Y, a0, a1, v0, H.vitrin, YESIL.zemin, -0.3);
    for (const [a0, a1] of agiz) yLevha('yesil', Y, a0, a1, 0.05, H.vitrin, YESIL.agiz, -0.27);
    for (const a of ayak) yesilKutu(Y, a - 0.25, a + 0.25, H.kaide, H.vitrin, -0.3, 0);
    // gri pano ve üstündeki ince lamel şerit
    yDuvar('koyu', Y, 0, Y.uzun, H.sacak, H.bant, 0, KP);
    yDuvar('lamel', Y, 0, Y.uzun, H.bant, H.alin, 0, { su: 1, sv: 0.5 });
    for (const [a0, a1] of teras) { // teras camı lamelin önünde; 5,8 m'lik modüller
      const n = Math.max(1, Math.round((a1 - a0) / 5.8));
      for (let i = 0; i < n; i++) yLevha('yesil', Y, a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n, H.cam, H.alin, YESIL.teras, 0.03);
    }
    // çerçeve: köşede çakışmasın diye ön yüzün kutuları köşeyi (x < 0) kapsar, otopark yüzününkiler ön kutunun arkasından başlar
    const onMu = Y === YUZ.on, a1 = Y.uzun + (onMu ? CIK : 0);
    yKutu('krem', Y, onMu ? 0 : 0.3, a1, H.vitrin, H.sacak, -0.3, CIK, { ...KP, alt: true });
    yKutu('krem', Y, 0, a1, H.alin, H.ust, 0, CIK, { ...KP, alt: true });
    for (const [b0, b1] of dolu) yKutu('krem', Y, b0, b1, H.sacak, H.alin, 0, CIK, { ...KP, ust: false });
    for (const [a, renk] of yarik) { // yarık: üstü lamel, altı gece renkli ışık
      yDuvar('lamel', Y, a - 0.5, a + 0.5, 10.9, 12.1, CIK + 0.02, { su: 1, sv: 0.5 });
      yLevha('gok', Y, a - 0.5, a + 0.5, 7, 10.9, [(renk + 0.4) / 7, 0, (renk + 0.6) / 7, 1], CIK + 0.02);
    }
  };
  // ön yüz: a = 0 güneydoğu ucu (B), a = 70 kuzey köşe (T)
  const onBolmeler = (araliklar) => araliklar.map(([x0, x1]) => [onA(x1), onA(x0)]);
  cephe(YUZ.on, {
    camlar: onBolmeler([[7.7, 14.3], [14.8, 22.6], [35.9, 42.5], [43, 49.6], [50.1, 56.7], [57.2, 63.8], [64.3, 69.8]]),
    kapilar: onBolmeler([[28.8, 35.4]]), agiz: onBolmeler([[0.5, 7.2]]),
    ayak: [0.25, 7.45, 14.55, 35.65, 42.75, 49.85, 56.95, 64.05, 69.75].map(onA),
    dolu: onBolmeler([[48, EN]]), teras: onBolmeler([[0, 13.6]]), yarik: [[onA(54), 6], [onA(58), 3], [onA(62), 0]],
  });
  // otopark yüzü: a = z (köşeden içeri)
  cephe(YUZ.yan, {
    camlar: [], yesiller: [[0.5, 6.3], [6.3, 12.1], [12.1, 17.9], [17.9, 23.7], [23.7, 33.5]],
    ayak: [0.25, 6.3, 12.1, 17.9, 23.7, 33.75],
    dolu: [[18.5, DER]], teras: [[0, 11.4]], yarik: [[26, 5]],
  });

  // yeşil çıtalı merdiven kulesi: ön yüzden 1,4 m taşar, alının üstüne çıkar; iki yanında dikey kanat
  { const { x0, x1, d, h } = MERD, Y = YUZ.on, C = YESIL.cita, ic = d - 0.35;
    yLevha('yesil', Y, onA(x1), onA(x0), -1, h, C, ic);
    pa('yesil').levha([x0, 0.4], [x1, 0.4], H.dam, h, [0, H.dam / 15.2, 0.5, 1]);         // damdan görünen arka yüz
    yesilKutu(Y, onA(x1), onA(x0), h - 0.1, h, -0.4, ic);
    for (const x of [x0, x1 - 0.5]) yesilKutu(Y, onA(x + 0.5), onA(x), -1, h + 0.7, -0.4, d); }

  // tabelalar (koyu bantta ve saçak alnında)
  const UV = atlas.uv;
  const onT = (ad, xOrta, yOrta, en = TABELA[ad].en, boy = TABELA[ad].boy, d = 0.04) => yLevha('tabela', YUZ.on, onA(xOrta + en / 2), onA(xOrta - en / 2), yOrta - boy / 2, yOrta + boy / 2, UV[ad], d);
  const yanT = (ad, zOrta, yOrta, en = TABELA[ad].en, boy = TABELA[ad].boy, d = 0.04) => yLevha('tabela', YUZ.yan, zOrta - en / 2, zOrta + en / 2, yOrta - boy / 2, yOrta + boy / 2, UV[ad], d);
  onT('kemal', 5.0, 9.7, 6.6, 0.92); onT('colins', 3.4, 7.7, 4.4, 0.9); onT('watsons', 9.6, 8.2, 4.2, 0.82);
  onT('bowling', 44.2, 9.2, 5.6, 1.27);
  onT('flo', 46.2, 3.7, undefined, undefined, -0.2); onT('eczane', 53.4, 4.0, 5.6, 0.79, -0.2);
  yanT('lc', 4.0, 9.55, 6.6, 1.5); yanT('migros', 10.9, 9.35, 6.0, 1.42); yanT('tekzen', 16.1, 9.3, 3.9, 1.0);
  yanT('playpark', 3.4, 7.6, 5.2, 1.13); yanT('taksi', 9.4, 7.5, 5.0, 1.1);
  yanT('avm', 3.6, (H.alin + H.ust) / 2, 7.8, 1.02, CIK + 0.03); // üst alında, köşeden başlayarak

  // ===== kule =====
  { const { x0, x1, z0, z1, kat, katH } = KULE, yT = H.dam + kat * katH, KS = { su: 12, sv: 12.4, v0: H.dam };
    pa('kule').prizma([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], H.dam, yT, { ...KS, ust: false });
    pa('krem').kutu(x0 - 0.1, yT, z0 - 1.4, x1 + 0.1, yT + 1.6, z1 + 0.1, { ...KP, alt: true }); // üst çerçeve
    // arka kanat ve geniş otopark yüzü
    const { x1: kx, z1: kz } = KULE.kanat, xb = x0 - 1.4;
    pa('kule').prizma([[x0, z1], [x0, kz], [kx, kz], [kx, z1]], H.dam, yT, { ...KS, ust: false });
    pa('krem').prizma([[x0, DER], [x0, kz], [kx, kz], [kx, DER]], DIP, H.dam, { ...KP, ust: false }); // podyumun arkasında yere iner
    pa('krem').kutu(xb, yT, z0 - 0.1, kx + 0.1, yT + 1.6, kz + 0.1, { ...KP, alt: true });   // üst çerçeve
    pa('krem').kutu(xb, H.dam, 38.6, x0, yT, kz + 0.1, KP);                            // sağ çerçeve
    pa('krem').kutu(x0, H.dam, kz, kx + 0.1, yT, kz + 0.1, KP);                        // uçtaki sağır duvar
    pa('sari').kutu(xb - 0.05, H.dam, 28.6, x0, yT - 0.9, 36.1, { ust: true });       // sarı blok
    for (let k = 0; k < kat; k++) {
      const y = H.dam + k * katH;
      pa('metal').kutu(xb, y - 0.2, z0, x0, y + 1.0, 28.6, { alt: true });            // uzun balkon bandı
      pa('metal').kutu(xb, y - 0.2, 36.1, x0, y + 1.0, 38.6, { alt: true });
      for (const z of [9.5, 16, 22.5]) pa('beyaz').kutu(xb, y + 1.0, z - 0.12, x0, y + katH - 0.2, z + 0.12); // balkon bölmeleri
      for (const z of [30.2, 33.4]) { pa('beyaz').kutu(xb - 0.09, y + 0.75, z - 0.08, xb - 0.05, y + 2.35, z + 1.38); pa('korkuluk').kutu(xb - 0.12, y + 0.83, z, xb - 0.09, y + 2.27, z + 1.3); }
    }
    pa('krem').kutu(55, yT + 1.6, 5.5, 61, yT + 3.6, 10, KP);                         // asansör odası
    pa('metal').kutu(63, yT + 1.6, 9, 64.2, yT + 2.6, 10.2);
    // cadde yüzü (kullanıcının fotoğrafı): güneydoğu köşesinde beyaz çerçeve, yanında iki pencereli sarı blok, gerisi balkon bandı
    const zb = z0 - 1.4;
    pa('krem').kutu(67.4, H.dam, zb, x1 + 0.1, yT, z0, KP);
    pa('sari').kutu(60.6, H.dam, zb - 0.05, 67.4, yT - 0.9, z0);
    pa('sari').kutu(x1, H.dam, 5.4, x1 + 0.12, yT - 0.9, 11.2); // güneydoğu yüzündeki sarı blok
    for (let k = 0; k < kat; k++) {
      const y = H.dam + k * katH;
      pa('metal').kutu(x0, y - 0.2, zb, 60.6, y + 1.0, z0, { alt: true });
      for (const x of [50.6, 55.6]) pa('beyaz').kutu(x - 0.12, y + 1.0, zb, x + 0.12, y + katH - 0.2, z0);
      for (const x of [61.6, 64.8]) { pa('beyaz').kutu(x - 0.08, y + 0.75, zb - 0.09, x + 1.38, y + 2.35, zb - 0.05); pa('korkuluk').kutu(x, y + 0.83, zb - 0.12, x + 1.3, y + 2.27, zb - 0.09); }
      for (const z of [6.2, 9]) { pa('beyaz').kutu(x1 + 0.12, y + 0.75, z - 0.08, x1 + 0.16, y + 2.35, z + 1.38); pa('korkuluk').kutu(x1 + 0.16, y + 0.83, z, x1 + 0.19, y + 2.27, z + 1.3); }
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
      M.gok.emissiveIntensity = 1.3 * g;
      M.tabela.emissiveIntensity = 0.05 + 1.25 * g;
    },
  };
}
