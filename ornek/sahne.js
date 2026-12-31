// Dünyayı kodla kuran saf işlevler. DOM kullanmaz: tarayıcıda da Node'da da çalışır (Node'da duman testi: dene.mjs).
// Hiç hazır model ya da resim yok: arazi, yol, bina, ağaç, araba hepsi burada üretilir.
import { DOGU, YENI, ilceBos } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { sarayKur } from './saray.js';
import { sokakUret } from './sokak.js';
import { NEFES, sonunaDek } from './uretec.js';
import { koyAgacKur } from './koy-agac.js';
import { inceEngelEkle } from './ince-engel.js';
import { merkezdeMi, icindeMi } from './mahalle.js';
import { yolAyrintiKur, kasabaToprak } from './yolayrinti.js';
import { YolParcalar, YOL_TUR, kasabaYolTur, tonRenk } from './yol-malzeme.js';
import { yolIzi } from './cevre-yolu-veri.js';
import { KaziAlani } from './kazi.js';
import { SarayArazi, sarayAraziMalzemesi } from './saray-arazi.js';
import { KasabaOyuk } from './kasaba-oyuk.js';
import { cevreBos } from './saray-cevre-veri.js';
import { stadyumBos } from './stadyum.js';
import { elektrikKur } from './elektrik.js';
import { sehirZeminKur } from './sehir-zemin.js';
import { levhaAtlasi } from './levha.js';
import { kayalikKur, dagKayaAlaniKur } from './kayalik.js';
import { bitkiKur } from './bitki.js';
import { yerlerKur } from './yerler.js';
import { dagErtele, dagUret, DAG_NOKTALAR } from './dag.js';
import { DOGAL_NOKTALAR } from './dogal.js';
import { arabaOlustur } from './araba.js';
import { Surus } from './surus.js';
export { arabaOlustur, Surus };
import { merkezCepheleri } from './merkez-cephe.js';
import { binaYap, binaGeometrisi, varsayilanTanim, Toplayici as BinaToplayici } from './bina.js';
import { cepheMalzemesi, cepheDerinlik, cepheDelik, cepheDelikAyir } from './bina-cephe.js';
import { normalHesap, kureHesap } from './hizli-geo.js';
import { tarlaOrtuBagla } from './tarla-ortu.js';
import { geziBos } from './dag-yerleri.js';
import { sokakEtekKur } from './sokak-etek.js';
import { tendurekTonu } from './tendurek-yer.js';

export const PARCA = 256; // m. Yol ve binalar bu boyda parçalara bölünür: görünmeyen parça çizilmez
export const YOL_UST = 0.45; // m: araç yüksekliği için yol kaplamasının zeminden ortalama payı
export const BINA_LOD = 320; // m: bina parçası bu uzaklıktan sonra sade çizilir

// ---------- yardımcılar ----------
export function karistir(x, z, tohum = 0) { // konuma bağlı, her açılışta aynı 0..1 sayı
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + tohum * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const renk = (hex) => new THREE.Color(hex);
const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const alan = (p) => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a / 2; };
const tersCevir = (p) => { const r = []; for (let i = p.length / 2 - 1; i >= 0; i--) r.push(p[i * 2], p[i * 2 + 1]); return r; };
const yukari = (P, a, b, c) => { // üçgenin yüzü yukarı mı (y+)
  const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2];
  return uz * vx - ux * vz > 0;
};

// ---------- üslup ----------
// Bir üslup dosyası (stiller/*.js) renkleri, arazi boyamasını ve malzemeleri değiştirebilir. Arayüz: stiller/README.md
const VARSAYILAN_PALET = {
  arazi: { yesil: '#a3a55e', bozkir: '#c2ac72', kahve: '#a08462', kaya: '#857563', gri: '#918b86', kar: '#f4f6f8', orman: '#748449', tarla: '#b8b263', yerlesim: '#b6aea1' },
  yol: { ana: '#4b4845', ara: '#56534f', sokak: '#625e58', servis: '#6d6862', toprak: '#9b8565', tas: '#8d8173', yaya: '#b9ab94' },
  pencereCam: '#33404a',
  su: '#6f9296', cizgi: '#efe9dc',
  cephe: ['#e9dfc8', '#dccaa6', '#e6bf98', '#d2d7d8', '#e8d6ba', '#cbb9a5', '#bda48c', '#e4cbc4', '#aebbc1', '#dcd3a6', '#f0ebe0', '#c9c3b8'],
  cati: ['#8f8a84', '#9c968c', '#7e858a', '#8c5f50', '#a39a8a'],
  tas: '#c9a77d', tasCati: '#a88a66', kavakGovde: '#6b5240', kavakTac: '#6f8a3c',
  araba: { govde: '#b8452f', cam: '#28323a', krom: '#d9d4c8', far: '#fff3c4', farIsik: '#6b6450', stop: '#c4261d', stopIsik: '#3a0a08', lastik: '#1f1d1c', jant: '#bdb8ae' },
};
export const PALET = {};
export const AYAR = { araziRengi: null, yerRengi: null /* (x, z, c): uydudan ölçülmüş yer rengi (yer-renk.js; ornek.js kurar) */, malzeme: null, mobil: false, binaLod: 320, binaYakin: 160, bitkiOran: 1, binaErtele: 0 }; // mobil: ornek.js açılışta ayarlar
const renklestir = (v) => (typeof v === 'string' ? renk(v) : Array.isArray(v) ? v.map(renklestir) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, renklestir(x)])));
export function stiliUygula(stil = null) {
  const p = { ...VARSAYILAN_PALET };
  for (const [k, v] of Object.entries(stil?.palet ?? {})) p[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...p[k], ...v } : v;
  for (const k of Object.keys(PALET)) delete PALET[k];
  Object.assign(PALET, renklestir(p));
  AYAR.araziRengi = stil?.araziRengi ?? null;
  AYAR.malzeme = stil?.malzeme ?? null;
}
const malzeme = (tur, oz) => AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
stiliUygula();

// Bir parçanın köşe ve üçgenlerini biriktirir, sonunda tek geometri yapar (tek çizim çağrısı).
class Toplayici {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.n = 0; }
  nokta(x, y, z, c, u = 0.04, v = 0.5) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.u.push(u, v); return this.n++; }
  ucgen(a, b, c) { this.i.push(a, b, c); }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
class Parcalar {
  constructor(P = PARCA) { this.P = P; this.m = new Map(); }
  al(x, z) {
    const k = Math.floor(x / this.P) + ',' + Math.floor(z / this.P);
    let t = this.m.get(k);
    if (!t) this.m.set(k, (t = new Toplayici()));
    return t;
  }
  meshler(malzeme, ayar = {}) {
    return [...this.m.values()].filter((t) => t.n).map((t) => Object.assign(new THREE.Mesh(t.geometri(), malzeme), ayar));
  }
}

// ---------- yükseklik ----------
export class Izgara {
  constructor(b, h, ortu = null) {
    Object.assign(this, b);
    this.h = h;
    this.ortu = ortu && ortu.length === b.nx * b.nz ? ortu : null;
    this.x1 = b.x0 + (b.nx - 1) * b.dx;
    this.z1 = b.z0 + (b.nz - 1) * b.dz;
  }
  icinde(x, z, pay = 0) { return x >= this.x0 + pay && x <= this.x1 - pay && z >= this.z0 + pay && z <= this.z1 - pay; }
  // Ağdaki üçgenlerle birebir aynı yükseklik (araba ve yol, çizilen yüzeyin tam üstünde durur)
  yukseklik(x, z) {
    let fx = (x - this.x0) / this.dx, fz = (z - this.z0) / this.dz;
    fx = Math.min(Math.max(fx, 0), this.nx - 1.000001);
    fz = Math.min(Math.max(fz, 0), this.nz - 1.000001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = this.nx, h = this.h;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  }
}

export class Zemin {
  constructor(yakin, uzak, ekler = []) { this.yakin = yakin; this.uzak = uzak; this.ekler = ekler; this.kopruler = []; }
  // önce kasaba, sonra ek bölgeler (Ağrı Dağı...), en son uzak arazi
  izgara(x, z) { if (this.yakin.icinde(x, z)) return this.yakin; for (const e of this.ekler) if (e.icinde(x, z)) return e; return this.uzak; }
  icinde(x, z, pay = 0) { return this.yakin.icinde(x, z, pay) || this.ekler.some((e) => e.icinde(x, z, pay)); }
  y(x, z) { return this.izgara(x, z).yukseklik(x, z); }
  yolY(x, z) { const k = this.kopruY(x, z); return k !== null ? k : this.y(x, z) + YOL_UST; }
  yuzeyY(x, z) { return this.yolY(x, z); } // dunyaKur yol dizinini kurunca yol/arazi ayrımlı olanla değişir
  kopruOtesi(k, son, x, z) { // köprünün ucundan ötesi yolun kendisi (yol eğimliyse uçta 0,5–1,4 m basamak oluyordu)
    const n = k.n.length, e = k.n[son ? n - 1 : 0], i = k.n[son ? n - 2 : 1], ux = e.x - i.x, uz = e.z - i.z, l = Math.hypot(ux, uz) || 1, o = ((x - e.x) * ux + (z - e.z) * uz) / l;
    return o > 0.3 && Math.hypot(x - e.x, z - e.z) < k.yg + 0.5 && !this.kopruEkli(k, son);
  }
  kopruEkli(k, son) { // köprünün bu ucunda başka bir köprü parçası başlıyor mu (parçalı köprünün dirseğinde boşluk kalmasın)
    const c = (k.ekli ??= []), N = this.kopruler.length; if (c[son]?.N === N) return c[son].v;
    const e = son ? k.n[k.n.length - 1] : k.n[0], v = this.kopruler.some((o) => o !== k && [o.n[0], o.n[o.n.length - 1]].some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1.5));
    c[son] = { N, v }; return v;
  }
  kopruY(x, z) { // köprü üstündeyse köprünün yüksekliği, değilse null
    let y = null, enM = Infinity; // iki köprünün birleştiği yerde ekseni yakın olan (listede önce gelen alınınca yolun ortasında 30 cm'lik basamak oluyordu)
    for (const k of this.kopruler) {
      if (x < k.x0 || x > k.x1 || z < k.z0 || z > k.z1) continue;
      if (this.kopruOtesi(k, 0, x, z) || this.kopruOtesi(k, 1, x, z)) continue;
      let en = Math.min(k.yg, enM); // en yakın parça (ilk değen parça alınınca kot birkaç metre geriden geliyordu)
      for (let i = 0; i < k.n.length - 1; i++) {
        const a = k.n[i], b = k.n[i + 1], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1;
        const t = Math.min(1, Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / L2));
        const m = Math.hypot(a.x + ex * t - x, a.z + ez * t - z); if (m < en) { en = enM = m; y = a.y + (b.y - a.y) * t; }
      }
    }
    return y;
  }
}

// ---------- arazi ----------
// ESA WorldCover sınıfları: 10 ağaç, 20 çalı, 30 çayır, 40 tarla, 50 yerleşim, 60 çıplak, 70 kar-buz, 80 su, 90 sulak, 100 yosun
function araziRengi(h, tan, r, c, sinif = 0) {
  const A = PALET.arazi;
  if (!sinif) {
    c.copy(A.yesil).lerp(A.bozkir, yumusak(1580, 1800, h));
    c.lerp(A.kahve, yumusak(0.22, 0.45, tan));
    c.lerp(A.kaya, yumusak(0.55, 0.95, tan));
    c.lerp(A.gri, yumusak(2700, 3300, h) * 0.8);
    c.lerp(A.kar, yumusak(3800, 4280, h + (r - 0.5) * 220) * (1 - 0.45 * yumusak(1.0, 1.8, tan)));
    return c.multiplyScalar(0.93 + 0.14 * r);
  }
  if (sinif === 80) return c.copy(PALET.su).multiplyScalar(0.96 + 0.08 * r);
  if (sinif === 70) return c.copy(A.kar).multiplyScalar(0.97 + 0.05 * r);
  if (sinif === 10) c.copy(A.orman);
  else if (sinif === 20) c.copy(A.yesil).lerp(A.bozkir, 0.42);
  else if (sinif === 30) c.copy(A.yesil).lerp(A.bozkir, 0.28 + 0.45 * yumusak(1650, 2300, h));
  else if (sinif === 40) c.copy(A.tarla).lerp(A.yesil, 0.3 * r);
  else if (sinif === 50) c.copy(A.yerlesim);
  else if (sinif === 60) c.copy(A.bozkir).lerp(A.kahve, 0.35 + 0.35 * yumusak(1800, 2600, h));
  else if (sinif === 90) c.copy(A.yesil).lerp(PALET.su, 0.35);
  else if (sinif === 100) c.copy(A.gri).lerp(A.yesil, 0.35);
  else c.copy(A.bozkir);

  const egimPay = sinif === 50 ? 0.35 : 1;
  c.lerp(A.kahve, yumusak(0.28, 0.55, tan) * 0.75 * egimPay);
  c.lerp(A.kaya, yumusak(0.55, 0.95, tan) * egimPay);
  c.lerp(A.gri, yumusak(2700, 3300, h) * 0.75);
  c.lerp(A.kar, yumusak(3850, 4250, h) * (1 - 0.5 * yumusak(1.0, 1.8, tan)));
  return c.multiplyScalar(0.93 + 0.14 * r);
}
// delik: [x0, z0, x1, z1] → bu kutunun içinde kalan hücreler çizilmez (yerine kazılabilir alan gelir)
const _ek = { kuzey: 0, cukur: 0 };
// Meteor Çukuru ağı: deliği (kutu) 1 m'lik ızgarayla doldurur. Kenar köşeleri zemin.y ile aynı (dikiş yok), renkleri ızgaranın
// köşe renklerinden; içeride 35 m çaplı ağız (yaygın kaynaklardaki çap), hafif yükselmiş kenar, dik kaya duvar ve dip.
// Görsel derinlik ~20 m (alttaki kaba arazi 30 m aşağıda olduğu için daha derini çizilmez; gerçek derinlik gösterilmez).
function meteorCukuru(iz, [x0, z0, x1, z1], { x: cx, z: cz }, zemin, IC, malz) {
  const n = Math.round((x1 - x0) / 1), m = Math.round((z1 - z0) / 1), dx = (x1 - x0) / n, dz = (z1 - z0) / m;
  const P = new Float32Array((n + 1) * (m + 1) * 3), C = new Float32Array((n + 1) * (m + 1) * 3), I = [];
  const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const DUVAR = new THREE.Color('#5d5146'), DIP = new THREE.Color('#463d35'), KENAR = new THREE.Color('#8a7a62'), c = new THREE.Color(), d = new THREE.Color();
  const izRenk = (x, z, hedef) => {
    const fx = Math.min(Math.max((x - iz.x0) / iz.dx, 0), iz.nx - 1.001), fz = Math.min(Math.max((z - iz.z0) / iz.dz, 0), iz.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const k00 = (j * iz.nx + i) * 3, k10 = k00 + 3, k01 = k00 + iz.nx * 3, k11 = k01 + 3;
    return hedef.setRGB(...[0, 1, 2].map((q) => (IC[k00 + q] * (1 - tx) + IC[k10 + q] * tx) * (1 - tz) + (IC[k01 + q] * (1 - tx) + IC[k11 + q] * tx) * tz));
  };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const k = j * (n + 1) + i, x = x0 + i * dx, z = z0 + j * dz, kenarda = i === 0 || j === 0 || i === n || j === m;
    const a = Math.atan2(z - cz, x - cx), r = Math.hypot(x - cx, z - cz) / (1 + 0.05 * Math.sin(a * 5 + 0.7) + 0.03 * Math.cos(a * 9)); // hafif düzensiz ağız
    let dy = 0;
    if (!kenarda) {
      dy += 1.1 * smo(26, 20, r) * smo(15.5, 19.5, r);                        // yükselmiş kenar (atılmış toprak)
      dy -= 20 * smo(17.5, 13.5, r) * (0.75 + 0.25 * smo(13.5, 5, r));         // dik duvar, sonra çanak dip
      dy += (Math.sin(x * 1.3) * Math.cos(z * 1.1)) * 0.35 * smo(19, 14, r);  // duvar pürüzü
    }
    P[k * 3] = x; P[k * 3 + 1] = zemin.y(x, z) + dy; P[k * 3 + 2] = z;
    izRenk(x, z, c);
    if (!kenarda) { d.copy(KENAR).lerp(DUVAR, smo(19, 15, r)).lerp(DIP, smo(12, 6, r)); c.lerp(d, smo(26, 19, r)); }
    C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c2 = a + n + 1, d2 = c2 + 1; I.push(a, c2, b, b, c2, d2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return Object.assign(new THREE.Mesh(g, malz), { receiveShadow: true, castShadow: true, name: 'meteor_cukur_agi' });
}

// ---------- arazi ağı ----------
// Üç parça: araziHesap (saf sayı hesabı; THREE kullanmaz, Web Worker'da da çalışır: konum, renk girdileri, dizin, normal, etek,
// sınır küresi), araziRenkle (renk; üsluba bağlı işlev, ana iş parçacığında), araziGeometri (BufferGeometry). araziOlustur
// üçünü sırayla çağırır; dunyaKurIsciyle ilkini işçide, yollar ve binalar kurulurken yaptırır. İki yol da aynı işlevleri
// kullandığı için sonuç bit bit aynıdır.

// p: { nx, nz, dx, dz, x0, z0, h, alcalt: [[x0, x1, z0, z1], …] | null, etek, delik, duvar }. Yalnız karistir, normalHesap,
// kureHesap'a dayanır (işçiye bunlarla birlikte yazı olarak gider). G: köşe başına renk girdileri (eğim, karışım, kuzey, oluk).
function araziHesap(p) {
  const { nx, nz, dx, dz, x0, z0, h, alcalt, etek, delik, duvar } = p, N0 = nx * nz;
  const P = new Float32Array(N0 * 3), G = new Float64Array(N0 * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * dx, z = z0 + j * dz;
    const gx = (h[j * nx + Math.min(i + 1, nx - 1)] - h[j * nx + Math.max(i - 1, 0)]) / (2 * dx);
    const gz = (h[Math.min(j + 1, nz - 1) * nx + i] - h[Math.max(j - 1, 0) * nx + i]) / (2 * dz);
    // bakı: gz > 0 → yamaç kuzeye bakar (aşağı yön -z = kuzey); oluk: komşulardan alçaksa (vadi, dere yatağı) pozitif
    const tanv = Math.hypot(gx, gz), hC = h[k];
    const lap = h[j * nx + Math.min(i + 1, nx - 1)] + h[j * nx + Math.max(i - 1, 0)] + h[Math.min(j + 1, nz - 1) * nx + i] + h[Math.max(j - 1, 0) * nx + i] - 4 * hC;
    G[k * 4] = tanv; G[k * 4 + 1] = karistir(x, z, 3);
    G[k * 4 + 2] = tanv > 0.03 ? Math.max(-1, Math.min(1, gz / tanv)) * Math.min(1, tanv * 3) : 0;
    G[k * 4 + 3] = Math.max(0, Math.min(1, lap / (Math.max(dx, dz) * 0.5)));
    let y = hC;
    if (alcalt) { // ayrıntılı arazilerin altında kalsın (Izgara.icinde, pay dx). a[4]: metre ya da köşe başına metre ({ i0, j0, n, v }: vadi derinse daha çok, aşağıda "Sınır kuşağı")
      let dus = 0;
      for (const a of alcalt) if (x >= a[0] + dx && x <= a[1] - dx && z >= a[2] + dx && z <= a[3] - dx) { const g = a[4] ?? 30; dus = Math.max(dus, g.v ? g.v[(j - g.j0) * g.n + i - g.i0] : g); }
      y -= dus;
    }
    if (etek && (i === 0 || j === 0 || i === nx - 1 || j === nz - 1)) y -= 1500; // ufukta kenar görünmesin
    P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
  }
  let I = new Uint32Array((nx - 1) * (nz - 1) * 6), q = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
    if (delik && x0 + i * dx >= delik[0] - 0.01 && x0 + (i + 1) * dx <= delik[2] + 0.01 && z0 + j * dz >= delik[1] - 0.01 && z0 + (j + 1) * dz <= delik[3] + 0.01) continue;
    I[q++] = a; I[q++] = cc; I[q++] = b; // Izgara.yukseklik ile aynı köşegen
    I[q++] = b; I[q++] = cc; I[q++] = d;
  }
  if (q !== I.length) I = I.slice(0, q);
  const N = normalHesap(P, I, I.length);
  if (!(duvar > 0)) return { P, N, I, G, kenar: null, kure: kureHesap(P) };
  // kenar eteği: her kenar köşesinin altına bir köşe, aralarına iki yüzlü dikey şerit (normaller üstteki köşeden)
  const kenar = [];
  for (let i = 0; i < nx; i++) kenar.push(i);
  for (let j = 1; j < nz; j++) kenar.push(j * nx + nx - 1);
  for (let i = nx - 2; i >= 0; i--) kenar.push((nz - 1) * nx + i);
  for (let j = nz - 2; j >= 0; j--) kenar.push(j * nx);
  const L = kenar.length, P2 = new Float32Array((N0 + L) * 3), N2 = new Float32Array((N0 + L) * 3);
  P2.set(P); N2.set(N);
  for (let t = 0; t < L; t++) {
    const k = kenar[t], u = N0 + t;
    P2[u * 3] = P[k * 3]; P2[u * 3 + 1] = P[k * 3 + 1] - duvar; P2[u * 3 + 2] = P[k * 3 + 2];
    for (let e = 0; e < 3; e++) N2[u * 3 + e] = N[k * 3 + e];
  }
  const I2 = new Uint32Array(I.length + L * 12);
  I2.set(I);
  let w = I.length;
  for (let t = 0; t < L; t++) {
    const a = kenar[t], b = kenar[(t + 1) % L], a2 = N0 + t, b2 = N0 + ((t + 1) % L);
    I2[w++] = a; I2[w++] = a2; I2[w++] = b; I2[w++] = b; I2[w++] = a2; I2[w++] = b2;   // bir yüz
    I2[w++] = a; I2[w++] = b; I2[w++] = a2; I2[w++] = b; I2[w++] = b2; I2[w++] = a2;   // öbür yüz
  }
  return { P: P2, N: N2, I: I2, G, kenar: Uint32Array.from(kenar), kure: kureHesap(P2) };
}
// ızgara + seçenekler → araziHesap girdisi (işçiye gidebilir: yalnız sayılar ve diziler)
function araziIsi(iz, { alcalt = null, etek = false, delik = null, duvar = 0 } = {}) {
  const alc = alcalt ? (Array.isArray(alcalt) ? alcalt : [alcalt]) : null;
  return { nx: iz.nx, nz: iz.nz, dx: iz.dx, dz: iz.dz, x0: iz.x0, z0: iz.z0, h: iz.h, alcalt: alc ? alc.map((a) => [a.x0, a.x1, a.z0, a.z1, a.dus ?? a.inik]) : null, etek, delik, duvar };
}
// renk (üslubun arazi rengi işlevi; ana iş parçacığında) ve BufferGeometry
function araziGeometri(iz, s) {
  const { nx, nz, h, ortu } = iz, N0 = nx * nz, G = s.G, renkF = AYAR.araziRengi ?? araziRengi, yerF = AYAR.yerRengi, c = new THREE.Color();
  const C = new Float32Array(s.P.length);
  // Yamaçta kaya kabartısı (uydudan renkli arazi): 30 m'lik yükselti verisi oyukları ve sırtları yumuşatır, uzaktan kum tepesi gibi duruyordu. Çevresinden alçak yer
  // (sel yarıntısı) koyulur, sırt açılır, çok dik yer kayalaşır; normal de biraz dikleştirilir. Biçim ve fizik değişmez, kurulurken bir kez hesaplanır.
  const kn = iz.dx > 100 ? 1 : 3, kabart = (k, tan) => {
    const i = k % nx, j = (k / nx) | 0; if (i < kn || j < kn || i >= nx - kn || j >= nz - kn) return;
    const t = Math.min(1, (tan - 0.12) / 0.2), rel = (h[k] - (h[k - kn] + h[k + kn] + h[k - kn * nx] + h[k + kn * nx]) / 4) / (kn * iz.dx), d = Math.min(1, Math.max(0, (tan - 0.5) / 0.4));
    c.multiplyScalar((1 + t * Math.max(-0.42, Math.min(0.3, rel * 3.4))) * (1 - 0.2 * d));
    const N = s.N, o = k * 3, x = N[o] * (1 + 0.4 * t), y = N[o + 1], z = N[o + 2] * (1 + 0.4 * t), l = 1 / Math.hypot(x, y, z); N[o] = x * l; N[o + 1] = y * l; N[o + 2] = z * l;
  };
  for (let k = 0; k < N0; k++) {
    _ek.kuzey = G[k * 4 + 2]; _ek.cukur = G[k * 4 + 3];
    if (!yerF || ortu?.[k] === 80) renkF(h[k], G[k * 4], G[k * 4 + 1], c, ortu ? ortu[k] : 0, _ek); else { yerF(s.P[k * 3], s.P[k * 3 + 2], c); if (G[k * 4] > 0.12) kabart(k, G[k * 4]); }
    C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
  }
  if (s.kenar) for (let t = 0; t < s.kenar.length; t++) { const k = s.kenar[t], u = N0 + t; for (let e = 0; e < 3; e++) C[u * 3 + e] = C[k * 3 + e] * 0.8; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(s.P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(s.N, 3));
  if (ortu) { // ekili arazi payı (tarla-ortu.js): mevsime göre şerit tarlalar
    const E = new Float32Array(s.P.length / 3); for (let k = 0; k < N0; k++) if (ortu[k] === 40) E[k] = 1;
    if (s.kenar) for (let t = 0; t < s.kenar.length; t++) E[N0 + t] = E[s.kenar[t]];
    g.setAttribute('ekiliM', new THREE.BufferAttribute(E, 1));
  }
  s.G = null; // eğim ve bakı yalnız yukarıdaki renkler içindi (Doğubayazıt'ta ~27 MB; sonuç dizisi oyun boyunca yaşıyor)
  g.setIndex(new THREE.BufferAttribute(s.I, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s.kure[0], s.kure[1], s.kure[2]), s.kure[3]);
  return g;
}
// duvar: ayrıntılı ızgaranın dış kenarına bu kadar metre aşağı inen dikey etek (altındaki 30 m alçak kaba araziyle arada açıklık/gök görünmesin)
export function araziOlustur(iz, secenek = {}) {
  return araziGeometri(iz, araziHesap(araziIsi(iz, secenek)));
}
// Arazi hesaplarını bir Web Worker'da yaptırır (karistir, normalHesap, kureHesap, araziHesap yazı olarak gider). İşçi açılışın
// başında (veri inerken) araziIsciHazirla ile kurulur: dünya kurulumu ana iş parçacığını uzun süre meşgul ettiğinden işçi o
// arada başlayamıyor, hesap sona kalıyordu. İşçi yoksa ya da hata verirse aynı hesap ana iş parçacığında yapılır.
let _isci = null;
export function araziIsciHazirla() {
  if (_isci || typeof Worker !== 'function' || typeof Blob !== 'function' || typeof URL === 'undefined') return;
  try {
    const kod = [karistir, normalHesap, kureHesap, araziHesap].map(String).join('\n')
      + '\nonmessage = (e) => { const r = e.data.map(araziHesap), t = []; for (const s of r) { t.push(s.P.buffer, s.N.buffer, s.I.buffer, s.G.buffer); if (s.kenar) t.push(s.kenar.buffer); } postMessage(r, t); };';
    const url = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' }));
    const is = { w: new Worker(url), url, hata: null };
    is.w.onerror = (h) => { is.hata = h.message || 'hata'; h.preventDefault?.(); }; // iş verilmeden önceki hata (betik çözümlenemedi…)
    _isci = is;
  } catch (h) { console.warn('arazi işçisi kurulamadı', h); _isci = null; }
}
function araziIsciyle(isler) {
  const yerel = () => isler.map(araziHesap);
  araziIsciHazirla();
  const is = _isci; _isci = null; // tek kullanımlık
  if (!is) return Promise.resolve(yerel());
  return new Promise((coz) => {
    let tamam = false, sure = 0;
    const bitti = (r) => { if (tamam) return; tamam = true; clearTimeout(sure); try { is.w.terminate(); } catch {} URL.revokeObjectURL(is.url); coz(r); };
    const yedek = (neden) => { if (tamam) return; console.warn('arazi işçisi:', neden, '— ana iş parçacığında hesaplanıyor'); bitti(yerel()); };
    if (is.hata) return yedek(is.hata);
    is.w.onmessage = (e) => bitti(e.data);
    is.w.onerror = (h) => { h.preventDefault?.(); yedek(h.message || 'hata'); };
    sure = setTimeout(() => yedek('yanıt yok (20 sn)'), 20000);
    try { is.w.postMessage(isler); } catch (h) { yedek('gönderilemedi: ' + h); }
  });
}

// ---------- yollar ve dereler ----------
const YOL_PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36, tas: 0.44, yaya: 0.48 };

export function yenidenOrnekle(p, adim) { // [[x, z, s]]: en çok "adim" metre arayla noktalar
  const r = [[p[0], p[1], 0]];
  let s = 0;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(L / adim));
    for (let k = 1; k <= n; k++) r.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s + (L * k) / n]);
    s += L;
  }
  return r;
}

// Yol yüzeyi dizini: çizilen şerit üçgenleri (yol başına 3 m'lik dörtgenler). Bir noktadaki yol yüksekliği, içine düştüğü
// üçgenlerin en yükseği (kavşakta üstte görünen yol). Araç, teker ve yaya çizilen asfaltın tam üstünde durur; sınıf payıyla
// (YOL_PAY) yapılan eski kestirim kavşakta ve çukur arazide çizilen yüzeyden 3–10 cm aşağıda kalıyordu.
class YolYuzeyDizini {
  constructor(H = 12) { this.H = H; this.U = new Float64Array(9 * 1024); this.n = 0; this.yol = -1; this.S = new Int32Array(1024); } // yol: şimdi eklenen üçgenlerin yolu (sıra no), S: üçgen başına yol
  yerAc(n) { n = Math.ceil(n); if (n * 9 <= this.U.length) return; const Y = new Float64Array(n * 9), T = new Int32Array(n); Y.set(this.U); T.set(this.S); this.U = Y; this.S = T; } // toplam n üçgenlik yer
  ucgen(ax, ay, az, bx, by, bz, cx, cy, cz) {
    if (Math.abs((bz - cz) * (ax - cx) + (cx - bx) * (az - cz)) < 1e-6) return;
    if ((this.n + 1) * 9 > this.U.length) this.yerAc(this.n * 2);
    this.S[this.n] = this.yol; const o = this.n++ * 9, U = this.U;
    U[o] = ax; U[o + 1] = ay; U[o + 2] = az; U[o + 3] = bx; U[o + 4] = by; U[o + 5] = bz; U[o + 6] = cx; U[o + 7] = cy; U[o + 8] = cz;
  }
  // düz ızgara (CSR): önce hücre başına üçgen sayısı, sonra tek dizide sıralı dizinler
  bitir() {
    const { n, H } = this, U = this.U = this.U.slice(0, n * 9); // fazla yer bırakılır (kasabada ~20 MB)
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let o = 0; o < n * 9; o += 3) { const x = U[o], z = U[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (!n) { this.nx = this.nz = 0; return this; }
    const nx = Math.floor((x1 - x0) / H) + 1, nz = Math.floor((z1 - z0) / H) + 1;
    Object.assign(this, { x0, z0, nx, nz });
    const bas = new Int32Array(nx * nz + 1);
    let yaz = null, dz = null;
    const gez = () => { for (let i = 0, o = 0; i < n; i++, o += 9) { // yaz yokken sayar, varken yazar
      const a0 = Math.floor((Math.min(U[o], U[o + 3], U[o + 6]) - x0) / H), a1 = Math.floor((Math.max(U[o], U[o + 3], U[o + 6]) - x0) / H);
      const c0 = Math.floor((Math.min(U[o + 2], U[o + 5], U[o + 8]) - z0) / H), c1 = Math.floor((Math.max(U[o + 2], U[o + 5], U[o + 8]) - z0) / H);
      for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) { const h = c * nx + a; if (yaz) dz[yaz[h]++] = i; else bas[h + 1]++; }
    } };
    gez();
    for (let h = 0; h < nx * nz; h++) bas[h + 1] += bas[h];
    yaz = bas.slice(0, nx * nz); dz = new Int32Array(bas[nx * nz]); gez();
    this.bas = bas; this.dz = dz;
    return this;
  }
  // (x, z) üstündeki en yüksek yol üçgeni yüksekliği; yol yoksa null (ust: o üçgenin sıra numarası)
  y(x, z) {
    this.ust = -1;
    const a = Math.floor((x - this.x0) / this.H), c = Math.floor((z - this.z0) / this.H);
    if (!(a >= 0 && a < this.nx && c >= 0 && c < this.nz)) return null;
    const h = c * this.nx + a, U = this.U, dz = this.dz; let en = null;
    for (let q = this.bas[h], son = this.bas[h + 1]; q < son; q++) {
      const o = dz[q] * 9, ax = U[o], az = U[o + 2], bx = U[o + 3], bz = U[o + 5], cx = U[o + 6], cz = U[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      if (l1 < -1e-4) continue;
      const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (l2 < -1e-4 || l1 + l2 > 1 + 1e-4) continue;
      const y = l1 * U[o + 1] + l2 * U[o + 4] + (1 - l1 - l2) * U[o + 7];
      if (en === null || y > en) { en = y; this.ust = dz[q]; }
    }
    return en;
  }
  kurenmis(x, z) { return !!this.kur && this.y(x, z) !== null && this.kur[this.ust] === 1; } // kışın kürenen ana yol, cadde (kur: üçgen başına 0/1, yalnız Doğubayazıt)
  kim(x, z) { return this.y(x, z) === null || !this.S ? -1 : this.S[this.ust]; } // üstte görünen yolun sıra numarası (yalnız kurulumda; bitince S bırakılır)
}

// yb: { tur, s0 } → yol-malzeme.js niteliği (o, s, tur, yarı genişlik); par o zaman YolParcalar
function serit(par, zemin, pts, gen, c, pay, kopru, kesikCizgi, kenarCizgi = false, dizin = null, yb = null) {
  const n = pts.length, L = pts[n - 1][2] || 1, yA = zemin.y(pts[0][0], pts[0][1]), yB = zemin.y(pts[n - 1][0], pts[n - 1][1]);
  const K = pts.map(([x, z, s], k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const ox = -tz * gen / 2, oz = tx * gen / 2, lx = x + ox, lz = z + oz, rx = x - ox, rz = z - oz;
    const ky = yA + ((yB - yA) * s) / L + pay;
    return { x, z, lx, lz, rx, rz, yl: kopru ? ky : zemin.y(lx, lz) + pay, yr: kopru ? ky : zemin.y(rx, rz) + pay, tx, tz };
  });
  for (let k = 0; k < n - 1; k++) {
    const A = K[k], B = K[k + 1], t = par.al((A.x + B.x) / 2, (A.z + B.z) / 2);
    let lA, rA, lB, rB;
    if (yb) { // sol kenar o = +w, sağ kenar o = −w; s: yol boyu (çizgi kesikleri ve büyük maske için)
      const w = gen / 2, sA = yb.s0 + pts[k][2], sB = yb.s0 + pts[k + 1][2];
      lA = t.nokta(A.lx, A.yl, A.lz, c, w, sA, yb.tur, w); rA = t.nokta(A.rx, A.yr, A.rz, c, -w, sA, yb.tur, w);
      lB = t.nokta(B.lx, B.yl, B.lz, c, w, sB, yb.tur, w); rB = t.nokta(B.rx, B.yr, B.rz, c, -w, sB, yb.tur, w);
    } else { lA = t.nokta(A.lx, A.yl, A.lz, c); rA = t.nokta(A.rx, A.yr, A.rz, c); lB = t.nokta(B.lx, B.yl, B.lz, c); rB = t.nokta(B.rx, B.yr, B.rz, c); }
    t.ucgen(lA, lB, rA); t.ucgen(rA, lB, rB);
    if (dizin) { dizin.ucgen(A.lx, A.yl, A.lz, B.lx, B.yl, B.lz, A.rx, A.yr, A.rz); dizin.ucgen(A.rx, A.yr, A.rz, B.lx, B.yl, B.lz, B.rx, B.yr, B.rz); }
    if (kesikCizgi || kenarCizgi) seritCizgi(t, A, B, k, gen, kesikCizgi, kenarCizgi);
  }
  return K;
}

// ---------- kavşak: üst üste binen kaplamalar ----------
// Kesişen, ayrılan ya da yan yana giden iki yolun şeridi aynı yerde üst üste çiziliyordu: neredeyse aynı kotta iki yüzey (titreme), çizgi üstüne çizgi, 4–14 cm
// basamak. Örtüşen yerde yalnız üstün yol çizilir (payı yüksek olan; eşitse geniş, sonra uzun olan); öbürünün şeridi üstün yolun kenarında kesilir, son RAMPA
// metresinde onun kotuna çıkar. İki çizgili yolun kavşağında orta ve kenar çizgisi de kesilir. Köprü ve yaya çarşısı bunun dışındadır.
const RAMPA = 3.5, BINDIR = 0.06, ALTTA = 0.008; // kesilen şerit üstün yolun altına BINDIR metre girer, orada ALTTA metre aşağıda durur (aradan toprak görünmesin)
const cokAlan = (P) => { let a = 0; for (let i = 0, n = P.length; i < n; i += 2) { const j = (i + 2) % n; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Math.abs(a) / 2; };
function yarimDuzlem(P, a, b, c, ic, dis) { // çokgeni a·x + b·z + c = 0 doğrusuyla böler: ic ≥ 0, dis ≤ 0 (köşe sırası korunur)
  const n = P.length; let px = P[n - 2], pz = P[n - 1], pd = a * px + b * pz + c; if (Math.abs(pd) < 1e-6) pd = 0;
  for (let i = 0; i < n; i += 2) {
    const x = P[i], z = P[i + 1]; let d = a * x + b * z + c; if (Math.abs(d) < 1e-6) d = 0;
    if ((pd > 0 && d < 0) || (pd < 0 && d > 0)) { const t = pd / (pd - d), mx = px + (x - px) * t, mz = pz + (z - pz) * t; ic.push(mx, mz); dis.push(mx, mz); }
    if (d >= 0) ic.push(x, z); if (d <= 0) dis.push(x, z);
    px = x; pz = z; pd = d;
  }
}
// Kesitler tek düz dizide, kesit başına KB sayı: x, z, yön (tx, tz), sol kenar (lx, lz), sağ kenar (rx, rz), kotlar (yl, yr), yol boyu s.
// Kasabada ~140 bin kesit var: nesne olarak tutmak telefonda hem yavaştı hem onlarca MB çöp üretiyordu.
// İki parça listesinin a–b doğrusundaki köşelerini eşler: birinde olup öbüründe olmayan köşe öbürünün kenarına da girer; köşe eklenen çokgen ortasından açılır (P.orta)
function koseEsle(A, B, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 < 1e-4) return; const l = Math.sqrt(l2), ic = 5e-4 / l;
  const yer = (P, i) => (Math.abs((P[i] - ax) * dz - (P[i + 1] - az) * dx) < 1e-3 * l ? ((P[i] - ax) * dx + (P[i + 1] - az) * dz) / l2 : NaN); // doğrunun dışında NaN
  const topla = (S) => { const T = []; for (const P of S) for (let i = 0; i < P.length; i += 2) { const t = yer(P, i); if (t > ic && t < 1 - ic) T.push([t, P[i], P[i + 1]]); } return T.sort((p, q) => p[0] - q[0]); };
  const koy = (S, T) => { if (T.length) for (let p = 0; p < S.length; p++) {
    const P = S[p], n = P.length, Y = []; let son = -1;
    for (let i = 0; i < n; i += 2) { Y.push(P[i], P[i + 1]); const t = yer(P, i), s = yer(P, (i + 2) % n); if (!(Math.abs(s - t) > ic * 2)) continue; const a = Math.min(s, t) + ic, b = Math.max(s, t) - ic; son = -1; for (let e = 0; e < T.length; e++) { const q = T[s > t ? e : T.length - 1 - e]; if (q[0] > a && q[0] < b && Math.abs(q[0] - son) > ic) { Y.push(q[1], q[2]); son = q[0]; } } }
    if (Y.length > n) { Y.orta = 1; S[p] = Y; }
  } };
  const TA = topla(A), TB = topla(B); koy(A, TB); koy(B, TA);
}
const KB = 11, kZ = 1, kTX = 2, kTZ = 3, kLX = 4, kLZ = 5, kRX = 6, kRZ = 7, kYL = 8, kYR = 9, kS = 10;
const kesitSay = (p, adim) => { let n = 1; for (let i = 2; i < p.length; i += 2) n += Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / adim)); return n; };
function kesitDoldur(K, o0, p, adim, w) { // noktalar yenidenOrnekle(p, adim) ile aynı
  let o = o0, s = 0; K[o] = p[0]; K[o + kZ] = p[1]; K[o + kS] = 0;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / adim));
    for (let k = 1; k <= n; k++) { o += KB; K[o] = ax + ((bx - ax) * k) / n; K[o + kZ] = az + ((bz - az) * k) / n; K[o + kS] = s + (L * k) / n; }
    s += L;
  }
  for (let q = o0; q <= o; q += KB) {
    const e = q > o0 ? q - KB : q, f = q < o ? q + KB : q, x = K[q], z = K[q + kZ]; let tx = K[f] - K[e], tz = K[f + kZ] - K[e + kZ]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    K[q + kTX] = tx; K[q + kTZ] = tz; K[q + kLX] = x - tz * w; K[q + kLZ] = z + tx * w; K[q + kRX] = x + tz * w; K[q + kRZ] = z - tx * w;
  }
}
const ucgendeY = (x, z, px, py, pz, qx, qy, qz, sx, sy, sz) => { const d = (qz - sz) * (px - sx) + (sx - qx) * (pz - sz); if (Math.abs(d) < 1e-6) return null; const u = ((qz - sz) * (x - sx) + (sx - qx) * (z - sz)) / d, v = ((sz - pz) * (x - sx) + (px - sx) * (z - sz)) / d; return u < -1e-3 || v < -1e-3 || u + v > 1.001 ? null : u * py + v * qy + (1 - u - v) * sy; };
// yollar: [{ k0: ilk kesiti, n: kesit sayısı, us: üstünlük sırası, tur, pay }], K: kesitler. Döner: { yakin(x, z, f): o hücredeki dörtgenler, kes(P, us) → { parca, ustun } }
function kavsakDizini(L, K) {
  const H = 18; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, n = 0;
  for (const r of L) { r.ilk = n; n += r.n - 1; const g = r.w + RAMPA; for (let o = r.k0 * KB, son = o + r.n * KB; o < son; o += KB) { const x = K[o], z = K[o + kZ]; if (x - g < x0) x0 = x - g; if (x + g > x1) x1 = x + g; if (z - g < z0) z0 = z - g; if (z + g > z1) z1 = z + g; } }
  if (!n) return null;
  const nx = Math.floor((x1 - x0) / H) + 1, nz = Math.floor((z1 - z0) / H) + 1, yol = new Int32Array(n), kes0 = new Int32Array(n), B = new Float32Array(n * 4), bas = new Int32Array(nx * nz + 1), kenarlar = new Array(n); // kes0: dörtgenin ilk kesitinin yeri
  L.forEach((r, i) => { for (let k = 0; k < r.n - 1; k++) { const a = (r.k0 + k) * KB, b = a + KB, q = r.ilk + k, o = q * 4, alx = K[a + kLX], arx = K[a + kRX], blx = K[b + kLX], brx = K[b + kRX], alz = K[a + kLZ], arz = K[a + kRZ], blz = K[b + kLZ], brz = K[b + kRZ]; yol[q] = i; kes0[q] = a; B[o] = Math.min(alx, arx, blx, brx); B[o + 1] = Math.max(alx, arx, blx, brx); B[o + 2] = Math.min(alz, arz, blz, brz); B[o + 3] = Math.max(alz, arz, blz, brz); } });
  for (let q = 0, o = 0; q < n; q++, o += 4) { const a0 = Math.floor((B[o] - x0) / H), a1 = Math.floor((B[o + 1] - x0) / H), c1 = Math.floor((B[o + 3] - z0) / H); for (let c = Math.floor((B[o + 2] - z0) / H); c <= c1; c++) for (let a = a0; a <= a1; a++) bas[c * nx + a + 1]++; }
  for (let h = 0; h < nx * nz; h++) bas[h + 1] += bas[h];
  const yaz = bas.slice(0, nx * nz), dz = new Int32Array(bas[nx * nz]), enUs = new Int32Array(nx * nz).fill(-1), enPay = new Float32Array(nx * nz); // hücredeki en üstün yol: çoğu dörtgenin çevresinde başka yol yok, hemen geçilir
  for (let q = 0, o = 0; q < n; q++, o += 4) { const r = L[yol[q]], us = r.us, py = r.pay, a0 = Math.floor((B[o] - x0) / H), a1 = Math.floor((B[o + 1] - x0) / H), c1 = Math.floor((B[o + 3] - z0) / H); for (let c = Math.floor((B[o + 2] - z0) / H); c <= c1; c++) for (let a = a0; a <= a1; a++) { const h = c * nx + a; dz[yaz[h]++] = q; if (us > enUs[h]) enUs[h] = us; if (py > enPay[h]) enPay[h] = py; } }
  // dörtgenin iç yarım düzlemleri: önce iki enine kenar, sonra iki yan (BINDIR içeride; yolun iki ucunda enine kenar da). Sıra önemli: ardışık dörtgenler parçayı aynı enine doğrudan böler, arada açıklık kalmaz
  const kenarBul = (q) => {
    if (kenarlar[q] !== undefined) return kenarlar[q];
    const r = L[yol[q]], k = q - r.ilk, a = kes0[q], b = a + KB, P = [K[a + kLX], K[a + kLZ], K[b + kLX], K[b + kLZ], K[b + kRX], K[b + kRZ], K[a + kRX], K[a + kRZ]], mx = (K[a] + K[b]) / 2, mz = (K[a + kZ] + K[b + kZ]) / 2; let E = [];
    if (cokAlan(P) > 0.05) for (const [i, pay] of [[3, k ? 0 : BINDIR], [1, k < r.n - 2 ? 0 : BINDIR], [0, BINDIR], [2, BINDIR]]) {
      const ax = P[i * 2], az = P[i * 2 + 1], bx = P[(i * 2 + 2) % 8], bz = P[(i * 2 + 3) % 8], l = Math.hypot(bx - ax, bz - az); if (l < 1e-3) continue; // keskin iç köşede kenar noktaya iner
      let nX = -(bz - az) / l, nZ = (bx - ax) / l, c = -(nX * ax + nZ * az); if (nX * mx + nZ * mz + c < 0) { nX = -nX; nZ = -nZ; c = -c; }
      E.push([nX, nZ, c - pay]);
      for (let j = 0; j < 8; j += 2) if (nX * P[j] + nZ * P[j + 1] + c < -0.02) { E = null; break; } // çapraz dönen dörtgen (dar viraj): kesmede kullanılmaz
      if (!E) break;
    }
    return (kenarlar[q] = E?.length > 2 ? E : null);
  };
  const yuzeyY = (q, x, z) => { // dörtgenin çizilen iki üçgeninden (lA, lB, rA), (rA, lB, rB) yükseklik
    const a = kes0[q], b = a + KB;
    return ucgendeY(x, z, K[a + kLX], K[a + kYL], K[a + kLZ], K[b + kLX], K[b + kYL], K[b + kLZ], K[a + kRX], K[a + kYR], K[a + kRZ]) ?? ucgendeY(x, z, K[a + kRX], K[a + kYR], K[a + kRZ], K[b + kLX], K[b + kYL], K[b + kLZ], K[b + kRX], K[b + kYR], K[b + kRZ]);
  };
  // (x, z) çevresindeki üstün yolların en yükseğinin payı ve kenarına uzaklığı → kendi payından ona geçiş
  const pay = (r, x, z) => {
    let p = r.pay; const a0 = Math.floor((x - RAMPA - x0) / H), a1 = Math.floor((x + RAMPA - x0) / H), c0 = Math.floor((z - RAMPA - z0) / H), c1 = Math.floor((z + RAMPA - z0) / H);
    for (let c = c0; c <= c1; c++) for (let e = a0; e <= a1; e++) { const h = c * nx + e; if (enPay[h] > p + 1e-6) for (let t = bas[h]; t < bas[h + 1]; t++) {
      const q = dz[t], o = L[yol[q]]; if (o.pay <= p) continue;
      const a = kes0[q], b = a + KB, ax = K[a], az = K[a + kZ], ex = K[b] - ax, ez = K[b + kZ] - az, u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(ax + ex * u - x, az + ez * u - z) - o.w;
      if (d < RAMPA) p = Math.max(p, o.pay + (r.pay - o.pay) * Math.max(0, d) / RAMPA);
    } }
    return p;
  };
  // P çokgenini us'tan üstün yolların dörtgenlerinden keser. Hiçbiriyle örtüşmüyorsa null; yoksa { parca: [çokgen, …], ustun: [kesen dörtgenler] }
  const gorulen = new Int32Array(n).fill(-1); let tur = 0;
  const kes = (P, us) => {
    let px0 = Infinity, px1 = -Infinity, pz0 = Infinity, pz1 = -Infinity; for (let i = 0; i < P.length; i += 2) { px0 = Math.min(px0, P[i]); px1 = Math.max(px1, P[i]); pz0 = Math.min(pz0, P[i + 1]); pz1 = Math.max(pz1, P[i + 1]); }
    let parca = null, ustun = null; tur++;
    for (let c = Math.floor((pz0 - z0) / H); c <= Math.floor((pz1 - z0) / H); c++) for (let a = Math.floor((px0 - x0) / H); a <= Math.floor((px1 - x0) / H); a++) { if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const h = c * nx + a; if (enUs[h] > us) for (let t = bas[h]; t < bas[h + 1]; t++) {
      const q = dz[t]; if (gorulen[q] === tur || L[yol[q]].us <= us) continue; gorulen[q] = tur;
      if (B[q * 4] >= px1 || B[q * 4 + 1] <= px0 || B[q * 4 + 2] >= pz1 || B[q * 4 + 3] <= pz0) continue;
      const E = kenarBul(q); if (!E) continue; const yeni = []; let kesti = false;
      for (const S of parca ?? [P]) { let ic = S; const D = []; for (const e of E) { const i2 = [], d2 = []; yarimDuzlem(ic, e[0], e[1], e[2], i2, d2); if (d2.length > 5) D.push(d2); ic = i2; if (ic.length < 6) break; } if (ic.length < 6 || cokAlan(ic) < 0.004) { yeni.push(S); continue; } kesti = true; for (const d2 of D) if (cokAlan(d2) > 1e-4) yeni.push(d2); }
      if (kesti) { parca = yeni; (ustun ??= []).push(q); }
    } }
    return parca && { parca, ustun };
  };
  const tek = (q, us) => { // dörtgenin çevresinde üstün yol yok (çoğunluk): kesme hiç denenmez
    const a0 = Math.floor((B[q * 4] - x0) / H), a1 = Math.floor((B[q * 4 + 1] - x0) / H), c1 = Math.floor((B[q * 4 + 3] - z0) / H);
    for (let c = Math.floor((B[q * 4 + 2] - z0) / H); c <= c1; c++) for (let a = a0; a <= a1; a++) if (enUs[c * nx + a] > us) return false;
    return true;
  };
  return { yol, kes0, pay, kes, tek, yuzeyY };
}
// Arazinin sırtı yolun ortasından geçiyorsa düz şeridi deliyordu: toprak kaplamanın üstüne çıkıyor, teker gömülüyordu.
// Delinen dörtgenin iki kesiti gerektiği kadar kalkar; iki yana en çok 12 m'de, yolun ucuna varmadan eski kotuna iner (uçtaki kavşakta basamak olmasın)
function sirtKaldir(r, K, zemin) {
  const at = (k) => (r.k0 + k) * KB, orta = (a) => (K[a + kYL] + K[a + kYR]) / 2; let G = null, onceki = false;
  for (let k = 0; k < r.n - 1; k++) { // önce yalnız kesitin ekseni: kaplama araziden 36–50 cm yukarıdadır, 25 cm'den az kaldıysa iki yanındaki dörtgenlerin tamamı sınanır
    const a = at(k), b = a + KB, dar = zemin.y(K[b], K[b + kZ]) + 0.25 > orta(b), bak = onceki || dar; onceki = dar;
    if (!bak) continue; let en = 0;
    for (let i = 0; i <= 4; i++) for (let j = 1; j < 8; j++) { const u = i / 4, v = j / 8, f = (q) => (K[a + q[0]] * (1 - u) + K[b + q[0]] * u) * (1 - v) + (K[a + q[1]] * (1 - u) + K[b + q[1]] * u) * v; en = Math.max(en, zemin.y(f([kLX, kRX]), f([kLZ, kRZ])) + 0.03 - f([kYL, kYR])); }
    if (en > 0.03) { G ??= new Float64Array(r.n); G[k] = Math.max(G[k], en); G[k + 1] = Math.max(G[k + 1], en); }
  }
  if (!G) return; const S = (k) => K[at(k) + kS], Y = G.slice();
  for (let k = 0; k < r.n; k++) if (G[k]) for (const y of [-1, 1]) { const R = Math.max(3, Math.min(12, y < 0 ? S(k) : r.boy - S(k))); for (let e = k + y; e >= 0 && e < r.n; e += y) { const d = Math.abs(S(e) - S(k)) / R; if (d >= 1) break; Y[e] = Math.max(Y[e], G[k] * (1 - d)); } }
  for (let k = 0; k < r.n; k++) if (Y[k]) { K[at(k) + kYL] += Y[k]; K[at(k) + kYR] += Y[k]; }
}
// Kavşakta düz geçen yol üstte kalır, ona varıp biten yol onun kenarında kesilir (Doğubayazıt): üstünlük yalnız ene ve boya bakınca yan sokağın kaplaması ana sokağın
// ortasına kadar giriyor, tekerlek izini ve karı ortadan bölüyordu. Düğümde uç uca gelen iki parça (dönüş 35°'den az, aynı sınıf) tek yol sayılır. Ana yolların sırası değişmez.
function gecenUstte(L, K) {
  const n = L.length, uygun = L.map(({ y, pay }) => pay < YOL_PAY.ana && !y.dolgu && !y.halka && !y.kay), top = (i) => L[i].y.s === 'toprak', ata = L.map((_, i) => i), bul = (i) => { while (ata[i] !== i) i = ata[i] = ata[ata[i]]; return i; };
  const U = [], dugum = new Map(), cift = new Uint8Array(n * 2), kural = [], kesisen = []; // U: yolların uçları [yol, x, z, içeri doğru yön]
  for (let i = 0; i < n; i++) for (const e of [0, 1]) { const r = L[i], a = (r.k0 + (e ? r.n - 1 : 0)) * KB, m = Math.min(r.n - 1, 3), b = a + (e ? -m : m) * KB, dx = K[b] - K[a], dz = K[b + kZ] - K[a + kZ], l = Math.hypot(dx, dz) || 1; U.push([i, K[a], K[a + kZ], dx / l, dz / l]); if (!uygun[i]) continue; const h = Math.round(K[a] * 2) + ',' + Math.round(K[a + kZ] * 2), q = dugum.get(h); if (q) q.push(i * 2 + e); else dugum.set(h, [i * 2 + e]); }
  for (const q of dugum.values()) { if (q.length < 2) continue; const C = [];
    for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) { const A = U[q[a]], B = U[q[b]], c = -(A[3] * B[3] + A[4] * B[4]); if (A[0] !== B[0] && L[A[0]].pay === L[B[0]].pay && c > 0.82) C.push([c, q[a], q[b]]); }
    const G = []; for (const [, a, b] of C.sort((x, y) => y[0] - x[0])) if (!cift[a] && !cift[b]) { cift[a] = cift[b] = 1; ata[bul(U[a][0])] = bul(U[b][0]); G.push([U[a][0], U[b][0]]); }
    for (const g of G) { for (const e of q) if (!cift[e] && top(U[e][0]) === top(g[0])) for (const t of g) kural.push([U[e][0], t]); for (const o of G) if (o !== g) kesisen.push([o, g]); } }
  const kova = new Map(), H = 8; for (let e = 0; e < U.length; e++) if (uygun[U[e][0]] && !cift[e]) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const h = (Math.floor(U[e][1] / H) + a) * 65536 + Math.floor(U[e][2] / H) + b, q = kova.get(h); if (q) q.push(e); else kova.set(h, [e]); }
  for (let i = 0; i < n; i++) { if (!uygun[i]) continue; const r = L[i]; for (let k = 0; k < r.n; k++) { const o = (r.k0 + k) * KB, q = kova.get(Math.floor(K[o] / H) * 65536 + Math.floor(K[o + kZ] / H)); if (q) for (const e of q) { const [j, x, z] = U[e]; if (j === i || top(j) !== top(i)) continue; // başka yolun ucu bu yolun içinde mi
    const dx = x - K[o], dz = z - K[o + kZ], boy = dx * K[o + kTX] + dz * K[o + kTZ], en = Math.abs(dz * K[o + kTX] - dx * K[o + kTZ]), s = K[o + kS] + boy, w = L[j].w + 1; if (Math.abs(boy) < 1.6 && en < r.w - 0.2 && (s > w || cift[i * 2]) && (r.boy - s > w || cift[i * 2 + 1])) kural.push([j, i]); } } }
  // sıralama: sınıf, en, boy (eskisi gibi, zincirin ortalama eni ve toplam boyuyla); biten yol geçen yoldan, dörtlü kavşakta alttaki yolun iki parçası üsttekinin iki parçasından önce gelir
  const Z = new Map(); L.forEach((r, i) => { const a = bul(i), z = Z.get(a); if (z) { z.en += r.w * r.boy; z.boy += r.boy; } else Z.set(a, { en: r.w * r.boy, boy: r.boy, no: r.no }); });
  const D = L.map((r, i) => ({ r, z: Z.get(bul(i)), alt: 0, ust: [], bitti: false })), dolgu = (d) => d.r.y.dolgu ?? 0, sira = [...D].sort((a, b) => a.r.pay - b.r.pay || dolgu(b) - dolgu(a) || a.z.en / a.z.boy - b.z.en / b.z.boy || a.z.boy - b.z.boy || b.z.no - a.z.no || b.r.no - a.r.no), gor = new Set(); sira.forEach((d, i) => { d.yer = i; });
  for (const [a, b] of kesisen) if (Math.max(...a.map((i) => D[i].yer)) < Math.max(...b.map((i) => D[i].yer))) for (const i of a) for (const j of b) kural.push([i, j]);
  for (const [a, b] of kural) { if (a === b || gor.has(a * n + b)) continue; gor.add(a * n + b); D[a].ust.push(D[b]); D[b].alt++; }
  for (let us = 0, bas = 0; us < n; us++) { while (sira[bas].bitti) bas++; let d = sira[bas]; for (let i = bas; i < n; i++) if (!sira[i].bitti && sira[i].alt <= 0) { d = sira[i]; break; } d.bitti = true; d.r.us = us; for (const u of d.ust) u.alt--; } // halka olmuş sıralamada en alttaki seçilir
}
// Şeritleri kavşaklarıyla birlikte çizer. isler: [{ y, no, c, tur, s0, cizgi, kenarCizgi }] (kesitler 3 m arayla)
const etekDus = (d) => (d <= 0 ? 1 : d < 0.44 ? 1 - (0.07 * d) / 0.44 : d < 1.28 ? 0.93 - (0.43 * (d - 0.44)) / 0.84 : d < 2.4 ? 0.5 - (0.5 * (d - 1.28)) / 1.12 : 0); // yol eteğinin kesiti (sokak-etek.js ile aynı): kenardan d metre ötede yol payının ne kadarı kalır
function* kavsakliSeritler(par, zemin, isler, dizin, yeni, kopruUcu) {
  let kn = 0; for (const r of isler) { r.k0 = kn; kn += r.n = kesitSay(r.y.p, 3); }
  const K = new Float64Array(kn * KB); dizin.yerAc((kn - isler.length) * 2.2);
  const L = isler.map((r) => { const w = r.y.g / 2; kesitDoldur(K, r.k0 * KB, r.y.p, 3, w); return Object.assign(r, { w, pay: YOL_PAY[r.y.s], boy: K[(r.k0 + r.n - 1) * KB + kS] }); });
  [...L].sort((a, b) => a.pay - b.pay || (b.y.dolgu ?? 0) - (a.y.dolgu ?? 0) || a.w - b.w || a.boy - b.boy || b.no - a.no).forEach((r, i) => { r.us = i; }); if (YENI) gecenUstte(L, K);
  const D = kavsakDizini(L, K); if (!D) return null;
  yield NEFES;
  for (const r of L) for (let o = r.k0 * KB, son = o + r.n * KB; o < son; o += KB) { const p = D.pay(r, K[o], K[o + kZ]); K[o + kYL] = zemin.y(K[o + kLX], K[o + kLZ]) + p; K[o + kYR] = zemin.y(K[o + kRX], K[o + kRZ]) + p; }
  for (const r of L) sirtKaldir(r, K, zemin);
  yield NEFES;
  // köprüye yanaşan yolun ucu enine de köprünün kotuna gelir (yan yatık arazide köprü ağzının bir yanında 20–40 cm basamak kalıyordu); yukarı kenar toprağın altına inmez, eksen hep köprünün kotunda
  if (kopruUcu.size) for (const r of L) if (r.boy > 9) for (const u of [0, 1]) { // kısa bağlantı parçasında öbür ucun kavşağı bozuluyordu
    const n = r.n, e = (r.k0 + (u ? n - 1 : 0)) * KB, o0 = (K[e + kYL] + K[e + kYR]) / 2, Y = kopruUcu.get(Math.round(K[e] * 2) + ',' + Math.round(K[e + kZ] * 2)); if (Y === undefined) continue;
    for (let i = 0; i < n; i++) { const k = (r.k0 + (u ? n - 1 - i : i)) * KB, d = Math.abs(K[k + kS] - (u ? r.boy : 0)) / 9; if (d >= 1) break; const yl = K[k + kYL], yr = K[k + kYR], o = (yl + yr) / 2, y = o + (Y - o0) * (1 - d), sol = yl > o, e0 = Math.abs(yl - o), e = Math.min(e0, Math.max(e0 * d, (sol ? zemin.y(K[k + kLX], K[k + kLZ]) : zemin.y(K[k + kRX], K[k + kRZ])) + 0.06 - y)); K[k + kYL] = sol ? y + e : y - e; K[k + kYR] = sol ? y - e : y + e; }
  }
  // önce kesmeler: hangi dörtgen kesiliyor, hangi üstün dörtgenin çizgisi duruyor
  const kesik = new Map(), cizgisiz = new Set(), cizgili = (t) => t === YOL_TUR.asfaltOrta || t === YOL_TUR.asfaltKenar;
  yield NEFES;
  const dortgen = (a) => { const b = a + KB; return { a: [[K[a + kLX], K[a + kLZ], K[b + kLX], K[b + kLZ], K[a + kRX], K[a + kRZ]]], b: [[K[a + kRX], K[a + kRZ], K[b + kLX], K[b + kLZ], K[b + kRX], K[b + kRZ]]], u: [] }; }; // iki üçgeninin (a, b) parçaları, kesen üstün dörtgenler (u)
  // ortak kenarı olan üçgenler (dörtgenin köşegeni, ardışık dörtgenlerin enine kenarı) orada aynı köşeleri taşır: yalnız biri üstün yolun altına inince arada 1–9 cm'lik yarık kalıp zemin ince çizgi gibi görünüyordu
  const esle = (r) => { if (!r.kesikler) return; const al = (k) => (k < 0 || k > r.n - 2 ? undefined : kesik.get(r.ilk + k)), S = [...r.kesikler], hepsi = [...S];
    while (S.length) { const k = S.pop(), Q = al(k); for (const y of [-1, 1]) { const m = k + y, o = (r.k0 + (y < 0 ? k : m)) * KB; if (m < 0 || m > r.n - 2 || al(m)) continue; // kesilmemiş komşu: ortak kenarda fazladan köşe ya da alçalan uç varsa o da parça parça çizilir
      const lx = K[o + kLX], lz = K[o + kLZ], rx = K[o + kRX], rz = K[o + kRZ], dx = rx - lx, dz = rz - lz, l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2), ustte = (x, z) => [-1, 0, 1].some((e) => al(k + e)?.u.some((q) => D.yuzeyY(q, x, z) !== null));
      if (ustte(lx, lz) || ustte(rx, rz) || (y < 0 ? Q.a : Q.b).some((P) => { for (let i = 0; i < P.length; i += 2) { const t = ((P[i] - lx) * dx + (P[i + 1] - lz) * dz) / l2; if (t > 5e-4 / l && t < 1 - 5e-4 / l && Math.abs((P[i] - lx) * dz - (P[i + 1] - lz) * dx) < 1e-3 * l) return true; } return false; })) { kesik.set(r.ilk + m, dortgen((r.k0 + m) * KB)); S.push(m); hepsi.push(m); }
    } }
    for (const k of hepsi) { const a = (r.k0 + k) * KB, b = a + KB, Q = al(k), s = al(k + 1); koseEsle(Q.a, Q.b, K[b + kLX], K[b + kLZ], K[a + kRX], K[a + kRZ]); if (s) koseEsle(Q.b, s.a, K[b + kLX], K[b + kLZ], K[b + kRX], K[b + kRZ]); }
  };
  const kesmeler = (r) => { for (let k = 0; k < r.n - 1; k++) {
    if (D.tek(r.ilk + k, r.us)) continue;
    const a = (r.k0 + k) * KB, b = a + KB, s1 = D.kes([K[a + kLX], K[a + kLZ], K[b + kLX], K[b + kLZ], K[a + kRX], K[a + kRZ]], r.us), s2 = D.kes([K[a + kRX], K[a + kRZ], K[b + kLX], K[b + kLZ], K[b + kRX], K[b + kRZ]], r.us); if (!s1 && !s2) continue;
    const Q = dortgen(a); if (s1) Q.a = s1.parca; if (s2) Q.b = s2.parca; Q.u = [...new Set([...(s1?.ustun ?? []), ...(s2?.ustun ?? [])])]; kesik.set(r.ilk + k, Q); (r.kesikler ??= []).push(k);
    if (cizgili(r.tur)) for (const q of Q.u) { const o = L[D.yol[q]], e = D.kes0[q]; if (Math.abs(K[e + kTX] * K[a + kTX] + K[e + kTZ] * K[a + kTZ]) < 0.82) { cizgisiz.add(r.ilk + k); if (cizgili(o.tur)) cizgisiz.add(q); } }
  } };
  // Yan yolun ağzı (Doğubayazıt): alttan gelen yolun kaplaması küt köşeyle bitiyor, üstteki yolun tozlu kenarı ağzı boydan boya kesiyordu.
  // AG: kesitin iki kenarında (kL, kR) 0–1 "ağız" payı, yolB türünün kesirli kısmıyla gider (yol-malzeme.js orada kenar tozunu ve kenar çizgisini siler); koseler: iki kaplamanın arasını yuvarlayan dolgu, yalnız kaldırımsız köşede
  const AG = YENI ? new Float32Array(kn * 2) : null, koseler = [], kb = zemin.kasabaKutu, toprakli = (r) => r.tur === YOL_TUR.toprak || r.tur === YOL_TUR.stabilize;
  const kaldirimli = ({ y }, x, z) => !!y.kal || (!!kb && x > kb[0] && z > kb[1] && x < kb[2] && z < kb[3] && y.s !== 'toprak' && !y.duz && !y.kampus), agizsiz = (y) => y.halka || y.dolgu || y.kay;
  const agizBul = (r) => { if (!r.kesikler || !r.tur || agizsiz(r.y)) return;
    for (const k of r.kesikler) { const u = kesik.get(r.ilk + k).u, a = (r.k0 + k) * KB, b = a + KB, ust = (x, z) => u.find((q) => D.yuzeyY(q, x, z) !== null); if (!u.length) continue;
      let rx = K[b] - K[a], rz = K[b + kZ] - K[a + kZ]; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
      for (const yan of [1, -1]) { // yan yolun iki kenarı; kenarın üst yolun altından çıktığı yer: C
        const X = yan > 0 ? kLX : kRX, ax = K[a + X], az = K[a + X + 1], bx = K[b + X], bz = K[b + X + 1], l = Math.hypot(bx - ax, bz - az), qa = ust(ax, az), qb = ust(bx, bz); if (l < 0.2 || (qa === undefined) === (qb === undefined)) continue;
        const yon = qa === undefined ? -1 : 1; let ic = yon > 0 ? 0 : 1, e = 1 - ic, q = qa ?? qb; for (let n = 0; n < 10; n++) { const m = (ic + e) / 2, f = ust(ax + (bx - ax) * m, az + (bz - az) * m); if (f === undefined) e = m; else { ic = m; q = f; } }
        const U = L[D.yol[q]], o = D.kes0[q], cx = ax + (bx - ax) * e, cz = az + (bz - az) * e; if (toprakli(U) || agizsiz(U.y)) continue;
        let tx = K[o + KB] - K[o], tz = K[o + KB + kZ] - K[o + kZ]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; const lat = (cz - K[o + kZ]) * tx - (cx - K[o]) * tz, uy = lat > 0 ? 1 : -1; if (Math.abs(lat) < U.w - 0.4 || (U.y.tek && uy < 0)) continue; // üst yolun ucu ya da refüj yanı ağız değil
        const g = yan * (tz * rx - tx * rz), gy = g > 0 ? 1 : -1; if (Math.abs(g) < 0.3) continue; // neredeyse koşut giden yol
        const dx = (yon * (bx - ax)) / l, dz = (yon * (bz - az)) / l, ex = tx * gy, ez = tz * gy, te = Math.acos(Math.max(-1, Math.min(1, dx * ex + dz * ez))), sC = K[a + kS] + (K[b + kS] - K[a + kS]) * e, kalan = yon > 0 ? r.boy - sC : sC, T = Math.min(7, ((toprakli(r) ? 3.5 : 4.5) + (U.y.s === 'ana' ? 1 : 0)) / Math.tan(te / 2), kalan * 0.7);
        if (T > 1.2 && te > 0.6 && te < 2.6 && !kaldirimli(r, cx, cz) && !kaldirimli(U, cx, cz)) koseler.push({ r, k, yon, U, ku: o / KB - U.k0, gy, cx, cz, dx, dz, ex, ez, te, T, sC, nx: -yan * rz, nz: yan * rx, mx: -uy * tz, mz: uy * tx });
        if (toprakli(r)) continue; const iz = 0.8 * Math.max(T, 2.5), koy = (h, v) => { if (v > AG[h]) AG[h] = Math.min(1, v); };
        for (let j = yon > 0 ? k : k + 1; j >= 0 && j < r.n; j += yon) { const v = 1 - ((K[(r.k0 + j) * KB + kS] - sC) * yon) / iz; if (v <= 0) break; koy((r.k0 + j) * 2 + (yan > 0 ? 0 : 1), v); }
        const sU = K[o + kS] + (cx - K[o]) * tx + (cz - K[o + kZ]) * tz, yari = r.w / Math.abs(g) + 0.5, j0 = o / KB; for (let h = Math.max(U.k0, j0 - 5); h <= Math.min(U.k0 + U.n - 1, j0 + 6); h++) { const x = (K[h * KB + kS] - sU) * gy; if (x > -yari) koy(h * 2 + (uy > 0 ? 0 : 1), 1 - x / iz); }
      } }
  };
  // yan yana giden iki kaplama (kavşağın kolu ile dönüş şeridi, göbeğin halkası ile kolu): üstekinin kenarı alttakinin içinde kalıyorsa orası yolun kenarı değildir, tozlu ya da karlı şerit çekilmez
  const yapisikBul = (r) => { if (!r.kesikler || !r.tur || toprakli(r)) return;
    for (const k of r.kesikler) for (const q of kesik.get(r.ilk + k).u) { const U = L[D.yol[q]], j0 = D.kes0[q] / KB; if (U === r || !U.tur || toprakli(U)) continue;
      for (const h of [j0, j0 + 1]) for (const [e, X] of [[0, kLX], [1, kRX]]) { if (h < U.k0 || h >= U.k0 + U.n || AG[h * 2 + e] >= 1) continue; const o = h * KB, x = K[o + X], z = K[o + X + 1], dx = x - K[o], dz = z - K[o + kZ], l = Math.hypot(dx, dz) || 1; if (D.yuzeyY(r.ilk + k, x + (dx / l) * 0.4, z + (dz / l) * 0.4) === null) continue;
        AG[h * 2 + e] = 1; for (const y of [-1, 1]) for (let j = h + y; j >= U.k0 && j < U.k0 + U.n; j += y) { const v = 1 - Math.abs(K[j * KB + kS] - K[o + kS]) / 3; if (v <= 0) break; if (v > AG[j * 2 + e]) AG[j * 2 + e] = v; } } } };
  for (const r of L) { kesmeler(r); if (AG) { agizBul(r); yapisikBul(r); } esle(r); yield NEFES; }
  // Kavşakta renk (tonu uydudan ölçülmüş yollar, Doğubayazıt): iki yolun tonu üst üste bindikleri çizgide bıçak gibi ayrılıyordu. Alttaki yol kesildiği yere
  // varmadan GECIS metrede üsttekinin tonuna döner, uç uca eklenen yollar ortak tonda buluşur; asfalt ile toprak karışmaz. RN: kesit başına renk
  const RN = yeni && AG && L.some((r) => r.y.ton) ? new Float32Array(kn * 3) : null, GECIS = 14, kesitRenk = (h) => ({ r: RN[h * 3], g: RN[h * 3 + 1], b: RN[h * 3 + 2] });
  if (RN) {
    const o = {}, uc = new Map(), ort = new Map(), W = new Float32Array(kn), T = new Float32Array(kn * 3);
    for (const r of L) if (r.y.ton) { for (let h = r.k0; h < r.k0 + r.n; h++) { tonRenk(r.y.ton, K[h * KB + kS], o); RN[h * 3] = o.r; RN[h * 3 + 1] = o.g; RN[h * 3 + 2] = o.b; }
      for (const h of [r.k0, r.k0 + r.n - 1]) { const a = (toprakli(r) ? 't' : '') + Math.round(K[h * KB] * 2) + ',' + Math.round(K[h * KB + kZ] * 2), l = uc.get(a); if (l) l.push(h); else uc.set(a, [h]); } }
    for (const l of uc.values()) if (l.length > 1) { const m = [0, 1, 2].map((e) => l.reduce((t, h) => t + RN[h * 3 + e], 0) / l.length); for (const h of l) ort.set(h, m); }
    yield NEFES;
    for (const r of [...L].sort((a, b) => b.us - a.us)) { // üstteki yol önce: alttaki onun son rengini alır
      if (!r.y.ton) continue; const C = new Map(), son = r.k0 + r.n - 1;
      for (const k of r.kesikler ?? []) { let n = 0, x = 0, y = 0, z = 0; for (const q of kesik.get(r.ilk + k).u) { const U = L[D.yol[q]], j = (D.kes0[q] / KB) * 3; if (!U.y.ton || toprakli(U) !== toprakli(r)) continue; n++; x += RN[j]; y += RN[j + 1]; z += RN[j + 2]; }
        if (n) for (const h of [r.k0 + k, r.k0 + k + 1]) { const c = C.get(h) ?? [0, 0, 0, 0]; c[0] += x; c[1] += y; c[2] += z; c[3] += n; C.set(h, c); } }
      for (const c of C.values()) for (let e = 0; e < 3; e++) c[e] /= c[3];
      for (const h of [r.k0, son]) if (!C.has(h) && ort.has(h)) C.set(h, ort.get(h));
      if (!C.size) continue;
      for (const y of [1, -1]) { let c = null, s0 = 0; for (let h = y > 0 ? r.k0 : son; h >= r.k0 && h <= son; h += y) { const s = K[h * KB + kS], q = C.get(h); if (q) { c = q; s0 = s; continue; } const d = c ? Math.abs(s - s0) / GECIS : 1; if (d >= 1) continue; const w = 1 - d * d * (3 - 2 * d); W[h] += w; for (let e = 0; e < 3; e++) T[h * 3 + e] += c[e] * w; } }
      for (let h = r.k0; h <= son; h++) { const q = C.get(h), w = W[h]; if (q) { for (let e = 0; e < 3; e++) RN[h * 3 + e] = q[e]; } else if (w > 0) { const m = Math.min(1, w); for (let e = 0; e < 3; e++) RN[h * 3 + e] += (T[h * 3 + e] / w - RN[h * 3 + e]) * m; } }
    }
    yield NEFES;
  }
  const parcaKoy = (t, S, ucg, c, turu, w) => { // kesilmiş üçgenin parçaları; ucg: [x, y, z, o, s] × 3
    const [A, B, C] = ucg, d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(d) < 1e-9) return;
    for (const P of S.parca) {
      const N = [], Q = []; let ox = 0, oz = 0; if (P.orta) { for (let i = 0; i < P.length; i += 2) { ox += P[i]; oz += P[i + 1]; } ox /= P.length / 2; oz /= P.length / 2; }
      for (let i = P.orta ? -2 : 0; i < P.length; i += 2) {
        const x = i < 0 ? ox : P[i], z = i < 0 ? oz : P[i + 1], u = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, v = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d, m = 1 - u - v, tr = A[5] || B[5] || C[5] ? turu + u * A[5] + v * B[5] + m * C[5] : turu; let y = u * A[1] + v * B[1] + m * C[1], en = null;
        for (const q of S.ustun) { const f = D.yuzeyY(q, x, z); if (f !== null && (en === null || f > en)) en = f; } if (en !== null) y = en - ALTTA;
        const sP = u * A[4] + v * B[4] + m * C[4], cP = typeof c === 'function' ? c(sP) : c; N.push(yeni ? t.nokta(x, y, z, cP, u * A[3] + v * B[3] + m * C[3], sP, tr, w) : t.nokta(x, y, z, cP)); Q.push([x, y, z]);
      }
      for (let i = 2; i < N.length; i++) { t.ucgen(N[0], N[i - 1], N[i]); dizin.ucgen(...Q[0], ...Q[i - 1], ...Q[i]); }
      if (P.orta) { t.ucgen(N[0], N[N.length - 1], N[1]); dizin.ucgen(...Q[0], ...Q[Q.length - 1], ...Q[1]); }
    }
  };
  const tonA = {}, tonB = {}, tonC = {}; // y.ton: uydudan ölçülmüş renk (yol-malzeme.js tonRenk), 25 m'de bir değişir
  // y.kay [sol, sağ]: o yanda kaplama bu kadar daha sürüyor sayılır (halkada, dolguda tozlu kenar asfaltın ortasına düşmez); yalnız gölgelendiricinin gördüğü yanal uzaklık (oL, oR) ve en (wN) değişir
  const doseSerit = (r) => { dizin.yol = r.no; const kay = r.y.kay, dO = kay ? (kay[0] - kay[1]) / 2 : 0, oL = r.w + dO, oR = dO - r.w, w = kay ? r.w + (kay[0] + kay[1]) / 2 : r.w, ton = yeni ? r.y.ton : null, cA = ton ? tonA : r.c, cB = ton ? tonB : r.c, c = ton ? (s) => tonRenk(ton, s - r.s0, tonC) : r.c; for (let k = 0; k < r.n - 1; k++) {
    const o = (r.k0 + k) * KB, p = o + KB, kes = kesik.size ? kesik.get(r.ilk + k) : undefined, duz = cizgisiz.has(r.ilk + k), t = par.al((K[o] + K[p]) / 2, (K[o + kZ] + K[p + kZ]) / 2), sA = r.s0 + K[o + kS], sB = r.s0 + K[p + kS], turu = duz ? YOL_TUR.asfalt : r.tur;
    const alx = K[o + kLX], alz = K[o + kLZ], ayl = K[o + kYL], arx = K[o + kRX], arz = K[o + kRZ], ayr = K[o + kYR], blx = K[p + kLX], blz = K[p + kLZ], byl = K[p + kYL], brx = K[p + kRX], brz = K[p + kRZ], byr = K[p + kYR];
    if (ton && RN) { const a = (r.k0 + k) * 3; tonA.r = RN[a]; tonA.g = RN[a + 1]; tonA.b = RN[a + 2]; tonB.r = RN[a + 3]; tonB.g = RN[a + 4]; tonB.b = RN[a + 5]; } else if (ton) { tonRenk(ton, K[o + kS], tonA); tonRenk(ton, K[p + kS], tonB); }
    const cK = ton && RN ? (s) => { const f = Math.max(0, Math.min(1, (s - sA) / (sB - sA || 1))); tonC.r = tonA.r + (tonB.r - tonA.r) * f; tonC.g = tonA.g + (tonB.g - tonA.g) * f; tonC.b = tonA.b + (tonB.b - tonA.b) * f; return tonC; } : c;
    const h = (r.k0 + k) * 2, gaL = AG ? AG[h] * 0.8 : 0, gaR = AG ? AG[h + 1] * 0.8 : 0, gbL = AG ? AG[h + 2] * 0.8 : 0, gbR = AG ? AG[h + 3] * 0.8 : 0; // yan yol ağzı
    if (!kes) {
      const a = yeni ? t.nokta(alx, ayl, alz, cA, oL, sA, turu + gaL, w) : t.nokta(alx, ayl, alz, cA), b = yeni ? t.nokta(arx, ayr, arz, cA, oR, sA, turu + gaR, w) : t.nokta(arx, ayr, arz, cA), e = yeni ? t.nokta(blx, byl, blz, cB, oL, sB, turu + gbL, w) : t.nokta(blx, byl, blz, cB), f = yeni ? t.nokta(brx, byr, brz, cB, oR, sB, turu + gbR, w) : t.nokta(brx, byr, brz, cB);
      t.ucgen(a, e, b); t.ucgen(b, e, f); dizin.ucgen(alx, ayl, alz, blx, byl, blz, arx, ayr, arz); dizin.ucgen(arx, ayr, arz, blx, byl, blz, brx, byr, brz);
    } else {
      const lA = [alx, ayl, alz, oL, sA, gaL], rA = [arx, ayr, arz, oR, sA, gaR], lB = [blx, byl, blz, oL, sB, gbL], rB = [brx, byr, brz, oR, sB, gbR];
      const ustun = new Set(kes.u); for (const q of (k && kesik.get(r.ilk + k - 1)?.u) || []) ustun.add(q); for (const q of (k < r.n - 2 && kesik.get(r.ilk + k + 1)?.u) || []) ustun.add(q); // komşunun kesenleri de: ortak köşe iki yanda aynı kota iner
      parcaKoy(t, { parca: kes.a, ustun }, [lA, lB, rA], cK, turu, w); parcaKoy(t, { parca: kes.b, ustun }, [rA, lB, rB], cK, turu, w);
    }
    if (!yeni && (r.cizgi || r.kenarCizgi) && !duz) { const al = (q) => ({ x: K[q], z: K[q + kZ], tx: K[q + kTX], tz: K[q + kTZ], yl: K[q + kYL], yr: K[q + kYR] }); seritCizgi(t, al(o), al(p), k, r.y.g, r.cizgi, r.kenarCizgi); }
  } };
  for (const r of L) { doseSerit(r); yield NEFES; }
  // yan yol ağzının köşe dolgusu: C'den iki kenara teğet yaya kadar yelpaze; iki yolun altına 7 cm girer (kesme gerekmez), yayda kaplama dağılarak biter (tür 15), kotu yol eteğinin eğimini izler (sokak-etek.js)
  const koseCiz = ({ r, k, yon, U, ku, gy, cx, cz, dx, dz, ex, ez, te, T, sC, nx, nz, mx, mz }) => {
    dizin.yol = r.no; const R = T * Math.tan(te / 2), bl = Math.hypot(dx + ex, dz + ez), bx = (dx + ex) / bl, bz = (dz + ez) / bl, sn = Math.sin(te / 2), ox = cx + (bx * R) / sn, oz = cz + (bz * R) / sn, t = par.al(cx, cz), tur = toprakli(r) ? r.tur : YOL_TUR.tozlu, c = r.y.ton ? (RN ? kesitRenk(r.k0 + k) : tonRenk(r.y.ton, sC, {})) : r.c, s0 = Math.floor(karistir(cx, cz, 23) * 900);
    const ust = (Q, i0, y, x, z) => { for (let i = 0, q = i0; i < 4 && q >= 0 && q < Q.n - 1; i++, q += y) { const f = D.yuzeyY(Q.ilk + q, x, z); if (f !== null) return f - ALTTA; } return null; };
    const nokta = (x, z, s, y = null) => [x, y ?? zemin.y(x, z) + D.pay(r, x, z) * etekDus(Math.min((x - cx) * nx + (z - cz) * nz, (x - cx) * mx + (z - cz) * mz)) + 0.02, z, 9 - Math.max(0, Math.hypot(x - ox, z - oz) - R), s];
    const a1 = Math.atan2(cz + dz * T - oz, cx + dx * T - ox); let da = Math.atan2(cz + ez * T - oz, cx + ex * T - ox) - a1; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
    const N = AYAR.mobil || T < 3.5 ? 3 : 4, yay = Math.abs(da) * R, qx = cx - (bx * 0.07) / sn, qz = cz - (bz * 0.07) / sn, O = nokta(qx, qz, s0 + yay / 2, ust(U, ku, gy, qx, qz)), Y = [], M = [];
    for (let i = 0; i <= N; i++) { const a = a1 + (da * i) / N; let x = ox + Math.cos(a) * R, z = oz + Math.sin(a) * R, y = null; if (!i) { x -= nx * 0.07; z -= nz * 0.07; y = ust(r, k, yon, x, z); } else if (i === N) { x -= mx * 0.07; z -= mz * 0.07; y = ust(U, ku, gy, x, z); }
      const s = s0 + (yay * i) / N, u = (x + qx) / 2, w = (z + qz) / 2; Y.push(nokta(x, z, s, y)); M.push(nokta(u, w, s, !i ? ust(r, k, yon, u, w) : i === N ? ust(U, ku, gy, u, w) : null)); }
    if (Y.some((v, i) => [[v, O], [M[i], O], [v, M[i]]].some(([a, b]) => Math.abs(a[1] - b[1]) > 0.1 + 0.4 * Math.hypot(a[0] - b[0], a[2] - b[2])))) return; // dik yamaçta köşe rampa gibi duruyordu
    const ekle = (v) => (yeni ? t.nokta(v[0], v[1], v[2], c, v[3], v[4], tur, 9) : t.nokta(v[0], v[1], v[2], c)), o = ekle(O), yn = Y.map(ekle), mn = M.map(ekle), ters = (M[1][0] - O[0]) * (Y[0][2] - O[2]) - (M[1][2] - O[2]) * (Y[0][0] - O[0]) > 0;
    const koy = (a, b, d, A, B, C) => { if (ters) { [b, d] = [d, b]; [B, C] = [C, B]; } t.ucgen(a, b, d); dizin.ucgen(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]); };
    for (let i = 0; i < N; i++) { koy(o, mn[i + 1], mn[i], O, M[i + 1], M[i]); koy(mn[i], yn[i + 1], yn[i], M[i], Y[i + 1], Y[i]); koy(mn[i], mn[i + 1], yn[i + 1], M[i], M[i + 1], Y[i + 1]); }
  };
  // dolgu evin, bahçe duvarının, ağacın, direğin altına girmez: engele değmeyecek kadar küçülür, sığmıyorsa hiç çizilmez
  const E = koseler.length ? zemin.agizEngel : null; if (E) {
    const G = new Map(), H = 8; for (const q of koseler) { const u = Math.hypot(q.dx + q.ex, q.dz + q.ez); q.bx = (q.dx + q.ex) / u; q.bz = (q.dz + q.ez) / u; q.sn = Math.sin(q.te / 2); q.tn = Math.tan(q.te / 2); for (let i = Math.floor((q.cx - 7.5) / H); i <= Math.floor((q.cx + 7.5) / H); i++) for (let j = Math.floor((q.cz - 7.5) / H); j <= Math.floor((q.cz + 7.5) / H); j++) { const a = i * 65536 + j, l = G.get(a); if (l) l.push(q); else G.set(a, [q]); } }
    const nokta = (x, z, pay) => { const l = G.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l) for (const q of l) { const px = x - q.cx, pz = z - q.cz; if (px * q.nx + pz * q.nz < 0 || px * q.mx + pz * q.mz < 0) continue; const a = px * q.dx + pz * q.dz, b = px * q.ex + pz * q.ez; while (q.T > 0 && a < q.T + pay && b < q.T + pay) { const R = q.T * q.tn, m = R / q.sn; if (Math.hypot(px - q.bx * m, pz - q.bz * m) < R - pay) break; q.T -= 0.5; } } };
    const cizgi = (p, kapali, pay) => { const n = p.length; for (let i = 0; i < n; i += 2) { const x = p[i], z = p[i + 1]; nokta(x, z, pay); if (i + 2 >= n && !kapali) break; const j = (i + 2) % n, dx = p[j] - x, dz = p[j + 1] - z, k = Math.floor(Math.hypot(dx, dz) / 2.5); for (let u = 1; u <= k; u++) nokta(x + (dx * u) / (k + 1), z + (dz * u) / (k + 1), pay); } };
    for (const b of E.binalar ?? []) cizgi(b.p, true, 0.4); yield NEFES; for (const p of E.mahalleDuvar ?? []) cizgi(p.p ?? p, false, 0.35); yield NEFES; for (const a of E.mahalleAgac ?? []) nokta(a[0], a[1], 0.4); for (const a of E.yolDirek ?? []) nokta(a[0], a[1], 0.4); for (const a of E.agizDirek ?? []) nokta(a[0], a[1], 1.2); yield NEFES;
  }
  for (const k of koseler) if (k.T >= 1.2) koseCiz(k); if (koseler.length) yield NEFES;
  // köşe yuvarlağı (yolların ortak ucu): bütün yolların altında kalır, yalnız açıkta kalan kaması çizilir
  const yuvarlak = (t, O, P, c, turu, r) => { for (let k = 0; k < 12; k++) { const U = [O, P[(k + 1) % 12], P[k]].map((q, i) => [...q, i ? r : r * 0.3, 0]), S = D.kes([U[0][0], U[0][2], U[1][0], U[1][2], U[2][0], U[2][2]], -1); parcaKoy(t, S ?? { parca: [[U[0][0], U[0][2], U[1][0], U[1][2], U[2][0], U[2][2]]], ustun: [] }, U, c, turu, r); } };
  if (RN) { const rY = new Map(L.map((r) => [r.y, r])); yuvarlak.renk = (y, son) => { const r = rY.get(y); return r ? kesitRenk(r.k0 + (son ? r.n - 1 : 0)) : null; }; }
  return yuvarlak;
}
// geometrik çizgi (yol gölgelendiricisi olmayan üsluplar): orta kesikli şerit ve kenar çizgileri
function seritCizgi(t, A, B, k, gen, kesikCizgi, kenarCizgi) {
  if (kesikCizgi && k % 3 === 0) { // orta şerit: 3 m çizgi, 6 m boşluk
    const w = 0.09, yAo = (A.yl + A.yr) / 2 + 0.06, yBo = (B.yl + B.yr) / 2 + 0.06;
    const a1 = t.nokta(A.x - A.tz * w, yAo, A.z + A.tx * w, PALET.cizgi), a2 = t.nokta(A.x + A.tz * w, yAo, A.z - A.tx * w, PALET.cizgi);
    const b1 = t.nokta(B.x - B.tz * w, yBo, B.z + B.tx * w, PALET.cizgi), b2 = t.nokta(B.x + B.tz * w, yBo, B.z - B.tx * w, PALET.cizgi);
    t.ucgen(a1, b1, a2); t.ucgen(a2, b1, b2);
  }
  if (kenarCizgi) for (const yan of [1, -1]) { // sürekli kenar çizgisi, kenardan 0,35 m içeride
    const d = (gen / 2 - 0.35) * yan, w = 0.07;
    const y = (Q, dd) => (Q.yl + Q.yr) / 2 + ((Q.yl - Q.yr) * dd) / gen + 0.06;
    const P = (Q, dd) => t.nokta(Q.x - Q.tz * dd, y(Q, dd), Q.z + Q.tx * dd, PALET.cizgi);
    const a1 = P(A, d + w), a2 = P(A, d - w), b1 = P(B, d + w), b2 = P(B, d - w);
    t.ucgen(a1, b1, a2); t.ucgen(a2, b1, b2);
  }
}

export const yollarOlustur = (...a) => sonunaDek(yollarUret(...a));
function* yollarUret(yollar, dereler, zemin) {
  // telefonda yol parçaları 1 km (bilgisayarda 256 m): kare başına ~110 yol çizimi ~15'e iner. Telefonu yoran üçgen değil
  // çizim sayısı; büyük parçada görünmeyeni ayıklamak kabalaşır ama yol üçgeni ucuz. Görüntü aynı (aynı geometri, az parça).
  const YP = AYAR.mobil ? 1024 : PARCA;
  const par = new Parcalar(YP), dizin = new YolYuzeyDizini();
  // polygonOffset yalnız sabit (units): eğime bağlı (factor) kaydırma alçak açıda yolu tekerin önüne çekip lastiğin altını örtüyordu;
  // yol araziden 0,36–0,5 m yukarıda, kavşaktaki üst üste yollar 4–8 cm ayrık: sabit küçük kaydırma yeter
  const m = malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
  // gerçekçi yol gölgelendiricisi varsa (yol-malzeme.js): yol niteliği, çizgiler gölgelendiricide (geometrik çizgi yok)
  // (hepsi aynı biriktiricide: parça başına tek ağ; dere, taş ve yaya yolu tür 0 = eski görünüş)
  const yeni = !!m.userData?.yolCizgiGolgelendirici, ypar = yeni ? new YolParcalar(YP) : par;
  const suRenk = AYAR.yerRengi ? new THREE.Color('#757a5a') : PALET.su; // Doğubayazıt'ta yol boyunun "deresi" uyduda otlu, çoğu kuru hendek: mavi su değil
  for (const d of dereler) if (!d.oyuk) serit(ypar, zemin, yenidenOrnekle(d.p, 4), d.g, suRenk, 0.3, false, false, false, null, yeni ? { tur: 0, s0: 0 } : null);
  // bölünmüş yolun kolu: şehirlerarası yolun kasaba kutusuna giren kısmı köy tarafındaki gibi çizgili (iki şerit + banket); caddeyi, refüjlü yolu kendi modülü çizer
  const tekTur = (y) => y.yt ?? (!y.ty ? kasabaYolTur(y.s, y.g) : y.s === 'ana' && y.g >= 8 && !y.cadde && !y.ortaRefuj && !y.k ? YOL_TUR.bolunmus : YOL_TUR.asfalt);
  const isler = [], kopruUcu = new Map(); // köprü uçlarının kotu
  for (const [no, y] of yollar.entries()) {
    if (!y.k && y.s !== 'yaya') { isler.push({ y, no, c: y.s === 'toprak' ? kasabaToprak(PALET.yol.toprak) : PALET.yol[y.s], tur: tekTur(y), s0: Math.floor(karistir(y.p[0], y.p[1], 17) * 900), cizgi: !y.ty && (y.s === 'ana' || y.s === 'ara'), kenarCizgi: y.s === 'ana' && y.g >= 7 }); continue; }
    dizin.yol = no; const pts = yenidenOrnekle(y.p, 3);
    const yb = yeni ? { tur: tekTur(y), s0: Math.floor(karistir(y.p[0], y.p[1], 17) * 900) } : null;
    const K = serit(ypar, zemin, pts, y.g, y.s === 'toprak' ? kasabaToprak(PALET.yol.toprak) : PALET.yol[y.s], YOL_PAY[y.s], !!y.k, !yb && !y.ty && (y.s === 'ana' || y.s === 'ara'), !yb && y.s === 'ana' && y.g >= 7, y.k ? null : dizin, yb);
    if (y.k) {
      const n = K.map((k) => ({ x: k.x, z: k.z, y: (k.yl + k.yr) / 2 }));
      for (const v of [n[0], n[n.length - 1]]) kopruUcu.set(Math.round(v.x * 2) + ',' + Math.round(v.z * 2), v.y);
      const xs = n.map((v) => v.x), zs = n.map((v) => v.z), m = y.g;
      zemin.kopruler.push({ n, yg: y.g / 2 + 0.8, x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, z0: Math.min(...zs) - m, z1: Math.max(...zs) + m });
    }
  }
  yield NEFES;
  const yuvarlak = yield* kavsakliSeritler(ypar, zemin, isler, dizin, yeni, kopruUcu); dizin.yol = -1;
  // uç uca eklenen iki yolun dış köşesinde kaplama açık kalıyordu (dönüş açısı kadar kama): ortak uca yarım genişlikte yuvarlak kaplama
  const ucl = new Map(); for (const y of yollar) if (!y.k && y.s !== 'yaya') for (const i of [0, y.p.length - 2]) { const a = Math.round(y.p[i] * 2) + ',' + Math.round(y.p[i + 1] * 2); (ucl.get(a) ?? ucl.set(a, []).get(a)).push([y, y.p[i], y.p[i + 1], Math.atan2(y.p[i ? i - 1 : 3] - y.p[i + 1], y.p[i ? i - 2 : 2] - y.p[i])]); }
  for (const L of ucl.values()) {
    if (L.length < 2 || (L.length === 2 && Math.cos(L[0][3] - L[1][3]) < -0.99998)) continue; // tek uç ya da dümdüz devam (yarım dereceden az; 6 derecede kama yolun kenarında 40 cm'yi buluyordu)
    const [y, x, z] = L.reduce((a, b) => (b[0].g < a[0].g ? b : a)), r = y.g / 2, pay = YOL_PAY[y.s] - 0.01, ucta = !(x === y.p[0] && z === y.p[1]), c = yeni && y.ton ? yuvarlak?.renk?.(y, ucta) ?? tonRenk(y.ton, ucta ? 1e6 : 0, {}) : y.s === 'toprak' ? kasabaToprak(PALET.yol.toprak) : PALET.yol[y.s], t = ypar.al(x, z), tur = tekTur(y);
    const P = Array.from({ length: 12 }, (_, k) => { const px = x + Math.cos((k * Math.PI) / 6) * r, pz = z + Math.sin((k * Math.PI) / 6) * r; return [px, zemin.y(px, pz) + pay, pz]; }), O = [x, zemin.y(x, z) + pay, z];
    yuvarlak(t, O, P, c, tur, r); // ortası 0,3 r: orta ve kenar çizgisine denk gelmesin
  }
  yield NEFES;
  zemin.yolYuzey = dizin.bitir(); // zemin.yuzeyY: çizilen yolun tam yüksekliği (köprüler kopruY ile ayrı)
  yield NEFES;
  return ypar.meshler(m, { receiveShadow: true });
}

// ---------- binalar ----------
const KAT = 3.0, BOLME = 3.2; // bir kat 3 m, bir pencere aralığı 3,2 m

// Hücre dizini: KU = [a0, a1, c0, c1, …] (kayıt başına hücre aralığı). Döner: hucre(a, c) → sıra (yoksa −1); o hücrenin kayıtları dz[bas[h] … bas[h + 1]), ekleme sırasıyla.
function hucreDizini(KU) {
  let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
  for (let i = 0; i < KU.length; i += 4) { if (KU[i] < a0) a0 = KU[i]; if (KU[i + 1] > a1) a1 = KU[i + 1]; if (KU[i + 2] < c0) c0 = KU[i + 2]; if (KU[i + 3] > c1) c1 = KU[i + 3]; }
  const na = KU.length ? a1 - a0 + 1 : 0, nc = KU.length ? c1 - c0 + 1 : 0, bas = new Int32Array(na * nc + 1);
  for (let i = 0; i < KU.length; i += 4) for (let a = KU[i] - a0; a <= KU[i + 1] - a0; a++) for (let c = KU[i + 2] - c0; c <= KU[i + 3] - c0; c++) bas[a * nc + c + 1]++;
  for (let h = 0; h < na * nc; h++) bas[h + 1] += bas[h];
  const yaz = bas.slice(0, na * nc), dz = new Int32Array(bas[na * nc]);
  for (let i = 0; i < KU.length; i += 4) for (let a = KU[i] - a0; a <= KU[i + 1] - a0; a++) for (let c = KU[i + 2] - c0; c <= KU[i + 3] - c0; c++) dz[yaz[a * nc + c]++] = i / 4;
  return { hucre: (a, c) => (a >= a0 && a <= a1 && c >= c0 && c <= c1 ? (a - a0) * nc + (c - c0) : -1), bas, dz };
}
// "En yakın yol kenarı ne kadar uzakta?" (m; yol içinde negatif). Dükkân/balkon cephesi ve yaya alanı için.
export function yolDizini(yollar) {
  // hücre başına parça listesi tek düz dizide (hucreDizini), parçaların sayıları tek düz dizide: binaların yola bakan cephesi, sokak donatısı ve teker on binlerce kez sorar
  const H = 24, S = [], KU = [];
  for (const y of yollar) for (let i = 2; i < y.p.length; i += 2) {
    const s = { ax: y.p[i - 2], az: y.p[i - 1], bx: y.p[i], bz: y.p[i + 1], g: y.g, sinif: y.s, ty: DOGU ? y.ty && !y.dolgu : y.cadde, ad: y.ad, k: y.k, kampus: y.kampus, duz: y.duz, etek: y.etek, uc: (i === 2 ? 1 : 0) | (i >= y.p.length - 2 ? 2 : 0) }, pay = y.g / 2 + 8; S.push(s);
    KU.push(Math.floor((Math.min(s.ax, s.bx) - pay) / H), Math.floor((Math.max(s.ax, s.bx) + pay) / H), Math.floor((Math.min(s.az, s.bz) - pay) / H), Math.floor((Math.max(s.az, s.bz) + pay) / H));
  }
  const F = new Float64Array(S.length * 6), { hucre, bas, dz } = hucreDizini(KU);
  S.forEach((s, k) => { const o = k * 6, ex = s.bx - s.ax, ez = s.bz - s.az; F[o] = s.ax; F[o + 1] = s.az; F[o + 2] = ex; F[o + 3] = ez; F[o + 4] = ex * ex + ez * ez || 1; F[o + 5] = s.g / 2; });
  const mesafe = (x, z, filtre = null) => {
    let en = Infinity; const h = hucre(Math.floor(x / H), Math.floor(z / H)); if (h < 0) return en;
    for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
      const o = dz[q] * 6, ax = F[o], az = F[o + 1], ex = F[o + 2], ez = F[o + 3], t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / F[o + 4])), dx = ax + ex * t - x, dzz = az + ez * t - z, r = en + F[o + 5];
      if (r <= 0 || dx * dx + dzz * dzz > r * r * 1.000001) continue; // şimdiki en yakından uzak: kök hesabı ve süzgeç gereksiz (sonuç aynı)
      if (filtre && !filtre(S[dz[q]])) continue;
      en = Math.min(en, Math.hypot(dx, dzz) - F[o + 5]);
    }
    return en;
  };
  const uzerinde = (x, z) => {
    let en = 0, sinif = null; const h = hucre(Math.floor(x / H), Math.floor(z / H)); if (h < 0) return sinif;
    for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
      const o = dz[q] * 6, ax = F[o], az = F[o + 1], ex = F[o + 2], ez = F[o + 3], t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / F[o + 4])), dx = ax + ex * t - x, dzz = az + ez * t - z, r = F[o + 5];
      if (dx * dx + dzz * dzz > r * r * 1.000001) continue;
      const d = Math.hypot(dx, dzz) - r;
      if (d < en) { en = d; sinif = S[dz[q]].sinif; }
    }
    return sinif;
  };
  // şeridin kendisi: mesafe'den farkı, yolun iki ucunda yuvarlak pay yok (çizilen kaplama uçta düz biter). Kaldırım eklenen yolun ucunda 2–3 m eksik kalıyordu
  const seritte = (x, z, pay = 0) => {
    const h = hucre(Math.floor(x / H), Math.floor(z / H)); if (h < 0) return false;
    for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
      const o = dz[q] * 6, ax = F[o], az = F[o + 1], ex = F[o + 2], ez = F[o + 3], u = ((x - ax) * ex + (z - az) * ez) / F[o + 4], uc = S[dz[q]].uc; if ((u < 0 && uc & 1) || (u > 1 && uc & 2)) continue;
      const t = Math.min(1, Math.max(0, u)), dx = ax + ex * t - x, dzz = az + ez * t - z, r = F[o + 5] + pay; if (dx * dx + dzz * dzz < r * r) return true;
    }
    return false;
  };
  // araca kapalı yer. Adı olan çarşı caddesi boydan boya kapalıdır (kesişen sokaklar da); ucundan taşan yuvarlak pay ve adsız yürüme yolları ise araba yolunu kapatmaz
  const arabaYolu = (s) => s.sinif !== 'yaya';
  const yaya = (x, z) => {
    let belki = false; const h = hucre(Math.floor(x / H), Math.floor(z / H)); if (h < 0) return belki;
    for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
      const s = S[dz[q]]; if (s.sinif !== 'yaya') continue;
      const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, u = ((x - s.ax) * ex + (z - s.az) * ez) / L2, t = Math.min(1, Math.max(0, u));
      if (Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) >= s.g / 2) continue;
      if (s.ad && !(u < 0 && s.uc & 1) && !(u > 1 && s.uc & 2)) return true;
      belki = true;
    }
    return belki && mesafe(x, z, arabaYolu) >= 0;
  };
  return { mesafe, uzerinde, seritte, yaya };
}

export function binaDizini(binalar) { // "bu nokta bir binanın içinde mi?" + en yakın kenar / kamera ışın kesişimi
  const H = 32, isaret = binalar.map((b) => (alan(b.p) > 0 ? -1 : 1)), KU = [], kutu = new Float64Array(binalar.length * 4), damga = new Int32Array(binalar.length); let tur = 0; // damga: bu sorguda bakıldı mı
  binalar.forEach((b, k) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); }
    if (Number.isFinite(x0)) KU.push(Math.floor(x0 / H), Math.floor(x1 / H), Math.floor(z0 / H), Math.floor(z1 / H)); else KU.push(0, -1, 0, -1); // tabansız: hiçbir hücrede yok
    kutu[k * 4] = x0 - 1e-6; kutu[k * 4 + 1] = x1 + 1e-6; kutu[k * 4 + 2] = z0 - 1e-6; kutu[k * 4 + 3] = z1 + 1e-6;
  });
  const { hucre, bas, dz } = hucreDizini(KU);
  const icindePoli = (x, z, p) => {
    let ic = false;
    for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
      const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
    }
    return ic;
  };
  return {
    icinde(x, z) {
      const h = hucre(Math.floor(x / H), Math.floor(z / H)); if (h < 0) return false;
      for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
        const k = dz[q], o = k * 4; if (x < kutu[o] || x > kutu[o + 1] || z < kutu[o + 2] || z > kutu[o + 3]) continue;
        if (icindePoli(x, z, binalar[k].p)) return true;
      }
      return false;
    },
    enYakinKenar(x, z, r = 6) {
      const gx = Math.floor(x / H), gz = Math.floor(z / H), s = Math.max(1, Math.ceil(r / H));
      const bu = ++tur;
      let en = null, enD2 = r * r;
      for (let dx = -s; dx <= s; dx++) for (let dy = -s; dy <= s; dy++) {
        const h = hucre(gx + dx, gz + dy); if (h < 0) continue;
        for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
          const k = dz[q]; if (damga[k] === bu) continue;
          damga[k] = bu;
          const p = binalar[k].p, n = p.length / 2, sgn = isaret[k];
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
            const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
            if (L2 < 1e-4) continue;
            const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
            const px = ax + ex * t, pz = az + ez * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
            if (d2 < enD2) {
              const L = Math.sqrt(L2);
              enD2 = d2;
              en = { mesafe: Math.sqrt(d2), nx: (-ez / L) * sgn, nz: (ex / L) * sgn, px, pz };
            }
          }
        }
      }
      return en;
    },
    // (ax,az) → (bx,bz) doğru parçasının ilk bina duvarına çarptığı t ∈ (0,1) değeri (kamera engel denetimi)
    kesisim(ax, az, bx, bz) {
      const x0 = Math.floor(Math.min(ax, bx) / H), x1 = Math.floor(Math.max(ax, bx) / H);
      const z0 = Math.floor(Math.min(az, bz) / H), z1 = Math.floor(Math.max(az, bz) / H);
      const rx = bx - ax, rz = bz - az, bu = ++tur;
      let enT = 1;
      for (let a = x0; a <= x1; a++) for (let c = z0; c <= z1; c++) {
        const h = hucre(a, c); if (h < 0) continue;
        for (let q = bas[h], son = bas[h + 1]; q < son; q++) {
          const k = dz[q]; if (damga[k] === bu) continue;
          damga[k] = bu;
          const p = binalar[k].p, n = p.length / 2;
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, cx = p[i * 2], cz = p[i * 2 + 1], sx = p[j * 2] - cx, sz = p[j * 2 + 1] - cz;
            const payda = rx * sz - rz * sx;
            if (Math.abs(payda) < 1e-6) continue;
            const t = ((cx - ax) * sz - (cz - az) * sx) / payda;
            const u = ((cx - ax) * rz - (cz - az) * rx) / payda;
            if (t > 0.02 && t < enT && u >= 0 && u <= 1) enT = t;
          }
        }
      }
      return enT < 1 ? enT : null;
    },
  };
}

// Halkalar: ilki dış (saat yönünde yapılır), sonrakiler avlu (ters yönde). Duvarlar dışa / avluya bakar.
function prizma(t, zemin, halkalar, yukseklik, duvarRengi, catiRengi, pencereli) {
  let yMin = Infinity, yMax = -Infinity;
  for (const p of halkalar) for (let i = 0; i < p.length; i += 2) { const y = zemin.y(p[i], p[i + 1]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
  const taban = yMin - 0.6, ust = yMax + yukseklik;
  halkalar = halkalar.map((p, k) => ((k === 0) === (alan(p) > 0) ? tersCevir(p) : p));
  for (const p of halkalar) {
    let cevre = 0;
    for (let i = 0, n = p.length / 2; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.2) continue;
      const pen = pencereli && L > 1.6;
      const ua = pen ? cevre / BOLME : 0.04, ub = pen ? (cevre + L) / BOLME : 0.04, vb = pen ? 0 : 0.5, vt = pen ? (ust - taban) / KAT : 0.5;
      const v0 = t.nokta(ax, taban, az, duvarRengi, ua, vb), v1 = t.nokta(bx, taban, bz, duvarRengi, ub, vb);
      const v2 = t.nokta(bx, ust, bz, duvarRengi, ub, vt), v3 = t.nokta(ax, ust, az, duvarRengi, ua, vt);
      t.ucgen(v0, v1, v2); t.ucgen(v0, v2, v3);
      cevre += L;
    }
  }
  const v2 = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push(new THREE.Vector2(p[i], p[i + 1])); return r; };
  const yuzler = THREE.ShapeUtils.triangulateShape(v2(halkalar[0]), halkalar.slice(1).map(v2));
  const bas = t.n;
  for (const p of halkalar) for (let i = 0; i < p.length; i += 2) t.nokta(p[i], ust, p[i + 1], catiRengi);
  for (const [a, b, c] of yuzler) {
    if (yukari(t.p, bas + a, bas + b, bas + c)) t.ucgen(bas + a, bas + b, bas + c);
    else t.ucgen(bas + a, bas + c, bas + b);
  }
}

// tanimlar: Map<id, tanım> (bina.js). ayri(tanım) true ise bina birleşik parçaya girmez, tek mesh olur (düzenleyici).
// Ayrıntılı bina geometrisi tembel üretilir: açılışta yalnız sade (duvar + çatı) hâl; kamera bir parçaya
// BINA_LOD + 200 m'den fazla yaklaşınca o parçanın pencereli/balkonlu hâli o an üretilir (açılış süresi yarıya iner).
// Ayrıntı bellekte birikmez: sık dokuda bir parça ~190 bin köşe (11 MB ekran kartında, 11 MB JS'te) tutar; şehirde gezdikçe telefonun
// belleği dolup sayfa kapanıyordu. Ekran kartına yüklenince JS kopyası bırakılır (oyunda okuyan yok), kamera uzaklaşınca ağ silinir,
// dönünce yeniden üretilir. Çizim bağlamı kaybolursa (iPhone arka plana atınca) hepsi silinir: JS kopyası yok, yeniden üretilmeli.
const _ayrintili = new Set(), _bosalt = function () { this.array = null; };
let _baglamDinle = false;
function ayrintiKoy(p, g) {
  if (!_baglamDinle) p.ayrinti.onBeforeRender = (r) => { p.ayrinti.onBeforeRender = () => {}; if (_baglamDinle || !r.domElement) return; _baglamDinle = true; r.domElement.addEventListener('webglcontextlost', () => { for (const q of [..._ayrintili]) ayrintiBirak(q); }); };
  const dg = p.delik ? cepheDelikAyir(g) : null; // korkuluk üçgenleri kendi ağına (köşe verisi ortak)
  if (_baglamDinle) { for (const a of Object.values(g.attributes)) a.onUpload(_bosalt); g.index.onUpload(_bosalt); dg?.index.onUpload(_bosalt); } // dinleyici kurulana dek (ilk parça) kopya durur
  p.ayrinti.geometry.dispose(); p.ayrinti.geometry = g; p.hazir = true; _ayrintili.add(p);
  if (p.delik) { p.delik.geometry.dispose(); p.delik.geometry = dg ?? new THREE.BufferGeometry(); p.delik.visible = !!dg; }
  const R = (AYAR.binaLod ?? BINA_LOD) + (AYAR.mobil ? 320 : 480), e = _kv; // üretim eşiği (binaLod + 200) + pay: sınırda gidip gelince yeniden üretilmesin
  for (const q of [..._ayrintili]) if (q !== p && q.getWorldPosition(_lv).distanceTo(e) > R) ayrintiBirak(q);
}
function ayrintiBirak(p) { if (p.delik) { p.delik.geometry.dispose(); p.delik.geometry = new THREE.BufferGeometry(); p.delik.visible = false; } p.ayrinti.geometry.dispose(); p.ayrinti.geometry = new THREE.BufferGeometry(); p.hazir = false; _ayrintili.delete(p); }
// Telefon: yakındaki bina parçasının önce yalnız derinliği çizilir; aynı parçada arkada kalan duvarların pahalı cephe hesabı atlanır
// (Redmi, Ağrı Caddesi: 58 → 46 ms, görüntü aynı). ?onderinlik=0 kapatır
const ON_DERINLIK = new URLSearchParams(globalThis.location?.search ?? '').get('onderinlik') !== '0', _onM = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 1 });
_onM.userData.outlineParameters = { visible: false };
class BinaParcasi extends THREE.LOD {
  constructor(tanimlar, zemin, malzeme, baglam, sade, merkez) {
    super();
    this.position.copy(merkez);
    this.tanimlar = tanimlar; this.zemin = zemin; this.baglam = baglam;
    const ayar = { castShadow: true, receiveShadow: true };
    this.ayrinti = Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), malzeme), ayar, { customDepthMaterial: cepheDerinlik() }); // korkuluk çubukları gölgede de
    // telefon: korkuluk çubukları ayrı ağ (bina-cephe.js cepheDelik); ayrıntının çocuğu, onunla görünür ve gizlenir
    this.delik = malzeme.userData?.deliksiz ? Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), cepheDelik(malzeme)), ayar, { customDepthMaterial: cepheDerinlik(), visible: false, name: 'bina_korkuluk' }) : null;
    if (this.delik) this.ayrinti.add(this.delik);
    if (AYAR.mobil && ON_DERINLIK && malzeme.userData?.deliksiz) { this.on = Object.assign(new THREE.Mesh(this.ayrinti.geometry, _onM), { name: 'bina_on_derinlik', renderOrder: -900, visible: false }); this.ayrinti.add(this.on); }
    this.addLevel(this.ayrinti, 0);
    this.addLevel(Object.assign(new THREE.Mesh(sade, malzeme), ayar), AYAR.binaLod ?? BINA_LOD);
    this.hazir = false;
  }
  update(kamera) {
    if (!this.hazir) {
      const d = kamera.getWorldPosition(_kv).distanceTo(this.getWorldPosition(_lv));
      const lod = AYAR.binaLod ?? BINA_LOD;
      if (AYAR.mobil) this.dilimliUret(d, lod);
      // çok yakınsa hemen; değilse karede en çok bir parça (takılma olmasın)
      else if (d < (AYAR.binaYakin ?? 160) || (d < lod + 200 && performance.now() - _sonUretim > 30)) { this.ayrintiUret(); _sonUretim = performance.now(); }
    }
    super.update(kamera);
    if (this.on) { // yalnız 60 m içindeki parça
      const g = this.ayrinti.geometry; if (this.on.geometry !== g) this.on.geometry = g;
      this.on.visible = this.hazir && !!g.boundingSphere && _lv.copy(g.boundingSphere.center).applyMatrix4(this.ayrinti.matrixWorld).distanceTo(_kv.setFromMatrixPosition(kamera.matrixWorld)) < g.boundingSphere.radius + 60;
    }
    // ayrıntı hazır değilken yakında da sade hâl görünür (boş ayrıntı seviyesine geçip bina kaybolmasın)
    if (!this.hazir && this.levels[0].object.visible) { this.levels[0].object.visible = false; this.levels[1].object.visible = true; }
  }
  // Telefon: ayrıntı üretimi karelere bölünür (iPhone'da bir parça tek seferde ~360 ms donduruyordu). Aynı anda tek parça
  // üretilir; sıradaki, bir önceki karede adaylar içinde kameraya en yakın olan. Bütçe kare başına toplam ~4 ms (AYAR.kare:
  // ornek.js her karede artırır): eskiden parça başına 4 ms'ydi, parça bitince aynı karede sıradaki de başlıyordu (iPhone'da
  // karede ~20 ms). Parçanın birleştirilmesi (geometri) bütçe kalmışsa yapılır, yoksa sonraki karede. Üretimdeki parça 0,5 sn
  // güncellenmezse (görünmez oldu) sıra başkasına geçer, yarım işi kendisinde kalır.
  dilimliUret(d, lod) {
    const simdi = performance.now(), kare = AYAR.kare ?? 0;
    if (simdi < (AYAR.arkaBekle ?? 0)) return; // Başla'dan hemen sonra (ornek.js): geçiş akıcı
    // bütçe borçlu: yeni karede 4 ms düşülür, aşan kısım sonraki karelere kalır (iPhone'da tek bina ya da parçanın birleştirilmesi
    // tek başına 4 ms'yi çok aşabiliyordu: karede ortalama 20 ms ölçüldü). Ortalama karede ~4 ms'yi geçmez.
    if (kare !== _uretimKare) { _uretimHarcanan = Math.max(0, _uretimHarcanan - 4 * Math.min(kare - _uretimKare, 30)); _uretimKare = kare; _secilen = _aday; _aday = null; _adayD = Infinity; }
    if (!this._u) {
      if (d > lod + 200 || (_uretimde && _uretimde !== this && simdi - _uretimZaman < 500)) return;
      if (d < _adayD) { _aday = this; _adayD = d; } // bu karenin adayları: en yakını sonraki karede başlar
      if (_secilen !== this || _uretimHarcanan >= 4) return;
      _secilen = null;
      this._u = { t: new BinaToplayici(), i: 0 };
    } else if (_uretimde && _uretimde !== this && simdi - _uretimZaman < 500) return;
    if (_uretimHarcanan >= 4) return;
    _uretimde = this; _uretimZaman = simdi;
    const u = this._u, L = this.tanimlar;
    while (u.i < L.length) { binaYap(L[u.i++], this.zemin, u.t, this.baglam); if (_uretimHarcanan + performance.now() - simdi > 4) break; }
    if (u.i >= L.length && _uretimHarcanan + performance.now() - simdi < 4) {
      const m = this.position, g = u.t.geometri([-m.x, -m.y, -m.z]); // = geometri() + translate(), bit bit aynı
      ayrintiKoy(this, g); this._u = null; _uretimde = null;
      AYAR.uretSay = (AYAR.uretSay ?? 0) + 1;
    }
    const gecen = performance.now() - simdi;
    _uretimHarcanan += gecen;
    AYAR.uretMs = (AYAR.uretMs ?? 0) + gecen; // telefon günlüğü (ornek.js 'is')
  }
  ayrintiUret() {
    const t0 = performance.now();
    const t = new BinaToplayici();
    for (const T of this.tanimlar) binaYap(T, this.zemin, t, this.baglam);
    const m = this.position, g = t.geometri([-m.x, -m.y, -m.z]); // = geometri() + translate(), bit bit aynı
    ayrintiKoy(this, g);
    AYAR.uretMs = (AYAR.uretMs ?? 0) + performance.now() - t0; AYAR.uretSay = (AYAR.uretSay ?? 0) + 1; // telefon günlüğü (ornek.js 'is')
  }
}
const _kv = new THREE.Vector3(), _lv = new THREE.Vector3();
let _sonUretim = 0, _uretimde = null, _uretimZaman = 0, _uretimKare = -1, _uretimHarcanan = 0, _aday = null, _adayD = Infinity, _secilen = null;

// Bina kümeleri (telefon): uzak binalar ~1 km'lik kümelerde tek çizim. Aynı kümeye düşen parçaların sade hâlleri tek ağda
// birleşir. Küme bir LOD'dur: yakında bugünkü gibi parça parça (her parça kendi LOD'uyla sade/ayrıntı seçer), uzakta birleşik
// tek ağ. Uzak eşik, kümedeki hiçbir parçanın ayrıntıya geçemeyeceği (ve ayrıntı üretmeyeceği) mesafe: görüntü aynıdır.
// binaKumeGrupla: parçaları kümelere ayırır (2+ parçalı kümeler); binaKumesiOlustur: bir kümeyi kurar (parçaları içine taşır).
export function binaKumeGrupla(parcalar, boyut = 1024) {
  const m = new Map();
  for (const p of parcalar) {
    if (!(p instanceof BinaParcasi) || !p.parent) continue;
    const k = Math.floor(p.position.x / boyut) + ',' + Math.floor(p.position.z / boyut);
    let L = m.get(k); if (!L) m.set(k, (L = [])); L.push(p);
  }
  return [...m.values()].filter((L) => L.length >= 2);
}
export function binaKumesiOlustur(liste) {
  let cx = 0, cy = 0, cz = 0;
  for (const p of liste) { cx += p.position.x; cy += p.position.y; cz += p.position.z; }
  cx /= liste.length; cy /= liste.length; cz /= liste.length;
  // birleşik sade ağ (öznitelikler bina.js Toplayici: position, normal, color, uv, kimi parçada aCep; olmayanda WebGL'in
  // kapalı öznitelik değeri (0, 0, 0, 1): tek başına çizilen parçayla birebir aynı gölgelendirici sonucu)
  const sadeler = liste.map((p) => p.levels[p.levels.length - 1].object);
  let nv = 0, ni = 0, cep = false;
  for (const s of sadeler) { const g = s.geometry; nv += g.attributes.position.count; ni += g.index.count; if (g.attributes.aCep) cep = true; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2);
  const A = cep ? new Float32Array(nv * 4) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v0 = 0, i0 = 0;
  liste.forEach((p, j) => {
    const g = sadeler[j].geometry, ga = g.attributes, n = ga.position.count, ox = p.position.x - cx, oy = p.position.y - cy, oz = p.position.z - cz;
    const pos = ga.position.array;
    for (let i = 0; i < n; i++) { P[(v0 + i) * 3] = pos[i * 3] + ox; P[(v0 + i) * 3 + 1] = pos[i * 3 + 1] + oy; P[(v0 + i) * 3 + 2] = pos[i * 3 + 2] + oz; }
    N.set(ga.normal.array, v0 * 3); C.set(ga.color.array, v0 * 3); U.set(ga.uv.array, v0 * 2);
    if (A && ga.aCep) A.set(ga.aCep.array, v0 * 4);
    else if (A) for (let i = 0; i < n; i++) A[(v0 + i) * 4 + 3] = 1;
    const idx = g.index.array;
    for (let k = 0; k < idx.length; k++) I[i0 + k] = idx[k] + v0;
    v0 += n; i0 += idx.length;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (A) g.setAttribute('aCep', new THREE.BufferAttribute(A, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  // parçaların sade hâli ikinci kopya tutmaz: aynı köşe verisinin kendi dizin aralığını çizer (köşeler küme merkezine göre)
  v0 = 0; i0 = 0;
  liste.forEach((p, j) => {
    const s = sadeler[j], e = s.geometry, y = new THREE.BufferGeometry(), dx = cx - p.position.x, dy = cy - p.position.y, dz = cz - p.position.z, ks = (e.boundingSphere ?? (e.computeBoundingSphere(), e.boundingSphere)).clone();
    for (const [ad, a] of Object.entries(g.attributes)) y.setAttribute(ad, a);
    y.setIndex(g.index); y.setDrawRange(i0, e.index.count); ks.center.x -= dx; ks.center.y -= dy; ks.center.z -= dz; y.boundingSphere = ks;
    i0 += e.index.count; e.dispose(); s.geometry = y; s.position.set(dx, dy, dz); s.updateMatrix();
  });
  const uzak = Object.assign(new THREE.Mesh(g, sadeler[0].material), { castShadow: true, receiveShadow: true, name: 'bina_kumesi_sade' });
  const yakin = new THREE.Group();
  yakin.position.set(-cx, -cy, -cz); // parçalar dünya konumlarıyla kalır
  let r = 0;
  // görünürlük artık kümenin işi: küme kurulurken oyuncu uzaktaysa parça gizlenmiş oluyordu (ornek.js uzakGizleGuncelle), küme içinde bir
  // daha açan olmadığından yaklaşınca binalar kayboluyordu
  for (const p of liste) { r = Math.max(r, Math.hypot(p.position.x - cx, p.position.z - cz)); p.parent?.remove(p); p.visible = true; yakin.add(p); }
  const lod = new THREE.LOD();
  lod.name = 'bina_kumesi';
  lod.position.set(cx, cy, cz);
  lod.addLevel(yakin, 0);
  lod.addLevel(uzak, r + (AYAR.binaLod ?? BINA_LOD) + 250); // > parça ayrıntı üretim eşiği (binaLod + 200)
  lod.userData.yaricap = r + PARCA * 0.75; // ornek.js uzak gizleme: kümenin en yakın kenarı
  return lod;
}

// tanimlar: Map<id, tanım> (bina.js). ayri(tanım) true ise bina birleşik parçaya girmez, tek mesh olur (düzenleyici).
// ertele: { x, z, r } verilirse merkezi bu noktaya r'den uzak parçaların (256 m) sade geometrisi açılışta kurulmaz;
// sonrakiParca(x, z) ilk kareden sonra en yakın bekleyen parçayı kurar (açılış kısalır, uzak binalar birkaç saniyede gelir).
export function binalarOlustur(tanimlar, zemin, malzeme, baglam, ayri = null, ertele = null) {
  const par = new Map(), tek = new Map(), tabelalar = [], bekleyen = new Map();
  const ayar = { castShadow: true, receiveShadow: true };
  for (const T of tanimlar.values()) {
    if (ayri?.(T)) {
      const { geometri, tabelalar: tb } = binaGeometrisi(T, zemin, baglam);
      const m = Object.assign(new THREE.Mesh(geometri, malzeme), ayar, { customDepthMaterial: cepheDerinlik() });
      m.userData.binaId = T.id;
      tek.set(T.id, m);
      for (const x of tb) tabelalar.push({ ...x, id: T.id });
      continue;
    }
    const p = T.taban;
    let cx = 0, cz = 0;
    for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; }
    const kx = Math.floor(cx / (p.length / 2) / PARCA), kz = Math.floor(cz / (p.length / 2) / PARCA), k = kx + ',' + kz;
    if (ertele && Math.hypot((kx + 0.5) * PARCA - ertele.x, (kz + 0.5) * PARCA - ertele.z) > ertele.r) {
      let b = bekleyen.get(k); if (!b) bekleyen.set(k, (b = { x: (kx + 0.5) * PARCA, z: (kz + 0.5) * PARCA, liste: [] })); b.liste.push(T);
      if ((T.dukkan && T.tabela) || T.levhali) for (const x of binaYap(T, zemin, new BinaToplayici(), baglam).tabelalar) tabelalar.push({ ...x, id: T.id });
      continue;
    }
    let t = par.get(k);
    if (!t) par.set(k, (t = { s: new BinaToplayici(), liste: [] }));
    t.liste.push(T);
    binaYap(T, zemin, t.s, baglam, { sade: true });
    // tabelası yazılı dükkânların tabela bilgisi açılışta gerekir (yalnız onlar için ayrıntılı üretim, atılır)
    if ((T.dukkan && T.tabela) || T.levhali) for (const x of binaYap(T, zemin, new BinaToplayici(), baglam).tabelalar) tabelalar.push({ ...x, id: T.id });
  }
  const parcaKur = (t) => {
    const gs = t.s.geometri(), m = gs.boundingSphere.center.clone();
    gs.translate(-m.x, -m.y, -m.z);
    return new BinaParcasi(t.liste, zemin, malzeme, baglam, gs, m);
  };
  const meshler = [...par.values()].filter((t) => t.s.n).map(parcaKur);
  const sonrakiParca = (x = ertele?.x ?? 0, z = ertele?.z ?? 0) => { // (x, z)'ye en yakın bekleyen parçayı kur
    let enK = null, enD = Infinity;
    for (const [k, b] of bekleyen) { const d = Math.hypot(b.x - x, b.z - z); if (d < enD) { enD = d; enK = k; } }
    if (enK === null) return null;
    const b = bekleyen.get(enK); bekleyen.delete(enK);
    const t = { s: new BinaToplayici(), liste: b.liste };
    for (const T of b.liste) binaYap(T, zemin, t.s, baglam, { sade: true });
    return t.s.n ? parcaKur(t) : sonrakiParca(x, z);
  };
  return { meshler, tek, tabelalar, sonrakiParca, kalan: () => bekleyen.size };
}

export function sarayOlustur(saray, zemin) {
  return sarayKur(saray, zemin, malzeme, PALET, { mobil: AYAR.mobil });
}

// ---------- ağaçlar (kavak) ----------
function kavakGeometrisi() {
  const govde = new THREE.CylinderGeometry(0.14, 0.2, 2, 5).translate(0, 1, 0).toNonIndexed();
  const tac = new THREE.IcosahedronGeometry(1, 0).scale(1.1, 3.2, 1.1).translate(0, 4.6, 0);
  const parcalar = [[govde, PALET.kavakGovde], [tac, PALET.kavakTac]];
  const P = [], N = [], C = [];
  for (const [g, c] of parcalar) {
    g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
export function agaclarOlustur(yollar, dereler, zemin, dizin, sinir = 7000, haric = null, merkez = null, yd = null) {
  const yerler = [];
  const diz = (p, adim, pay, olasilik, ikiYan, tohum, haricKutu = null) => {
    const pts = yenidenOrnekle(p, adim);
    for (let k = 1; k < pts.length - 1 && yerler.length < sinir; k++) {
      const [x, z] = pts[k], a = pts[k - 1], b = pts[k + 1];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      for (const yan of ikiYan ? [1, -1] : [k % 2 ? 1 : -1]) {
        if (karistir(x + yan, z, tohum) > olasilik) continue;
        const px = x - tz * pay * yan, pz = z + tx * pay * yan;
        if (!zemin.yakin.icinde(px, pz, 60) || dizin.icinde(px, pz)) continue;
        if (haricKutu && px >= haricKutu[0] && px <= haricKutu[2] && pz >= haricKutu[1] && pz <= haricKutu[3]) continue;
        yerler.push([px, pz, tohum === 8]);
      }
    }
  };
  for (const d of dereler) if (!d.k) diz(d.p, 7, d.g / 2 + 3, 0.35, true, 8); // k: dağdan inen köy deresi, kıyısı çıplak bozkır
  for (const y of yollar) if (y.s === 'sokak' || y.s === 'ara') diz(y.p, 13, y.g / 2 + 2.4, 0.42, false, 7, haric);
  // Bütün noktalar seçildikten sonra ayır ki sayı sınırı ve dağılım değişmesin.
  if (merkez && typeof document !== 'undefined') {
    let n = 0;
    for (const p of yerler) {
      if (merkez.olculu?.some((q) => icindeMi(p[0], p[1], q))) continue; // buranın ağaçları uydudan (sokak.js, mahalleAgac)
      if (!merkezdeMi(p, merkez.sinirlar, merkez.kutu)) { yerler[n++] = p; continue; }
      const [x, z] = p, r = karistir(x, z, 9), s = 0.75 + r * 0.6;
      merkez.liste.push({ x, y: zemin.y(x, z) - 0.08, z, yon: r * 6.28, tur: 0,
        en: 2.2 * s, boy: 7.8 * s * (0.9 + r * 0.3) });
    }
    yerler.length = n;
  }
  if (yd) { let n = 0; for (const p of yerler) if (yd.mesafe(p[0], p[1]) > 0.7) yerler[n++] = p; yerler.length = n; } // komşu yolun üstüne düşen ağaç dikilmez
  inceEngelEkle(zemin, { daire: yerler.map(([x, z]) => [x, z]) });
  const kart = koyAgacKur(yerler.map(([x, z, dere]) => { // dere boyunda söğüt de olur; yol boyu kavak
    const r = karistir(x, z, 9), s = 0.75 + r * 0.6, tur = dere && karistir(z, x, 12) < 0.35 ? 1 : 0;
    return { x, y: zemin.y(x, z) - 0.1, z, yon: r * 6.28, tur, boy: (tur ? 6.6 : 9.4) * s * (0.9 + r * 0.3) };
  }), { mobil: AYAR.mobil, zemin });
  if (kart) { kart.name = 'kir_agac'; kart.castShadow = false; return kart; } // çoğu şehir dışında: gölge geçişine girmesin
  // tarayıcısız denemeler: doku yüklenmez, basit kavak
  const m = new THREE.InstancedMesh(kavakGeometrisi(), malzeme('agac', { vertexColors: true, flatShading: true }), yerler.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  yerler.forEach(([x, z], i) => {
    const r = karistir(x, z, 9), s = 0.75 + r * 0.6;
    o.position.set(x, zemin.y(x, z) - 0.2, z); o.rotation.set(0, r * 6.28, 0); o.scale.set(s, s * (0.9 + r * 0.3), s); o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.setScalar(0.82 + karistir(z, x, 4) * 0.3));
  });
  m.castShadow = false; m.receiveShadow = true; // kavaklar çoğu şehir dışında: gölge geçişine girmesin (performans)
  m.computeBoundingSphere();
  return m;
}

// ---------- gök ----------
export function gokOlustur(ufuk) {
  const g = new THREE.SphereGeometry(150000, 32, 16), C = [], tepe = renk('#86aed0'), alt = renk('#d8d0bd'), c = new THREE.Color();
  for (let i = 0; i < g.attributes.position.count; i++) {
    const y = g.attributes.position.getY(i) / 150000;
    if (y >= 0) c.copy(ufuk).lerp(tepe, Math.pow(y, 0.55)); else c.copy(ufuk).lerp(alt, Math.min(1, -y * 4));
    C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

// ---------- yürünen yüzey ----------
// zemin.yuzeyY: arabanın, tekerin ve yayanın bastığı yükseklik. Kaldırımın ilk 1,8 m'si yola uzaklıktan bilinir (sokak.js: çarşı kutusu + 300 m, yaya/toprak
// dışı yolların iki yanı ve refüjlü caddeler; yoldan 0,15 m yüksek). Ötesi (duvara kadar döşenen dar aralık, geniş cadde kaldırımı, yaya çarşısının iki
// yanındaki şerit) sokak.js'in çizdiği üçgenlerden okunur: dosemeAl(sokak). Aynı kuralı burada ayrıca hesaplamak tutmuyordu: 60 cm gömülme ve havada kalma.
export function yuzeyKur(zemin, { sehir, kutu: kk = null, yd, saray = null, duzensizlik = () => 0 }) {
  const KP = 300, KALDIRIM = 1.8, PAY = 0.06, ustte = (d) => d >= 0 && d < KALDIRIM;
  const kutuda = (x, z) => !!kk && x >= kk[0] - KP && x <= kk[2] + KP && z >= kk[1] - KP && z <= kk[3] + KP;
  const tekYol = sehir.caddeler?.length ? (q) => !!q.ty : null, yayaYol = (q) => q.sinif === 'yaya', enGenis = 1.6 + Math.max(0, ...(sehir.caddeler ?? []).map((c) => c.kaldirim)); // tekYol: refüj ve geniş kaldırım (refuj.js)
  const tasitYolu = (q) => q.sinif !== 'yaya' && q.sinif !== 'toprak' && !q.k && !q.kampus && !q.duz; // köprünün (k), kampüs yolunun ve kaldırımsız ara sokağın (duz) kaldırımı çizilmez (sokak.js): yanında görünmez basamak kalmasın
  // kaldırımsız yolun çakıl eteği (sokak-etek.js; yalnız Doğubayazıt'ta y.etek işaretli yol var)
  const kaldirimVar = (x, z, y, yan, s) => (kutuda(x, z) && ustte(yd.mesafe(x, z, tasitYolu))) || !!y?.kal?.some((k) => k.yan === yan && s > k.s0 + 3 && s < k.s1 - 3); // dar kaldırımın ucunda etek 3 m altına girer
  const etek = (zemin.etek = YENI ? sokakEtekKur(sehir, zemin, { yd, kaldirimda: kaldirimVar, bos: (x, z) => ilceBos(x, z) || (DOGU && (cevreBos(x, z) || stadyumBos(x, z) || geziBos(x, z))), toprakRenk: kasabaToprak(PALET.yol.toprak).toArray() }) : null);
  const DUZ = 2.6, duzYol = (q) => !!q.duz, duzYani = (x, z, d = DUZ) => !!etek && yd.mesafe(x, z, duzYol) < d; // kaldırımsız sokağa açılan ağızda basamak hesapla değil, çizilen döşemeyle bilinir
  // kutunun dışında (Ağrı Cd.'nin batısı) çizilen kaldırımın hepsi dosemede: yola yakınlık yalnız refüjün üstünde sayılır; refüjün burnundan ötede, kolların arası topraktır
  const eksenler = etek ? (sehir.caddeler ?? []).map((c) => [c.eksen, c.refuj / 2 + 0.1]) : [], refujde = (x, z) => eksenler.some(([E, r]) => { for (let i = 2; i < E.length; i += 2) { const ax = E[i - 2], az = E[i - 1], ex = E[i] - ax, ez = E[i + 1] - az, l2 = ex * ex + ez * ez || 1, u = ((x - ax) * ex + (z - az) * ez) / l2; if ((u < 0 && i === 2) || (u > 1 && i === E.length - 2)) continue; const t = Math.min(1, Math.max(0, u)); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < r) return true; } return false; });
  let doseme = null;
  zemin.yuzeyY = (x, z) => {
    const sy = saray?.userData?.yuzeyY?.(x, z);
    if (sy !== null && sy !== undefined) return sy;
    const k = zemin.kopruY(x, z);
    if (k !== null) return k;
    const yy = zemin.yolYuzey?.y(x, z); // çizilen yol üçgenleri (kavşakta üstteki yol)
    if (yy !== null && yy !== undefined) return yy + duzensizlik(x, z);
    const s = yd.uzerinde(x, z);
    if (s) { const c = etek ? doseme?.y(x, z) ?? null : null; if (c !== null) return Math.min(c + PAY, Math.max(c - PAY, zemin.y(x, z) + YOL_UST + 0.15)); return zemin.y(x, z) + (YOL_PAY[s] ?? YOL_UST) + duzensizlik(x, z); } // c: eklenen yolun yuvarlak sayılan ucunda çizilmiş kaldırım
    const y = zemin.y(x, z), ic = kutuda(x, z);
    if (((tekYol && ustte(yd.mesafe(x, z, tekYol)) && (ic || !etek || refujde(x, z))) || (ic && ustte(yd.mesafe(x, z, tasitYolu)))) && !duzYani(x, z)) return y + YOL_UST + 0.15; // teker bordürü tırmanır, kaldırıma gömülmez
    const c = doseme?.y(x, z) ?? null;
    if (c === null || (!etek && !ic && ustte(yd.mesafe(x, z, tasitYolu)) && !(tekYol && yd.mesafe(x, z, tekYol) < enGenis))) return etek?.y(x, z, y) ?? y; // kutunun kenarını aşan son parça: ilk 1,8 m'de eskisi gibi arazi
    // kot ilk 1,8 m'dekiyle aynı (aralarında basamak olmasın), çizilenden en çok 6 cm ayrılır (yamaçta 4 m'lik döşeme araziyi izlemez)
    return Math.min(c + PAY, Math.max(c - PAY, yd.mesafe(x, z, yayaYol) < 2.4 ? y + YOL_PAY.yaya + 0.04 : y + YOL_UST + 0.15));
  };
  // yalnız ilk 1,8 m'nin dışına taşabilen üst yüzler saklanır (telefon belleği): eni 1,8 m olmayan her yüz ve köşesi ya da ortası yoldan 1,8 m'den uzak olanlar
  const dosemeAl = (sokak) => {
    const D = new YolYuzeyDizini(8), disari = (x, z) => { const m = yd.mesafe(x, z, tasitYolu); return m > KALDIRIM + 0.003 || (!!etek && (m < -0.02 || !kutuda(x, z) || duzYani(x, z, DUZ + 4))); }, olagan = (P, a, b) => Math.abs(Math.hypot(P[a] - P[b], P[a + 2] - P[b + 2]) - KALDIRIM) < 0.003;
    for (const ad of ['yaya_doseme', 'kaldirim_yaya']) sokak.getObjectByName(ad)?.traverse((m) => {
      if (!m.isMesh) return; const P = m.geometry.attributes.position.array, I = m.geometry.index.array, r = m.geometry.drawRange, son = Math.min(I.length, r.start + r.count);
      for (let i = r.start; i < son; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.abs((P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2])) < 1e-3) continue; // dik yüz (bordür)
        if (!(olagan(P, a, b) || olagan(P, b, c) || olagan(P, c, a)) || disari(P[c], P[c + 2]) || disari(P[b], P[b + 2]) || disari((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3)) D.ucgen(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]);
      }
    });
    doseme = D.bitir(); return doseme.n;
  };
  return { dosemeAl };
}

// ---------- hepsini kur ----------
// Senkron kurulum (düzenleyici, Node denemeleri): arazi hesapları burada, sırayla.
export function dunyaKur(...a) {
  const g = dunyaUret(...a); let r = g.next(), sonuc = null;
  while (!r.done) { if (r.value.nefes) r = g.next(); else if (r.value.baslat) { sonuc = r.value.baslat.map(araziHesap); r = g.next(); } else r = g.next(sonuc); }
  return r.value;
}
// Oyun: arazi hesapları (kasaba, kaba arazi, ek araziler, dağın uzak görünümü) Web Worker'da, ana iş parçacığı bu arada yolları,
// binaları ve sokak donatısını kurar; sonuçlar gelince yalnız renk ve ağ kurulur. Sonuç senkron kurulumla bit bit aynı.
// Nefes: kurulum 300 ms'yi geçtikçe ilk { nefes } yerinde tarayıcıya sıra verilir (seçeneklerdeki ilerle(0..1) ile yükleniyor çubuğu
// yürür); telefonda 8 sn'lik tek parça donma kalmaz. nefes: true aynı bölümün içi, sayı bölümün başı (kurulumun kaçta kaçı bitti).
// Kare beklenmez (setTimeout 0): bekleyen çizim araya kendisi girer, ara başına birkaç ms gider.
const _nefes = { ms: 0, say: 0, enUzun: 0 }, NEFES_ARA = 300, BOLUM = [0.03, 0.24, 0.31, 0.37, 0.5, 0.6, 0.93, 1]; // BOLUM: dunyaUret'teki bölüm başları
export async function dunyaKurIsciyle(...a) {
  const g = dunyaUret(...a), ilerle = a[4]?.ilerle ?? (() => {}); let soz = null, son = performance.now(), oran = 0, r = g.next(); Object.assign(_nefes, { ms: 0, say: 0, enUzun: 0 });
  const bitti = () => { const t = performance.now(); _nefes.enUzun = Math.max(_nefes.enUzun, Math.round(t - son)); return t; };
  while (!r.done) {
    const v = r.value;
    if (v.nefes) {
      if (v.nefes !== true) oran = v.nefes;
      if (performance.now() - son > NEFES_ARA) { const t = bitti(); ilerle(oran); await new Promise((c) => setTimeout(c, 0)); son = performance.now(); _nefes.ms += son - t; _nefes.say++; oran += ((BOLUM.find((q) => q > oran) ?? 1) - oran) * 0.2; } // bölümün içinde çubuk azar azar yürür
      r = g.next();
    } else if (v.baslat) { soz = araziIsciyle(v.baslat); r = g.next(); } else { bitti(); const s = await soz; son = performance.now(); r = g.next(s); }
  }
  bitti(); return r.value;
}
// ortak gövde: { baslat: arazi işleri } verir (sonuç sonra { bekle } ile alınır)
function* dunyaUret(meta, yakinH, uzakH, sehir, { pencereDokusu = null, stil = null, ortu = null, duzen = null, ayri = null, bolgeler = null, ekler = null, yerler = null } = {}) {
  stiliUygula(stil);
  // kurulum süre ölçümü (konsola "dünya kurulum süreleri" yazar)
  const _sureler = {}; let _st = performance.now(), _sn = _nefes.ms; const _sure = (ad) => { const t = performance.now(); _sureler[ad] = Math.round(t - _st - (_nefes.ms - _sn)); _st = t; _sn = _nefes.ms; }; // nefes beklemeleri sayılmaz
  const yakin = new Izgara(meta.yakin, yakinH, ortu?.yakin ?? null), uzak = new Izgara(meta.uzak, uzakH, ortu?.uzak ?? null);
  // ek ayrıntılı araziler (meta.ekler; ör. dag: Ağrı Dağı 45 m). ekler = { dag: Float32Array } verilmezse atlanır
  const ekIzgaralar = Object.entries(meta.ekler ?? {}).filter(([k]) => ekler?.[k]).map(([k, b]) => Object.assign(new Izgara(b, ekler[k]), { ad: k }));
  // Sınır kuşağı: ayrıntılı ızgaraların kenardaki 400 m'sinde yükseklik kaba arazinin (200 m) yüzeyine yumuşakça birleşir ve hep
  // biraz üstünde kalır. Kaba arazi ayrıntılının 200 m içinden itibaren 30 m alçaltıldığı için kuşakta iki yüzey çakışıyordu:
  // kaba arazi aradan fışkırıyor (sırt altında gök deliği, vadide yabancı renkli tümsek). Veri değiştiği için fizik de aynı yüzeyde.
  {
    const KUSAK = 2 * uzak.dx;
    const harmanla = (iz) => { // ayrı işlev: üretecin (dunyaUret) gövdesinde kalan sıcak döngüyü tarayıcı geç eniyiliyor
      const { nx, nz, dx, dz, x0, z0, h } = iz;
      // kaba arazinin o noktada alçaldığı metre: içeride en az 30, vadi daha derinse köşenin çevresindeki dört hücrenin en alçak ince noktasının 1 m altı
      // (sabit 30 m'de derin vadide kaba arazi yolun ve evlerin üstünü örtüyordu). Aynı sayıyla araziHesap kaba ağı indirir (iz.inik). Kuşakta vadi
      // kabadan alçaksa ince arazi de bu kadar iner; yoksa 400 m boyunca kabada kalıp birden 15–40 m düşüyordu. Üstte kalma payı kenarda 6 cm, 20 m içeride 30 cm (koyler.js ustPay ile aynı; yol dikişte basamak yapmasın)
      const D = uzak.dx, i0 = Math.floor((x0 - uzak.x0) / D), j0 = Math.floor((z0 - uzak.z0) / D), n = Math.ceil((iz.x1 - uzak.x0) / D) - i0 + 2, m = Math.ceil((iz.z1 - uzak.z0) / D) - j0 + 2, enAlt = new Float32Array(n * m).fill(Infinity), v = new Float32Array(n * m);
      const px = dx / D * 0.999, pz = dz / D * 0.999; // hücre çizgisine bir adımdan yakın nokta iki hücreye de sayılır (ince üçgen çizgiyi aşar)
      for (let j = 0; j < nz; j++) {
        const fz = (z0 + j * dz - uzak.z0) / D - j0, b0 = Math.max(0, Math.floor(fz - pz)), b1 = Math.min(m - 1, Math.floor(fz + pz));
        for (let i = 0; i < nx; i++) {
          const fx = (x0 + i * dx - uzak.x0) / D - i0, a1 = Math.min(n - 1, Math.floor(fx + px)), y = h[j * nx + i];
          for (let a = Math.max(0, Math.floor(fx - px)); a <= a1; a++) for (let b = b0; b <= b1; b++) if (y < enAlt[b * n + a]) enAlt[b * n + a] = y;
        }
      }
      for (let j = 1; j < m; j++) for (let i = 1; i < n; i++) {
        const gi = i + i0, gj = j + j0, x = uzak.x0 + gi * D, z = uzak.z0 + gj * D; if (gi < 0 || gj < 0 || gi >= uzak.nx || gj >= uzak.nz || !(x >= x0 + D && x <= iz.x1 - D && z >= z0 + D && z <= iz.z1 - D)) continue;
        v[j * n + i] = Math.max(30, uzak.h[gj * uzak.nx + gi] - Math.min(enAlt[j * n + i], enAlt[j * n + i - 1], enAlt[(j - 1) * n + i], enAlt[(j - 1) * n + i - 1]) + 1);
      }
      iz.inik = { i0, j0, n, v };
      const inik = (i, j) => { const a = i - i0, b = j - j0; return a >= 0 && b >= 0 && a < n && b < m ? v[b * n + a] : 0; };
      const inis = (x, z) => {
        const fx = (x - uzak.x0) / uzak.dx, fz = (z - uzak.z0) / uzak.dz, i = Math.floor(fx), j = Math.floor(fz), p = fx - i, q = fz - j, a = inik(i, j), b = inik(i + 1, j), c = inik(i, j + 1), e = inik(i + 1, j + 1);
        return p + q <= 1 ? a + (b - a) * p + (c - a) * q : e + (c - e) * (1 - p) + (b - e) * (1 - q);
      };
      iz.inis = inis; // koyler.js: kasabanın altına giren köy karosu da bu kadar iner
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const d = Math.min(i * dx, j * dz, (nx - 1 - i) * dx, (nz - 1 - j) * dz);
        if (d >= KUSAK) continue;
        const k = j * nx + i, kaba = uzak.yukseklik(x0 + i * dx, z0 + j * dz) + 0.06 + 0.24 * Math.min(1, d / 20), t = d / KUSAK, y = t * t * (3 - 2 * t), f = h[k] - kaba;
        h[k] = kaba + (f >= 0 ? y * f : Math.max(y * f, -29 / 30 * inis(x0 + i * dx, z0 + j * dz)));
      }
    };
    for (const iz of [yakin, ...ekIzgaralar]) harmanla(iz);
  }
  // Tendürek (28 km ötede) burada yalnız 200 m aralıklı kaba ağıyla çizilir; ayrıntılı ağı yaklaşınca tendurek.js kurar. Yükseklik hep 40 m'lik ızgaradan
  const seyrekT = new Map(ekIzgaralar.filter((e) => e.ad === 'tendurek').map((e) => {
    const K = 5, nx = Math.floor((e.nx - 1) / K) + 1, nz = Math.floor((e.nz - 1) / K) + 1, h = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = e.h[j * K * e.nx + i * K];
    return [e, new Izgara({ x0: e.x0, z0: e.z0, dx: e.dx * K, dz: e.dz * K, nx, nz }, h)];
  }));
  const zemin = new Zemin(yakin, uzak, ekIzgaralar);
  const araziM = tarlaOrtuBagla(malzeme('arazi', { vertexColors: true, flatShading: true }));
  // Ağrı Dağı eteğinde şantiye: kazılabilir zemin (kazi.js). Kutu dağ ızgarasının hücre çizgilerine hizalı (4×4 hücre)
  const dagI = ekIzgaralar.find((e) => e.ad === 'dag');
  let kazi = null;
  if (dagI) {
    const hx = (v) => dagI.x0 + Math.round((v - dagI.x0) / dagI.dx) * dagI.dx, hz = (v) => dagI.z0 + Math.round((v - dagI.z0) / dagI.dz) * dagI.dz;
    const kutu = [hx(7900 - 90), hz(-13000 - 90), hx(7900 + 90), hz(-13000 + 90)];
    // çim örtüsü: çalışma alanı (makineler, ofis, döküm yeri) çıplak; dışa doğru lekeler hâlinde kuru ot ve kısa yeşil çim
    const kmx = (kutu[0] + kutu[2]) / 2, kmz = (kutu[1] + kutu[3]) / 2;
    const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const cimF = (x, z) => {
      const d1 = Math.hypot(x - kmx, z - kmz) - 45, d2 = Math.hypot(x - kmx - 44, z - kmz - 18) - 22; // santiye.js: merkez ve döküm alanı
      const leke = Math.sin(x * 0.061 + z * 0.023) * 0.5 + Math.sin(x * 0.019 - z * 0.057) * 0.5 + Math.sin(x * 0.21 + z * 0.17) * 0.25;
      return smo(0, 22, Math.min(d1, d2)) * smo(-0.35, 0.35, leke + 0.15);
    };
    kazi = new KaziAlani((x, z) => zemin.y(x, z), kutu, { adim: (kutu[2] - kutu[0]) / 240, malzeme: araziM, ad: 'Şantiye', cim: cimF, mobil: AYAR.mobil }); // 0,75 m
    const eskiY = zemin.y.bind(zemin);
    zemin.y = (x, z) => (kazi.icinde(x, z) ? kazi.y(x, z) : eskiY(x, z));
  }
  // İshak Paşa Sarayı bölgesinin ince arazisi (saray-arazi.js): kutu içinde zemin.y bu ağdan okunur, kasaba ağı altında 30 m alçalır
  const sarayA = SarayArazi.gecerli(sehir.sarayArazi) ? new SarayArazi(yakin, sehir.sarayArazi, { mobil: AYAR.mobil }) : null;
  if (sarayA) {
    const eskiY = zemin.y.bind(zemin);
    zemin.y = (x, z) => (sarayA.icinde(x, z) ? sarayA.y(x, z) : eskiY(x, z));
    zemin.sarayArazi = sarayA;
  }
  // Kasabanın içinden geçen derenin yatağı (kasaba-oyuk.js): kanal içinde yakin.yukseklik kendi üçgenlerinden okunur, ağda yeri delinir
  const oyuk = sehir.oyuk ? (zemin.oyuk = new KasabaOyuk(yakin, sehir.oyuk)) : null;
  _sure('kazi'); yield { nefes: 0.03 };
  // Meteor Çukuru: meteor ızgarasında çukurun üstü delik (hücre çizgilerine hizalı), yerine kenarı araziye oturan çukur ağı
  const metI = ekIzgaralar.find((e) => e.ad === 'meteor'), MT = DOGAL_NOKTALAR.meteor;
  const metDelik = metI ? [metI.x0 + Math.floor((MT.x - 29 - metI.x0) / metI.dx) * metI.dx, metI.z0 + Math.floor((MT.z - 29 - metI.z0) / metI.dz) * metI.dz,
    metI.x0 + Math.ceil((MT.x + 29 - metI.x0) / metI.dx) * metI.dx, metI.z0 + Math.ceil((MT.z + 29 - metI.z0) / metI.dz) * metI.dz] : null;
  if (metI) zemin.meteorCukurVar = true;
  let iz2 = null; // Ağrı Dağı uzak görünümü: yarım çözünürlük
  if (dagI) {
    const nx2 = Math.ceil(dagI.nx / 2), nz2 = Math.ceil(dagI.nz / 2), h2 = new Float32Array(nx2 * nz2);
    for (let j = 0; j < nz2; j++) for (let i = 0; i < nx2; i++) h2[j * nx2 + i] = dagI.h[Math.min(dagI.nz - 1, j * 2) * dagI.nx + Math.min(dagI.nx - 1, i * 2)];
    iz2 = { x0: dagI.x0, z0: dagI.z0, dx: dagI.dx * 2, dz: dagI.dz * 2, nx: nx2, nz: nz2, h: h2 };
  }
  // arazi ağlarının hesabı: senkron kurulumda hemen, oyunda işçide (sonuç aşağıda, sokak donatısından sonra alınır)
  yield { baslat: [
    araziIsi(yakin, { duvar: 40, alcalt: sarayA ? [{ x0: sarayA.x0 - 0.5, x1: sarayA.x1 + 0.5, z0: sarayA.z0 - 0.5, z1: sarayA.z1 + 0.5 }] : sehir.araziAlcalt ?? null }),
    araziIsi(uzak, { alcalt: [...(sarayA ? [{ x0: sarayA.x0 - 260, x1: sarayA.x1 + 260, z0: sarayA.z0 - 260, z1: sarayA.z1 + 260, dus: 130 }] : []), yakin, ...ekIzgaralar], etek: true }), // saray vadileri 200 m'lik kaba ağdan derin
    ...ekIzgaralar.map((e) => araziIsi(seyrekT.get(e) ?? e, { duvar: 40, ...(e === dagI && kazi ? { delik: [kazi.x0, kazi.z0, kazi.x1, kazi.z1] } : e === metI ? { delik: metDelik } : {}) })),
    ...(iz2 ? [araziIsi(iz2, { duvar: 40, ...(kazi ? { delik: [kazi.x0 - 90, kazi.z0 - 90, kazi.x1 + 90, kazi.z1 + 90] } : {}) })] : []),
  ] };
  _sure('arazi_baslat');
  sehirZeminKur(sehir.sehirZemin, { mobil: AYAR.mobil, sinif: sehir.zeminSinif, yollar: sehir.yollar }); // çizilmiş yapı adalarında çayır yerine toprak, otopark, bahçe
  _sure('sehir_zemin'); yield NEFES;
  const cizilen = sehir.yolDolgu ? [...sehir.yollar, ...sehir.yolDolgu] : sehir.yollar; // yolDolgu: refüjlü caddede refüjün kesildiği yerler (mahalle.js)
  zemin.kasabaKutu = bolgeler?.carsi?.kutu ?? null; zemin.agizEngel = YENI ? sehir : null; // yan yol ağzının köşe dolgusu: kaldırımlı köşede yok (kaldırım kendi köşesini çizer), evin ve duvarın altına girmez
  const yollar = yield* yollarUret(cizilen, sehir.dereler, zemin); // köprüleri zemine kaydeder: araçtan önce
  _sure('yollar'); yield { nefes: 0.24 };
  // çukur, yama, rögar, kasis, toprak yol izi (araç hisseder: yolAyrinti.duzensizlik)
  const yolAyrinti = yolAyrintiKur(sehir.yollar, zemin, malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }), { yolUst: YOL_UST, payi: YOL_PAY, toprakRenk: kasabaToprak(PALET.yol.toprak), kim: (x, z) => zemin.yolYuzey.kim(x, z), cizik: sehir.yolCizik,
    desen: (y, x, z) => { const k = y.yt && !y.kay ? yolIzi(y.p, x, z) : null; return k && { tur: y.yt, s: Math.floor(karistir(y.p[0], y.p[1], 17) * 900) + k.s }; } }); // s: yollarUret'teki s0 ile aynı başlangıç
  if (YENI) { const L = Uint8Array.from(cizilen, (y) => (y.yt ? y.yt >= 2 && y.yt !== YOL_TUR.tozlu : y.s === 'ana' || y.s === 'ara') ? 1 : 0); zemin.yolYuzey.kur = Uint8Array.from(zemin.yolYuzey.S.subarray(0, zemin.yolYuzey.n), (no) => L[no] ?? 0); } zemin.yolYuzey.S = null; // yalnız kurulumda gerekli
  _sure('yol_ayrinti'); yield { nefes: 0.31 };
  const yd = yolDizini(sehir.altAlan ? [...cizilen, ...sehir.altAlan] : cizilen);
  const saray = sehir.saray ? sarayOlustur(sehir.saray, zemin) : null;
  _sure('saray'); yield { nefes: 0.37 };
  zemin.yayaMi = yd.yaya;
  zemin.yolUstunde = yd.uzerinde;
  const kk = bolgeler?.carsi?.kutu, yuzey = yuzeyKur(zemin, { sehir, kutu: kk, yd, saray, duzensizlik: yolAyrinti.duzensizlik }); // yürünen ve sürülen yüzey: zemin.yuzeyY
  const baglam = { PALET, yolMesafe: (x, z) => yd.mesafe(x, z) };
  // bina tanımları: veriden tahmin + kullanıcının düzenlemeleri (veri/duzen/*.json)
  // yerler.js özel tarihi yapıları çiziyorsa (Eski Bayezıd Camii, Ahmed-i Hani Türbesi) kaba kutu çakışmasın
  const ozelTarihi = yerler?.length ? new Set(['o304043708', 'o361317175']) : null;
  const sil = new Set(duzen?.silinen ?? []), binaTanim = new Map(), ozelTabanlar = [];
  const tanimla = (b, i) => {
    const id = b.id ?? 'i' + i;
    if (b.ozel) { ozelTabanlar.push({ p: b.p }); return; } // kendi modülü çizer (avm.js); burada yalnız çarpışma dizinine girer
    if (sil.has(id) || ozelTarihi?.has(id) || b.p.length < 6 || (Math.abs(alan(b.p)) < 12 && (DOGU || !b.ek?.minare))) return; // çatılı caminin minare kaidesi 5–7 m²
    const ek = duzen?.binalar?.[id], v = varsayilanTanim({ ...b, id }, baglam);
    if (b.ek) Object.assign(v, b.ek); // mahalle.js: uydudan çizilen binanın kat, çatı, renk bilgisi
    binaTanim.set(id, ek ? { ...v, ...ek, id } : v);
  };
  for (let i = 0; i < sehir.binalar.length; i++) { tanimla(sehir.binalar[i], i); if (i % 500 === 499) yield NEFES; }
  // OSM'deki camiler ve kamu yapıları: noktayı içeren bina o türe döner (kullanıcı düzenlemesi her zaman önce gelir).
  // Bina yoksa ve çevre boşsa yerine kodla bir cami kurulur; böylece kasabanın siluetinde minareler gerçek yerlerinde olur.
  if (yerler?.length) {
    // binaların sınır kutuları bir kez hesaplanır (eskiden her yer için 11 bin binanın hepsi baştan; telefonda ~0,4 sn). Sıra
    // binaTanim sırası (ilk içeren döner); döngüde yeni cami eklenince kutular yenilenir.
    let kutular = null;
    const icindeki = (x, z) => {
      if (!kutular) { kutular = []; for (const T of binaTanim.values()) { const p = T.taban; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } kutular.push(T, x0, x1, z0, z1); } }
      for (let q = 0; q < kutular.length; q += 5) { const T = kutular[q], p = T.taban, x0 = kutular[q + 1], x1 = kutular[q + 2], z0 = kutular[q + 3], z1 = kutular[q + 4]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; let ic = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } if (ic) return T; } return null; };
    const RESMI = new Set(['hizmet:school', 'hizmet:townhall', 'hizmet:courthouse', 'hizmet:university', 'hizmet:hospital', 'hizmet:post_office']);
    let camiSayisi = 0;
    for (const y of yerler) {
      if (DOGU && Math.hypot(y.x, y.z) < 700) continue; // saray çevresi yerler.js'te ayrıca kuruluyor
      const cami = y.tur === 'hizmet:place_of_worship', resmi = RESMI.has(y.tur);
      if (!cami && !resmi) continue;
      const T = icindeki(y.x, y.z);
      if (T && (duzen?.binalar?.[T.id] || T.mahalle)) continue; // elle düzenlenmiş ya da mahalle çizimi (mahalle.js) binaya dokunma
      if (T) {
        if (cami) Object.assign(T, { tur: 'cami', kat: 1, katYuk: 7, kubbe: Math.min(16, Math.max(6, Math.sqrt(Math.abs(alan(T.taban))) * 0.55)), minare: Math.abs(alan(T.taban)) > 500 ? 2 : 1, minareYuk: 24, cati: 'duz', pencere: true, pEn: 1.1, pBoy: 2.4, pAlt: 1.3, pAralik: 3.2, dukkan: false, balkon: false, ad: y.ad || T.ad });
        else Object.assign(T, { tur: 'resmi', cati: 'kirma', catiRenk: '#a4493a', silme: true, dukkan: false, balkon: false, kat: Math.max(2, Math.min(4, T.kat)), ad: y.ad || T.ad });
        camiSayisi += cami;
      } else if (cami && yd.mesafe(y.x, y.z) > 6 && (DOGU ? !sehir.bazitCami?.some((c) => Math.hypot(c[0] - y.x, c[1] - y.z) < 15) /* bazit-cami.js çizdi */ : !ilceBos(y.x, y.z))) {
        const r = 7, id = 'c' + y.id;
        kutular = null; // yeni bina: kutular yenilensin
        binaTanim.set(id, { ...varsayilanTanim({ id, p: [y.x - r, y.z - r, y.x + r, y.z - r, y.x + r, y.z + r, y.x - r, y.z + r] }, baglam), tur: 'cami', kat: 1, katYuk: 7, kubbe: 9, minare: 1, minareYuk: 22, cati: 'duz', pencere: true, pEn: 1.1, pBoy: 2.4, pAlt: 1.3, pAralik: 3.2, ad: y.ad });
        camiSayisi++;
      }
    }
  }
  for (const [id, ek] of Object.entries(duzen?.binalar ?? {}))
    if (!binaTanim.has(id) && !sil.has(id) && ek?.taban?.length >= 6) binaTanim.set(id, { ...varsayilanTanim({ id, p: ek.taban, kat: ek.kat }, baglam), ...ek, id });
  const sarayDuvarlar = saray?.userData?.duvarlar?.length
    ? saray.userData.duvarlar
    : (sehir.saray?.dis?.length ? [{ p: sehir.saray.dis[0] }] : []);
  const ozelDuvarlar = yerler?.length
    ? yerler.filter((y) => (y.id === 'w304043708' || y.id === 'w361317175') && y.halka?.length).map((y) => ({ p: y.halka }))
    : [];
  yield NEFES;
  const dizin = binaDizini([
    ...[...binaTanim.values()].map((T) => ({ p: T.taban })),
    ...sarayDuvarlar,
    ...ozelDuvarlar,
    ...ozelTabanlar,
  ]);
  merkezCepheleri(binaTanim, sehir, duzen, kk, yd, dizin, zemin);
  yield NEFES;
  // bina malzemesinin dokusu: dükkân levha atlası (tarayıcıda); binaların geri kalanı atlasın beyaz şeridinden örnekler
  // + gerçekçi cephe (bina-cephe.js): sıva, kir, boyalı pencereler (oda içi, perde, gece ışıkları), saç çatı
  const binaM = cepheMalzemesi(malzeme('bina', { vertexColors: true, map: levhaAtlasi() }), { mobil: AYAR.mobil, deliksiz: AYAR.mobil && !ayri }); // ayri: düzenleyici binayı tek ağ kurar, korkuluğu ayırmaz
  // açılışta yalnız başlangıcın çevresindeki binalar (AYAR.binaErtele: oyun; fotoğraf ve düzenleyicide hepsi birden)
  const B = binalarOlustur(binaTanim, zemin, binaM, baglam, ayri, AYAR.binaErtele && meta.baslangic ? { x: meta.baslangic.x, z: meta.baslangic.z, r: AYAR.binaErtele } : null);
  _sure('binalar(tanım+sade)'); yield { nefes: 0.5 };
  const binalar = [...B.meshler, ...B.tek.values()];
  const yerlerGrup = DOGU ? yerlerKur(yerler, zemin, malzeme, PALET, { dizin, yd, saray, mobil: AYAR.mobil }) : null; // saray çevresinin yapıları ve kayalıkları
  _sure('yerler');
  const dagDonati = !DOGU ? new THREE.Group() : AYAR.dagErtele ? dagErtele(zemin, malzeme, PALET) : yield* dagUret(zemin, malzeme, PALET); // telefon oyunu: Ağrı Dağı'ndaki kamplar ve patika (başlangıçtan 15 km ötede) menüden sonra
  _sure('dag'); yield { nefes: 0.6 };
  const dizinBos = Object.assign(Object.create(dizin), { icinde: (x, z, ...r) => dizin.icinde(x, z, ...r) || (DOGU ? cevreBos(x, z) || stadyumBos(x, z) || geziBos(x, z) || !!sehir.darRefujBos?.(x, z) : ilceBos(x, z)) }); // saray meydanı, kafe terası, türbe bahçesi, stat ve kortlar, bölünmüş yolun refüjü: ağaç, kaya, ot yok
  const elektrik = elektrikKur(sehir.yollar, zemin, malzeme, { dizin, yd });
  yield NEFES;
  const kayalik = kayalikKur(yakin, zemin, malzeme, { dizin: dizinBos, yd, sinir: AYAR.mobil ? 1000 : 2800 });
  const N = DAG_NOKTALAR, dagKaya = dagI ? dagKayaAlaniKur(zemin, malzeme, { kutu: [dagI.x0, dagI.z0, dagI.x0 + (dagI.nx - 1) * dagI.dx, dagI.z0 + (dagI.nz - 1) * dagI.dz], noktalar: Object.values(N), rota: [N.eli, N.kamp1, N.kamp2, N.kayak, N.zirveYakin, N.zirve], yaricap: AYAR.mobil ? 90 : 200 }) : null; // Ağrı Dağı bazalt blokları
  const bitki = bitkiKur(yakin, zemin, malzeme, { dizin: dizinBos, yd, kazi, bos: [[DOGAL_NOKTALAR.meteor.x, DOGAL_NOKTALAR.meteor.z, 24]] }); // şantiyede bitki kazi.cim'e göre (kazınca kalkar)
  if (AYAR.bitkiOran < 1) bitki.oran(AYAR.bitkiOran); // telefonda bitki alanı küçük (kaliteye göre)
  yield NEFES;
  const sokak = yield* sokakUret(sehir, zemin, bolgeler, malzeme, PALET, dizin, binaTanim, yd, AYAR.mobil);
  yield NEFES;
  yuzey.dosemeAl(sokak);
  _sure('sokak'); yield { nefes: 0.93 };
  const carsiHaric = bolgeler?.carsi?.kutu ? [bolgeler.carsi.kutu[0] - 300, bolgeler.carsi.kutu[1] - 300, bolgeler.carsi.kutu[2] + 300, bolgeler.carsi.kutu[3] + 300] : null;
  const merkez = { sinirlar: sehir.mahalleSinirlari, kutu: kk, liste: [], olculu: sehir.agacOlculu };
  const agaclar = agaclarOlustur(sehir.yollar, sehir.dereler, zemin, dizinBos, AYAR.mobil ? 2500 : 7000, carsiHaric, merkez, yd);
  { let n = 0; for (const a of merkez.liste) if (yd.mesafe(a.x, a.z) > 0.7) merkez.liste[n++] = a; merkez.liste.length = n; }
  inceEngelEkle(zemin, { daire: merkez.liste.map((a) => [a.x, a.z]) });
  const kavaklar = koyAgacKur(merkez.liste, { mobil: AYAR.mobil, zemin });
  if (kavaklar) {
    kavaklar.name = 'merkez_kavak';
    kavaklar.castShadow = false;
    sokak.add(kavaklar);
  }
  _sure('agaclar');
  const hedef = { ...meta.hedef, y: zemin.y(meta.hedef.x, meta.hedef.z) };
  const isik = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 260, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true /* tek renk: sıra fark etmez */ }));
  isik.position.set(hedef.x, hedef.y + 130, hedef.z);
  // yaklaşınca söner (70 m'den 30 m'ye): uzaktan yön gösterir, hedefin önünde ekranı kaplamaz. Görünürlüğe dokunmaz (hikaye.js, berfin.js ve ornek.js onu kendileri kapatır)
  isik.onBeforeRender = (_r, _s, kamera) => { const m = kamera.matrixWorld.elements, t = Math.min(1, Math.max(0, (Math.hypot(m[12] - isik.position.x, m[14] - isik.position.z) - 30) / 40)); isik.material.opacity = 0.3 * t * t * (3 - 2 * t); isik.geometry.setDrawRange(0, t > 0 ? Infinity : 0); };
  const araba = arabaOlustur();
  const surus = new Surus(zemin, dizin, meta.baslangic);
  const araziSonuc = yield { bekle: true };
  _sure('arazi_bekle');
  yield NEFES;
  const yakinArazi = Object.assign(new THREE.Mesh(araziGeometri(yakin, araziSonuc[0]), araziM), { receiveShadow: true });
  yield NEFES;
  const uzakArazi = new THREE.Mesh(araziGeometri(uzak, araziSonuc[1]), araziM);
  const ekArazi = ekIzgaralar.map((e, n) => Object.assign(new THREE.Mesh(araziGeometri(seyrekT.get(e) ?? e, araziSonuc[2 + n]), araziM), { receiveShadow: true, name: 'arazi_' + e.ad, frustumCulled: !seyrekT.has(e) })); // frustumCulled false: uzaklık sınırı (ornek.js) kaba dağı gizlemez
  if (DOGU) for (const m of [uzakArazi, ...ekArazi.filter((q) => q.name === 'arazi_tendurek')]) tendurekTonu(m.geometry.attributes.position.array, m.geometry.attributes.color.array); // dağın çevresi uydudaki renge döner
  if (metI) ekArazi.push(meteorCukuru(metI, metDelik, MT, zemin, ekArazi[ekIzgaralar.indexOf(metI)].geometry.attributes.color.array, araziM));
  if (kazi) { // şantiye kenarı dağ arazisinin köşe renklerine karışsın (dikiş görünmesin)
    const C = ekArazi[ekIzgaralar.indexOf(dagI)].geometry.attributes.color.array, { nx, nz, dx, dz, x0, z0 } = dagI;
    kazi.kenarRengi((x, z, c) => {
      const fx = Math.min(Math.max((x - x0) / dx, 0), nx - 1.001), fz = Math.min(Math.max((z - z0) / dz, 0), nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
      const k00 = (j * nx + i) * 3, k10 = k00 + 3, k01 = k00 + nx * 3, k11 = k01 + 3;
      const ka = (q) => (C[k00 + q] * (1 - tx) + C[k10 + q] * tx) * (1 - tz) + (C[k01 + q] * (1 - tx) + C[k11 + q] * tx) * tz;
      c.setRGB(ka(0), ka(1), ka(2));
    });
  }
  if (kazi) ekArazi.push(kazi.mesh);
  if (oyuk) { oyuk.dizinDel(yakinArazi.geometry.index.array); yakinArazi.userData.delik = oyuk.goz; ekArazi.push(...oyuk.agKur(yakinArazi.geometry, araziM, { yer: !!AYAR.yerRengi })); } // telefonda arazi-lod.js da delikleri atlar
  let dagUzak = null;
  if (iz2) {
    dagUzak = Object.assign(new THREE.Mesh(araziGeometri(iz2, araziSonuc[2 + ekIzgaralar.length]), araziM), { name: 'arazi_dag_uzak', visible: false });
    ekArazi.push(dagUzak);
  }
  yield NEFES;
  let sarayArazi = null;
  if (sarayA) {
    const rF = AYAR.araziRengi ?? araziRengi, ek = { kuzey: 0, cukur: 0 };
    sarayArazi = sarayA.kur(sarayAraziMalzemesi(malzeme('arazi', { vertexColors: true }), { mobil: AYAR.mobil }), (x, z, h, tan, c) => AYAR.yerRengi ? AYAR.yerRengi(x, z, c) : rF(h, tan, 0.5, c, yakin.ortu ? yakin.ortu[Math.round((z - yakin.z0) / yakin.dz) * yakin.nx + Math.round((x - yakin.x0) / yakin.dx)] : 0, ek));
  }
  _sure('arazi_ag');
  const araziDag = ekArazi.find((m) => m.name === 'arazi_dag') ?? null;
  if (araziDag && dagUzak) { // biri görünürken öteki gizli (oyun araziDag.visible'ı değiştirir)
    let gorunur = true;
    Object.defineProperty(araziDag, 'visible', { get: () => gorunur && !araziDag.userData.yakinVar /* agridagi.js ayrıntılı ağı kurduysa bu sade ağ gizli */, set: (v) => { gorunur = v; dagUzak.visible = !v; }, configurable: true });
    Object.defineProperty(dagUzak, 'visible', { get: () => !gorunur && !araziDag.userData.yakinVar /* agridagi.js kuruluyken uzak ağ da gizli */, set: () => {}, configurable: true });
  }
  const nesneler = [yakinArazi, uzakArazi, ...(sarayArazi ? [sarayArazi] : []), ...ekArazi, ...yollar, ...yolAyrinti.meshler, elektrik, kayalik, ...(dagKaya ? [dagKaya] : []), bitki, ...binalar, agaclar, isik, araba.grup, ...(saray ? [saray] : []), ...(yerlerGrup?.children.length ? [yerlerGrup] : []), ...(dagDonati?.children.length || dagDonati?.userData.adim ? [dagDonati] : []), ...(sokak?.children.length ? [sokak] : [])];
  const gruplar = { arazi: [yakinArazi, uzakArazi, ...ekArazi], araziDag, yol: yollar, bina: binalar, saray, yerler: yerlerGrup, dag: dagDonati, sokak, agac: agaclar, araba: araba.grup, isik };
  _sure('son'); if (_nefes.say) Object.assign(_sureler, { nefes: _nefes.say, nefesMs: Math.round(_nefes.ms), enUzunParca: _nefes.enUzun });
  if (typeof console !== 'undefined') console.info('dünya kurulum süreleri (ms)', JSON.stringify(_sureler));
  return {
    nesneler, gruplar, zemin, dizin, araba, surus, hedef, binaSonraki: B.sonrakiParca, binaKalan: B.kalan,
    binaTanim, binaTek: B.tek, tabelalar: B.tabelalar, kazi, kurulumSureleri: _sureler,
    bina: { geometri: (T) => binaGeometrisi(T, zemin, baglam), malzeme: binaM, baglam },
    sayi: { yol: yollar.length, binaParca: B.meshler.length, binaTek: B.tek.size, bina: binaTanim.size, agac: agaclar.count + merkez.liste.length },
  };
}
