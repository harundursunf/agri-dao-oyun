// Parametrik bina üreticisi: taban (OSM / Microsoft / elle çizilmiş) + tanım → köşe renkli üçgenler.
// Doku yok: pencere, vitrin, kepenk, tabela, tente, balkon, çatı, kubbe, minare hepsi geometri. Böylece her üslupta
// (low-poly, çizgi film, gerçekçi...) aynı bina doğru görünür ve her ölçü canlı değiştirilebilir.
// Tanımın alanları SEMA'da; düzenleyici paneli SEMA'dan kendiliğinden kurar.
import * as THREE from './lib/three.module.js';
import { normalHesap, kureHesap, kaydirHesap } from './hizli-geo.js';
import { CEPHE, TIP, kodUV, cepheKayit, BRIKET_RENK } from './bina-cephe.js';
import { kalipVar, kalipYap } from './bina-kalip.js';
import { DOGU, YENI, ILCE_MERKEZ } from './ilce.js';
import { VITRIN_RESIM, vitrinRenk, tabelaAdi } from './vitrin-tur.js';

// ---------- şema ----------
const kosulDukkan = (t) => !!t.dukkan, kosulBalkon = (t) => !!t.balkon, kosulCami = (t) => t.tur === 'cami';
// Dükkân levhaları: genel esnaf adları (gerçek işletme adı değil). Atlas düzeni levha.js ile ortak.
export const LEVHALAR = ['BAKKAL', 'KASAP', 'FIRIN', 'BERBER', 'KUAFÖR', 'ECZANE', 'KUYUMCU', 'TERZİ', 'KIRTASİYE', 'LOKANTA', 'ÇAY EVİ', 'MANAV', 'ZÜCCACİYE', 'TUHAFİYE', 'NALBUR', 'EMLAK', 'OPTİK', 'PASTANE'];
export const LEVHA_DUZEN = [['#b3261e', '#ffffff'], ['#f2efe8', '#1f3f78']]; // [zemin, yazı]
export const LEVHA_ATLAS = { boyut: 1024, serit: 64, hucreG: 448, hucreY: 56, sutunX: [72, 560] };
export function levhaUV(kategori, duzen) {
  const { boyut, hucreG, hucreY, sutunX } = LEVHA_ATLAS, k = kategori * LEVHA_DUZEN.length + duzen, px = sutunX[k % 2], py = Math.floor(k / 2) * hucreY;
  return [(px + 2) / boyut, 1 - (py + hucreY - 2) / boyut, (px + hucreG - 2) / boyut, 1 - (py + 2) / boyut]; // u0, v0, u1, v1 (flipY)
}

export const SEMA = [
  { grup: 'Genel', alan: 'ad', ad: 'Ad / not', tip: 'yazi' },
  { grup: 'Genel', alan: 'tur', ad: 'Tür', tip: 'secim', secenek: [['apartman', 'Apartman'], ['mustakil', 'Müstakil ev'], ['cami', 'Cami'], ['resmi', 'Resmî bina / okul'], ['depo', 'Depo / ahır'], ['tarihi', 'Taş yapı']] },
  { grup: 'Genel', alan: 'kat', ad: 'Kat sayısı', tip: 'sayi', min: 1, max: 15, adim: 1 },
  { grup: 'Genel', alan: 'katYuk', ad: 'Kat yüksekliği (m)', tip: 'sayi', min: 2.6, max: 9, adim: 0.1 },
  { grup: 'Ölçü', alan: 'boy', ad: 'Boy (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
  { grup: 'Ölçü', alan: 'en', ad: 'En (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
  { grup: 'Ölçü', alan: 'aci', ad: 'Açı (°)', tip: 'olcu', min: -180, max: 180, adim: 0.5 },
  { grup: 'Cephe', alan: 'cephe', ad: 'Cephe rengi', tip: 'renk' },
  { grup: 'Cephe', alan: 'zemin', ad: 'Zemin kat rengi', tip: 'renk' },
  { grup: 'Cephe', alan: 'silme', ad: 'Kat silmesi', tip: 'evet' },
  { grup: 'Cephe', alan: 'silmeRenk', ad: 'Silme rengi', tip: 'renk', kosul: (t) => !!t.silme },
  { grup: 'Cephe', alan: 'yarim', ad: 'Son kat yarım (sıvasız briket)', tip: 'evet', kosul: (t) => t.kat >= 2 && t.tur !== 'cami' },
  { grup: 'Çatı', alan: 'filiz', ad: 'Damda filiz demiri', tip: 'evet', kosul: (t) => t.cati === 'duz' },
  { grup: 'Pencere', alan: 'pencere', ad: 'Pencereler', tip: 'evet' },
  { grup: 'Pencere', alan: 'pAralik', ad: 'Pencere aralığı (m)', tip: 'sayi', min: 1.2, max: 10, adim: 0.1, kosul: (t) => !!t.pencere },
  { grup: 'Pencere', alan: 'pEn', ad: 'Pencere eni (m)', tip: 'sayi', min: 0.4, max: 5, adim: 0.05, kosul: (t) => !!t.pencere },
  { grup: 'Pencere', alan: 'pBoy', ad: 'Pencere boyu (m)', tip: 'sayi', min: 0.4, max: 4, adim: 0.05, kosul: (t) => !!t.pencere },
  { grup: 'Pencere', alan: 'pAlt', ad: 'Denizlik yüksekliği (m)', tip: 'sayi', min: 0.1, max: 2.5, adim: 0.05, kosul: (t) => !!t.pencere },
  { grup: 'Pencere', alan: 'cerceve', ad: 'Çerçeve rengi', tip: 'renk', kosul: (t) => !!t.pencere },
  { grup: 'Pencere', alan: 'cam', ad: 'Cam rengi', tip: 'renk', kosul: (t) => !!t.pencere },
  { grup: 'Balkon', alan: 'balkon', ad: 'Balkon', tip: 'evet' },
  { grup: 'Balkon', alan: 'bDer', ad: 'Balkon derinliği (m)', tip: 'sayi', min: 0.5, max: 2.5, adim: 0.05, kosul: kosulBalkon },
  { grup: 'Balkon', alan: 'bAralik', ad: 'Kaç pencerede bir', tip: 'sayi', min: 1, max: 4, adim: 1, kosul: kosulBalkon },
  { grup: 'Balkon', alan: 'korkuluk', ad: 'Korkuluk rengi', tip: 'renk', kosul: kosulBalkon },
  { grup: 'Dükkân', alan: 'dukkan', ad: 'Zemin katta dükkân', tip: 'evet' },
  { grup: 'Dükkân', alan: 'dYuk', ad: 'Dükkân yüksekliği (m)', tip: 'sayi', min: 2.6, max: 6, adim: 0.1, kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'vitrin', ad: 'Vitrin rengi', tip: 'renk', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'kepenk', ad: 'Kepenk kutusu rengi', tip: 'renk', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'tabela', ad: 'Tabela yazısı', tip: 'yazi', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'tabelaRenk', ad: 'Tabela rengi', tip: 'renk', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'yaziRenk', ad: 'Yazı rengi', tip: 'renk', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'tente', ad: 'Tente', tip: 'evet', kosul: kosulDukkan },
  { grup: 'Dükkân', alan: 'tenteRenk', ad: 'Tente rengi', tip: 'renk', kosul: (t) => !!t.dukkan && !!t.tente },
  { grup: 'Çatı', alan: 'cati', ad: 'Çatı', tip: 'secim', secenek: [['duz', 'Düz (teras)'], ['kirma', 'Kırma'], ['besik', 'Beşik'], ['tek', 'Tek eğim']] },
  { grup: 'Çatı', alan: 'catiRenk', ad: 'Çatı rengi', tip: 'renk' },
  { grup: 'Çatı', alan: 'egim', ad: 'Eğim (°)', tip: 'sayi', min: 5, max: 50, adim: 1, kosul: (t) => t.cati !== 'duz' },
  { grup: 'Çatı', alan: 'tasma', ad: 'Saçak taşması (m)', tip: 'sayi', min: 0, max: 1.5, adim: 0.05, kosul: (t) => t.cati !== 'duz' },
  { grup: 'Cami', alan: 'kubbe', ad: 'Kubbe çapı (m)', tip: 'sayi', min: 3, max: 30, adim: 0.5, kosul: kosulCami },
  { grup: 'Cami', alan: 'kubbeRenk', ad: 'Kubbe rengi', tip: 'renk', kosul: kosulCami },
  { grup: 'Cami', alan: 'minare', ad: 'Minare sayısı', tip: 'sayi', min: 0, max: 4, adim: 1, kosul: kosulCami },
  { grup: 'Cami', alan: 'minareYuk', ad: 'Minare yüksekliği (m)', tip: 'sayi', min: 8, max: 70, adim: 0.5, kosul: kosulCami },
];

// Türlere göre başlangıç değerleri (varsayilanTanim üstüne yazar; renkler üsluptan gelir)
const TUR = {
  apartman: { katYuk: 3.0, pencere: true, pAralik: 3.2, pEn: 1.3, pBoy: 1.45, pAlt: 0.9, balkon: false, bDer: 1.2, bAralik: 2, dYuk: 3.8, cati: 'duz', egim: 22, tasma: 0.4, silme: false },
  mustakil: { katYuk: 2.9, pencere: true, pAralik: 3.4, pEn: 1.1, pBoy: 1.3, pAlt: 0.9, balkon: false, bDer: 1.0, bAralik: 2, dYuk: 3.5, cati: 'kirma', egim: 24, tasma: 0.5, silme: false },
  cami: { kat: 1, katYuk: 8, pencere: true, pAralik: 3.4, pEn: 1.2, pBoy: 2.6, pAlt: 1.4, balkon: false, bDer: 1, bAralik: 2, dYuk: 4, cati: 'duz', egim: 20, tasma: 0, kubbe: 10, minare: 1, minareYuk: 28, silme: false },
  resmi: { katYuk: 3.4, pencere: true, pAralik: 3.0, pEn: 1.7, pBoy: 1.7, pAlt: 0.9, balkon: false, bDer: 1, bAralik: 2, dYuk: 4, cati: 'kirma', egim: 20, tasma: 0.6, silme: true },
  depo: { kat: 1, katYuk: 4, pencere: false, pAralik: 6, pEn: 0.9, pBoy: 0.6, pAlt: 2.6, balkon: false, bDer: 1, bAralik: 2, dYuk: 4, cati: 'besik', egim: 14, tasma: 0.3, silme: false },
  tarihi: { katYuk: 4, pencere: false, pAralik: 4, pEn: 0.9, pBoy: 1.4, pAlt: 1.5, balkon: false, bDer: 1, bAralik: 2, dYuk: 4, cati: 'duz', egim: 20, tasma: 0, silme: false },
};

// ---------- yardımcılar ----------
export function karistir(x, z, tohum = 0) {
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + tohum * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export const alan = (p) => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a / 2; };
export const tersCevir = (p) => { const r = []; for (let i = p.length / 2 - 1; i >= 0; i--) r.push(p[i * 2], p[i * 2 + 1]); return r; };
const RENK = new Map();
const rk = (h, yedek = '#cccccc') => { const k = typeof h === 'string' && h ? h : yedek; let c = RENK.get(k); if (!c) RENK.set(k, (c = new THREE.Color(k))); return c; };
const sinir = (v, a, b, y) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : y);
const hex = (c) => '#' + c.getHexString();

// Köşe ve üçgen biriktirici (tek geometri = tek çizim çağrısı)
// aCep (yerel u, v, en, boy): yalnız ayrıntılı ağda (vitrin, korkuluk, kepenk, tente, is); ilk kullanımda açılır
export class Toplayici {
  // Köşe ve dizin verisi büyüdükçe iki katına çıkan tamponlarda (eskiden JS dizilerine push: bina ayrıntısı üretiminin ~%15'i).
  // Konum, renk ve doku koordinatı 64 bit: yonlu() ve sondaki float32 çevirisi eskisiyle aynı sayıları görür.
  constructor() { this.kap = 2048; this.p = new Float64Array(6144); this.c = new Float64Array(6144); this.u = new Float64Array(4096); this.i = new Uint32Array(6144); this.ni = 0; this.n = 0; this.a = null; this.yN = null; } // yN: [köşe, nx, ny, nz] elle verilen normaller
  _buyut() {
    const k = this.kap * 2, b = (eski, adim) => { const y = new eski.constructor(k * adim); y.set(eski); return y; };
    this.p = b(this.p, 3); this.c = b(this.c, 3); this.u = b(this.u, 2); if (this.a) this.a = b(this.a, 4);
    this.kap = k;
  }
  nokta(x, y, z, c, u = 0.04, v = 0.5) {
    const n = this.n;
    if (n >= this.kap) this._buyut();
    const p = this.p, q = this.c, w = this.u, o = n * 3;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; q[o] = c.r; q[o + 1] = c.g; q[o + 2] = c.b; w[n * 2] = u; w[n * 2 + 1] = v; // a: yeni yerler zaten 0
    return this.n++;
  }
  noktaA(x, y, z, c, u, v, a0, a1, a2, a3) {
    if (!this.a) this.a = new Float64Array(this.kap * 4);
    const i = this.nokta(x, y, z, c, u, v), k = i * 4;
    this.a[k] = a0; this.a[k + 1] = a1; this.a[k + 2] = a2; this.a[k + 3] = a3;
    return i;
  }
  ucgen(a, b, c) {
    if (this.ni + 3 > this.i.length) { const y = new Uint32Array(this.i.length * 2); y.set(this.i); this.i = y; }
    const I = this.i, m = this.ni; I[m] = a; I[m + 1] = b; I[m + 2] = c; this.ni = m + 3;
  }
  // normali (dx,dy,dz) yönüne bakacak biçimde üçgen ekler
  yonlu(a, b, c, dx, dy, dz) {
    const P = this.p, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * dx + ny * dy + nz * dz >= 0) this.ucgen(a, b, c); else this.ucgen(a, c, b);
  }
  // ofset [x, y, z] verilirse sonuç geometri().translate(x, y, z) ile bit bit aynı. Normal, kaydırma ve sınır küresi three.js'in
  // hesaplarının hızlı karşılıklarıyla (hizli-geo.js; aynı sıra ve yuvarlama): bina ayrıntısı üretiminin ~%40'ı buradaydı.
  geometri(ofset = null) {
    const g = new THREE.BufferGeometry();
    const n = this.n, I = this.i.subarray(0, this.ni);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p.subarray(0, n * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c.subarray(0, n * 3), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u.subarray(0, n * 2), 2));
    if (this.a) g.setAttribute('aCep', new THREE.Float32BufferAttribute(this.a.subarray(0, n * 4), 4));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    const P = g.attributes.position.array, N = normalHesap(P, g.index.array, g.index.count); if (this.yN) for (const [k, x, y, z] of this.yN) { N[k * 3] = x; N[k * 3 + 1] = y; N[k * 3 + 2] = z; }
    if (ofset) kaydirHesap(P, N, ofset[0], ofset[1], ofset[2]);
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    const k = kureHesap(P);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(k[0], k[1], k[2]), k[3]);
    return g;
  }
}

// ---------- taban ölçüsü (en küçük çevreleyen dikdörtgen) ----------
export function tabanOlcu(p) {
  let en = Infinity, sec = null;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez);
    if (L < 0.01) continue;
    const ux = ex / L, uz = ez / L, vx = -uz, vz = ux;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, b = p[k * 2] * vx + p[k * 2 + 1] * vz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0);
    if (A < en) { en = A; sec = { ux, uz, vx, vz, a0, a1, b0, b1 }; }
  }
  if (!sec) return { en: 1, boy: 1, aci: 0, cx: p[0] ?? 0, cz: p[1] ?? 0 };
  let { ux, uz, vx, vz, a0, a1, b0, b1 } = sec;
  if (b1 - b0 > a1 - a0) { [ux, uz, vx, vz] = [vx, vz, -ux, -uz]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; } // u = uzun eksen
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
  return { boy: a1 - a0, en: b1 - b0, aci: (Math.atan2(uz, ux) * 180) / Math.PI, cx: ux * ca + vx * cb, cz: uz * ca + vz * cb };
}
export function tabanAyarla(p, yeni) {
  const o = tabanOlcu(p), r = (o.aci * Math.PI) / 180, ux = Math.cos(r), uz = Math.sin(r), vx = -uz, vz = ux;
  const y = { ...o, ...yeni }, r2 = (y.aci * Math.PI) / 180, Ux = Math.cos(r2), Uz = Math.sin(r2), Vx = -Uz, Vz = Ux;
  const sa = o.boy > 1e-6 ? y.boy / o.boy : 1, sb = o.en > 1e-6 ? y.en / o.en : 1, q = [];
  for (let i = 0; i < p.length; i += 2) {
    const dx = p[i] - o.cx, dz = p[i + 1] - o.cz, a = (dx * ux + dz * uz) * sa, b = (dx * vx + dz * vz) * sb;
    q.push(Math.round((y.cx + a * Ux + b * Vx) * 100) / 100, Math.round((y.cz + a * Uz + b * Vz) * 100) / 100);
  }
  return q;
}

// Çokgenin kenarlarını d metre içeri (eksi: dışarı) kaydırır; köşe sayısı aynı kalır
export function halkaKay(p, d) {
  const n = p.length / 2, s = alan(p) > 0 ? 1 : -1, o = [];
  const N = (i) => { const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez) || 1; return [(-ez * s) / L, (ex * s) / L]; };
  for (let i = 0; i < n; i++) { const a = N((i + n - 1) % n), b = N(i), k = Math.max(0.25, 1 + a[0] * b[0] + a[1] * b[1]); o.push(p[i * 2] + (d * (a[0] + b[0])) / k, p[i * 2 + 1] + (d * (a[1] + b[1])) / k); }
  return o;
}
// Kırma çatının üst halkası: kenarlar ters dönmeden ve birbirini kesmeden girilebilen en büyük pay. { p, d } ya da null (çok dar)
export function cokgenCati(p, enCok) {
  const n = p.length / 2, kes = (a, b, c, d) => { const f = (o, q, r) => (q[0] - o[0]) * (r[1] - o[1]) - (q[1] - o[1]) * (r[0] - o[0]); return f(a, b, c) * f(a, b, d) < 0 && f(c, d, a) * f(c, d, b) < 0; };
  const olur = (Q) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((Q[j * 2] - Q[i * 2]) * (p[j * 2] - p[i * 2]) + (Q[j * 2 + 1] - Q[i * 2 + 1]) * (p[j * 2 + 1] - p[i * 2 + 1]) <= 0) return false; for (let a = i + 2; a < n; a++) if ((a + 1) % n !== i && kes([Q[i * 2], Q[i * 2 + 1]], [Q[j * 2], Q[j * 2 + 1]], [Q[a * 2], Q[a * 2 + 1]], [Q[((a + 1) % n) * 2], Q[((a + 1) % n) * 2 + 1]])) return false; } return true; };
  let lo = 0, hi = enCok; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (olur(halkaKay(p, m))) lo = m; else hi = m; }
  return lo < 0.5 ? null : { p: halkaKay(p, lo * 0.98), d: lo * 0.98 };
}

// ---------- biçim çeşidi: verisi boş alanlara konumdan tohumlu çeşit (elle ya da uydudan verilmiş alan her zaman üstündür) ----------
// Pencere takımları [aralık, en, boy, denizlik]. Sayıları bilerek az: takım × çerçeve × kapı / balkon / dükkân başına bir pencere ön ayarı
// harcanır (bina-cephe.js, bütün ilçede en çok 650; Doğubayazıt'ta elle verilen ölçü ve kalıp yapı çok, orada takım az; aralık eskisinden geniş değil: pencere sayısı düşmesin).
const PEN_EV = [[3.4, 1.1, 1.3, 0.9], [2.9, 1.4, 1.3, 0.9], [2.5, 1.0, 1.4, 0.85], [3.9, 1.8, 1.35, 0.85], [3.1, 1.2, 1.1, 1.05], [4.4, 2.1, 1.4, 0.85], [2.7, 0.8, 1.25, 0.95]];
const PEN_APT = [[3.2, 1.3, 1.45, 0.9], [2.8, 1.5, 1.4, 0.9], [3.7, 2.0, 1.5, 0.85], [2.6, 1.1, 1.55, 0.85], [3.4, 1.7, 1.3, 0.95]];
const PEN_DUK = [[3.2, 1.3, 1.45, 0.9], [2.8, 1.6, 1.4, 0.9], [3.6, 1.9, 1.5, 0.85]]; // dükkânlı binanın üst katları
const PEN_SEYREK = [4.2, 1.1, 1.3, 0.9], PEN_KUCUK = [3.9, 0.6, 0.6, 1.55]; // yan ve arka yüz: seyrek pencere; banyo, tuvalet penceresi (katta en çok bir, yanında büyük pencere varsa)
const PEN_HAZIR = '2.9/1.5/1.4'; // araclar/mahalle-kur.mjs'in balkonsuz her apartmana yazdığı ölçü: ön yüzü öyle kalır, yan yüzleri çeşitlenir
// Çatı rengi, verisi olmayan binada: yedi ilçenin uydudan okunmuş 28 bin eğik çatısının payları (galvaniz ve boyalı açık sac yarıdan çok, solmuş
// kiremit kırmızısı, bordo, pas; az sayıda canlı kırmızı, mavi, yeşil). [birikimli pay, renk]
const CATI_PAY = [[0.14, '#b9c1bd'], [0.27, '#a9b2ae'], [0.37, '#c6cbc5'], [0.46, '#9aa39f'], [0.54, '#d3d7d1'], [0.62, '#b66c5f'], [0.69, '#a76960'], [0.74, '#bd877f'], [0.79, '#8f4038'], [0.83, '#7a3f3b'], [0.87, '#a83c46'], [0.91, '#8c5a4a'], [0.945, '#7f6350'], [0.965, '#5d75a2'], [0.98, '#607f94'], [1.01, '#5b7a6b']];
function bicimEkle(t, ek, p, A, cx, cz, kis) {
  const tur = ek.tur ?? t.tur, kat = ek.kat ?? t.kat, R = (k) => karistir(cx, cz, k), dukkan = !!(ek.dukkan ?? t.dukkan);
  if (tur !== 'mustakil' && tur !== 'apartman' && tur !== 'depo') return;
  // çatı: yalnız verisi yoksa
  if (ek.cati == null && tur !== 'apartman' && A < 400) { const q = R(81); t.cati = tur === 'depo' ? (q < 0.45 ? 'besik' : q < 0.8 ? 'tek' : 'duz') : q < 0.5 ? 'kirma' : q < 0.72 ? 'besik' : q < 0.84 ? 'tek' : 'duz'; }
  if (ek.catiRenk == null && !kis) { const q = R(82); t.catiRenk = CATI_PAY.find(([s]) => q < s)[1]; }
  if (tur === 'depo') { if (!ek.kalip && A > 30 && R(107) < 0.65) t.depoKapi = 1 + Math.floor(R(108) * 4); return; } // sürgülü sac kapı
  if (ek.kalip) return;
  if (t.tur === 'depo') Object.assign(t, TUR[tur], { cati: t.cati }); // verisi ev diyen küçük taban: depo ölçüsü (penceresiz, 4 m) kalmasın
  const cati = ek.cati ?? t.cati, duz = cati === 'duz';
  // pencere takımı: 11 m'lik satranç düzeni, yan yana iki ev aynı takıma düşmez; kısa cepheye geniş aralık verilmez (kapının yanında pencere kalsın)
  const n = p.length / 2; let uzun = 1; for (let i = 0; i < n; i++) { const j = (i + 1) % n; uzun = Math.max(uzun, Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1])); }
  const penHazir = ek.pAralik + '/' + ek.pEn + '/' + ek.pBoy, penBos = ek.pAralik == null && ek.pEn == null && ek.pBoy == null;
  if (penBos) {
    const S = dukkan ? PEN_DUK.slice(0, kat === 1 || YENI ? 1 : 3) : tur === 'apartman' && kat > 2 ? (YENI ? [PEN_APT[0], PEN_APT[1], PEN_APT[3]] : PEN_APT) : YENI ? PEN_EV.filter((q) => q[0] <= 3.4) : PEN_EV, sinirP = Math.max(2.95, Math.min(uzun, A / uzun) / 2), U = S.filter((q) => q[0] <= sinirP), L = U.length ? U : S.slice(0, 1), m = L.length;
    [t.pAralik, t.pEn, t.pBoy, t.pAlt] = L[(((2 * Math.floor(cx / 11) + 3 * Math.floor(cz / 11)) % m) + m) % m];
  }
  if (ek.katYuk == null) t.katYuk = tur === 'apartman' ? 3 : kat === 1 ? [2.75, 2.9, 3.05, 3.2][Math.floor(R(83) * 4)] : 3; // tek katlıda komşu damlar aynı hizada değil (çok katlıda her boy yeni ön ayar harcar)
  const balkon = !!(ek.balkon ?? t.balkon), q1 = R(84), q2 = R(85), yanVar = penBos || penHazir === PEN_HAZIR, buyuk = kat >= 3;
  if (ek.bDer == null) t.bDer = 1 + 0.2 * R(86);
  if (ek.tasma == null && !dukkan) t.tasma = 0.5 + 0.2 * R(109); // geniş, gölgeli saçak
  // biçim: binaYap yalnız ev ve apartmanda okur. yan / arka: 0 ön yüzle aynı, 1 seyrek, 2 ön yüzle aynı ama bir sütunu küçük (banyo). Sağır yüz yalnız veriden (T.sagir): komşunun nerede olduğu burada bilinmez
  t.bicim = {
    pen: penBos, yan: !yanVar || (YENI && dukkan) ? 0 : q1 < 0.35 ? 2 : q1 < 0.65 && !YENI ? 1 : 0,
    arka: !yanVar || (YENI && dukkan) ? 0 : q2 < 0.35 ? 2 : q2 < 0.65 && !YENI ? 1 : 0,
    kapali: balkon && R(87) < 0.6 ? 0.12 + 0.4 * R(88) : 0, yari: R(89) < 0.35, kose: R(90) < 0.3, // balkon: camla kapatılmış olanların payı, yarım dolu korkuluk, köşeye kadar uzanan
    giris: q2 * 7 % 1 < 0.42 ? 0 : q2 * 7 % 1 < 0.72 ? 1 : tur === 'mustakil' ? 2 : 0, // kapı üstü: beton saçak, sac saçak, direkli sundurma
    demir: kat <= 3 && R(91) < 0.3, // zemin kat penceresinde demir parmaklık
    baca: duz ? Math.floor(0.7 + R(92) * (kat > 1 ? 1.6 : 0.8)) : kat === 1 ? 1 + (R(92) < 0.4 ? 1 : 0) : 2 + Math.floor(R(92) * (buyuk ? 2 : 3)), bacaTip: Math.floor(R(93) * 4), // 1 katlıda 1–2, 2 katlıda 2–4 (Eleşkirt fotoğrafı)
    gunes: R(94) < (duz ? 0.15 : 0.08) ? 1 : 0, kor: YENI && kat >= 2 ? R(110) : 1, canak: R(95) < (YENI && buyuk ? 0.6 : 0.35) ? 1 + (buyuk ? Math.floor(R(96) * Math.min(4, kat - 1)) : 0) : 0, depo: duz && R(97) < 0.42 ? 1 : 0,
    sove: R(104) < 0.36 ? 1 : R(104) < 0.58 ? 2 : 0, // pencere sövesi: 0 tam çerçeve, 1 yok (denizlik ve panjur kutusu), 2 yalnız üst ve alt
    yarim: !DOGU && (kat === 2 || kat === 3) && !dukkan && R(105) < 0.075, // son katı bitmemiş (verideki false üreticinin toptan yazdığı değer, gözlem değil)
    kule: duz && kat >= 3 && R(98) < 0.55 ? 1 : 0, kolon: duz && kat <= 3 && !dukkan && R(99) < 0.07 ? 1 : 0, ip: duz && kat <= 3 && R(102) < 0.16 ? 1 : 0, klima: !dukkan && R(103) < 0.05 ? 1 : 0,
  };
}

// ---------- varsayılan tanım (veriden tahmin; kullanıcı düzenledikçe üzerine yazılır) ----------
export function varsayilanTanim(b, { PALET } = {}) {
  const p = b.p, A = Math.abs(alan(p));
  let cx = 0, cz = 0;
  for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; }
  cx /= p.length / 2; cz /= p.length / 2;
  const r = karistir(cx, cz, 1), r2 = karistir(cz, cx, 2);
  const genis = !DOGU && !b.ek && !b.kat && !b.tarihi && A > 4000; // ne olduğu bilinmeyen dev taban: beş katlı apartman değil, alçak düz damlı yapı
  const kat = b.kat || (genis ? 1 : A < 60 ? 1 : A < 140 ? (r < 0.6 ? 1 : 2) : A < 350 ? 2 + Math.floor(r * 3) : 3 + Math.floor(r * 3));
  const tur = b.tarihi ? 'tarihi' : genis || (A < 45 && kat === 1) ? 'depo' : kat <= 2 && A < 170 ? 'mustakil' : 'apartman';
  const cephe = PALET ? (b.tarihi ? PALET.tas : PALET.cephe[Math.floor(r * PALET.cephe.length)]) : new THREE.Color('#ddd2bd');
  const cati = PALET ? (b.tarihi ? PALET.tasCati : PALET.cati[Math.floor(r2 * PALET.cati.length)]) : new THREE.Color('#8f8a84');
  const t = {
    id: b.id, taban: p.slice(), ad: '', tur, kat, ...TUR[tur],
    cephe: hex(cephe), zemin: hex(cephe.clone().multiplyScalar(0.88)), silmeRenk: hex(cephe.clone().multiplyScalar(0.8)),
    cerceve: '#efece6', cam: PALET?.pencereCam ? hex(PALET.pencereCam) : '#33404a', korkuluk: '#4a4a4a',
    dukkan: false, vitrin: '#3a4a55', kepenk: '#9aa3a8', tabela: '', tabelaRenk: '#9b2d20', yaziRenk: '#ffffff', tente: false, tenteRenk: '#c0503d',
    catiRenk: hex(cati), kubbeRenk: '#8e99a2',
  };
  if (genis) Object.assign(t, { katYuk: 7, cati: 'duz', pencere: true, pAralik: 6, pEn: 2.4, pBoy: 1.1, pAlt: 4.7 }); // yüksek bant pencere
  const merkezUzak = Math.hypot(cx - ILCE_MERKEZ[0], cz - ILCE_MERKEZ[1]);
  if ((tur === 'mustakil' || tur === 'depo' || (tur === 'apartman' && kat <= 3)) && merkezUzak > 700 && karistir(cx, cz, 26) < 0.45) {
    const BRIKET = ['#9b968e', '#a8a39a', '#8f8a83', '#b0a898'];
    t.cephe = BRIKET[Math.floor(karistir(cz, cx, 27) * BRIKET.length)]; t.zemin = t.cephe; t.silme = false;
    t.catiRenk = karistir(cx, cz, 28) < 0.6 ? '#7b7f84' : '#8c5444'; // çinko saç ya da paslı saç
    t.cerceve = '#cfcac0';
  }
  if (tur === 'apartman' || tur === 'mustakil') {
    t.yarim = kat >= 2 && karistir(cx, cz, 31) < (DOGU ? 0.18 : 0.08);
    t.filiz = karistir(cz, cx, 32) < 0.65;
  }
  if (tur === 'apartman') {
    t.balkon = kat >= 3 && r2 > 0.3; t.cati = r2 < 0.55 ? 'kirma' : 'duz';
    t.silme = kat >= 2 && karistir(cx, cz, 5) > 0.4; // kat bandı: koyu ton ya da vurgu rengi
    const vurgu = ['#9b3b2e', '#7d8b96', '#b98d55', '#f4f1ea'], r5 = karistir(cz, cx, 6);
    if (r5 < 0.5) t.silmeRenk = vurgu[Math.floor(r5 * 8)];
  }
  if (tur !== 'cami' && tur !== 'depo') t.kat = kat;
  if (tur === 'tarihi' && !b.kat) t.kat = A > 250 ? 2 : 1;
  if (b.dukkan) { t.dukkan = true; t.tente = karistir(cx, cz, 7) < 0.35; } // merkez sıklaştırmadan gelen ticari cepheler
  if (t.dukkan || b.dukkan) { t.levha = Math.floor(karistir(cx, cz, 33) * LEVHALAR.length); t.levhaDuzen = karistir(cz, cx, 34) < 0.6 ? 0 : 1; }
  // balkon korkuluğu: çoğu cephe renginde beton, bir kısmı koyu demir; tabela ve vitrin renkleri çeşitli
  const r8 = karistir(cx, cz, 8), r9 = karistir(cz, cx, 9);
  t.korkuluk = r8 < 0.7 ? hex(cephe.clone().multiplyScalar(0.93)) : ['#3d3f42', '#5b4a3a', '#e9e6df'][Math.floor(r9 * 3)];
  const TABELA = [['#9b2d20', '#ffffff'], ['#1f4e8c', '#ffffff'], ['#2e7d4f', '#ffffff'], ['#d9a21b', '#2b211a'], ['#f2efe8', '#9b2d20'], ['#6b2d5c', '#ffffff'], ['#1d1d1f', '#f2c14e']];
  [t.tabelaRenk, t.yaziRenk] = TABELA[Math.floor(r9 * TABELA.length)];
  t.vitrin = r8 < 0.5 ? '#3a4a55' : '#4b5d68';
  t.tenteRenk = ['#c0503d', '#2f6f9f', '#3f8a4e', '#d9a21b'][Math.floor(r8 * 4)]; // taş yapılar alçak (kat bilgisi yoksa)
  if (!genis && !b.tarihi) bicimEkle(t, b.ek ?? {}, p, A, cx, cz, !!PALET && PALET.cati[0].g > 0.7); // kış üslubunda damlar karlı: renk paletten
  return t;
}

// ---------- üretici ----------
function kenarlar(p) {
  const n = p.length / 2, E = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.2) continue;
    const ex = (bx - ax) / L, ez = (bz - az) / L;
    E.push({ k: i, ax, az, bx, bz, L, ex, ez, nx: -ez, nz: ex }); // taban saat yönünde: (-ez, ex) dışa bakar
  }
  return E;
}
// kenar düzleminde, dışa bakan dikdörtgen (o: duvardan dışa uzaklık); tip verilirse cephe kodlu uv (h: kottan)
function yuz(t, E, s0, s1, y0, y1, o, c, tip = 0, kot = 0) {
  const P = (s, y) => { if (!tip) return t.nokta(E.ax + E.ex * s + E.nx * o, y, E.az + E.ez * s + E.nz * o, c); const [u, v] = kodUV(0, s, tip, 0, y - kot); return t.nokta(E.ax + E.ex * s + E.nx * o, y, E.az + E.ez * s + E.nz * o, c, u, v); };
  const v0 = P(s0, y0), v1 = P(s1, y0), v2 = P(s1, y1), v3 = P(s0, y1);
  t.ucgen(v0, v1, v2); t.ucgen(v0, v2, v3);
}
// kenara hizalı kutu: s (kenar boyu), o (dışa), y; tip verilirse cephe kodlu uv
// (köşe ve yüz başına dizi kurmadan: binalarda en çok çağrılan işlev; hesap sırası ve sonuç eskisiyle aynı)
// arkasiz: duvara yapışık ince parçanın (söve, denizlik, silme) duvara dönük, hiç görünmeyen yüzü çizilmez
function kutu(t, E, s0, s1, o0, o1, y0, y1, c, altYuz = false, tip = 0, kot = 0, arkasiz = false) {
  const X = (s, o) => E.ax + E.ex * s + E.nx * o, Z = (s, o) => E.az + E.ez * s + E.nz * o;
  const ms = (s0 + s1) / 2, mo = (o0 + o1) / 2, mx = X(ms, mo), my = (y0 + y1) / 2, mz = Z(ms, mo);
  const kose = (s, o, y, u0 = s) => { const x = X(s, o), z = Z(s, o); if (!tip) return t.nokta(x, y, z, c); const [u, v] = kodUV(0, u0, tip, 0, y - kot); return t.nokta(x, y, z, c, u, v); };
  const yuzEkle = (sA, oA, yA, sB, oB, yB, sC, oC, yC, sD, oD, yD, yan = 0) => { // yan yüzde doku derinlik boyunca yürür (tek sütunu yatay çizgi gibi uzuyordu)
    const i0 = kose(sA, oA, yA, sA + yan * oA), i1 = kose(sB, oB, yB, sB + yan * oB), i2 = kose(sC, oC, yC, sC + yan * oC), i3 = kose(sD, oD, yD, sD + yan * oD);
    const fx = (X(sA, oA) + X(sC, oC)) / 2 - mx, fy = (yA + yC) / 2 - my, fz = (Z(sA, oA) + Z(sC, oC)) / 2 - mz;
    t.yonlu(i0, i1, i2, fx, fy, fz); t.yonlu(i0, i2, i3, fx, fy, fz);
  };
  // köşeler: a (s0,o0,y0) b (s1,o0,y0) cc (s1,o1,y0) d (s0,o1,y0) · e (s0,o0,y1) f (s1,o0,y1) g (s1,o1,y1) h (s0,o1,y1)
  yuzEkle(s0, o1, y0, s1, o1, y0, s1, o1, y1, s0, o1, y1); // d cc g h
  yuzEkle(s0, o0, y1, s1, o0, y1, s1, o1, y1, s0, o1, y1); // e f g h
  yuzEkle(s0, o0, y0, s0, o1, y0, s0, o1, y1, s0, o0, y1, 1); // a d h e
  yuzEkle(s1, o0, y0, s1, o1, y0, s1, o1, y1, s1, o0, y1, 1); // b cc g f
  if (!arkasiz) yuzEkle(s0, o0, y0, s1, o0, y0, s1, o0, y1, s0, o0, y1); // a b f e
  if (altYuz) yuzEkle(s0, o0, y0, s1, o0, y0, s1, o1, y0, s0, o1, y0); // a b cc d
}
// yerel koordinatlı düzlem (aCep: u, v, en, boy): Q(a, b) → dünya; ciftYuz: arkası da (ayrı köşelerle)
function yerelYuz(t, Q, a0, a1, b0, b1, c, tip, kot, ciftYuz = false, nx = 0, nz = 0, K = 0, nB = 0) {
  const W = a1 - a0, H = b1 - b0;
  for (const yon of ciftYuz ? [1, -1] : [1]) {
    const v = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => { const [x, y, z, s] = Q(a, b); const [uu, vv] = kodUV(K, s, tip, nB, y - kot); return t.noktaA(x, y, z, c, uu, vv, a - a0, b - b0, W, H); });
    if (!nx && !nz) { if (yon > 0) { t.ucgen(v[0], v[1], v[2]); t.ucgen(v[0], v[2], v[3]); } else { t.ucgen(v[0], v[2], v[1]); t.ucgen(v[0], v[3], v[2]); } }
    else { t.yonlu(v[0], v[1], v[2], nx * yon, 0, nz * yon); t.yonlu(v[0], v[2], v[3], nx * yon, 0, nz * yon); }
  }
}

// Ön yüz: yola bakan kenarlar (dükkân, balkon, kapı buraya). Tanımda onYuz (tanim.taban sırasıyla kenar
// numaraları: i = taban[i] → taban[i+1]) verilmişse o kullanılır. cevir: iç sıradan tanım sırasına numara çevirici.
function onYuzler(E, T, baglam, cevir) {
  if (Array.isArray(T.onYuz)) { const ist = new Set(T.onYuz); return new Set(E.filter((e) => ist.has(cevir(e.k))).map((e) => e.k)); }
  const s = new Set();
  if (baglam?.yolMesafe) for (const e of E) {
    if (e.L < 2.5) continue;
    const mx = (e.ax + e.bx) / 2 + e.nx * 1.5, mz = (e.az + e.bz) / 2 + e.nz * 1.5;
    if (baglam.yolMesafe(mx, mz) < 4) s.add(e.k);
  }
  if (!s.size && E.length) s.add(E.reduce((a, b) => (b.L > a.L ? b : a)).k);
  return s;
}

// Pencere ızgarası ve sokak kapısı: binaYap ile binaKapisi aynı hesabı kullanır.
// Uzun tek katlı ön yüz yan yana iki, üç, dört ev gibi bölünür: her bölümün kendi kapısı, rengi, pencere sırası var (bolum: 0, 1, …; tam: asıl kenar).
const evMi = (T) => (T.tur === 'mustakil' || T.tur === 'apartman') && !!T.bicim;
const bolumle = (E, on, T) => (!evMi(T) || Math.round(T.kat || 1) !== 1 || T.dukkan ? E : E.flatMap((e) => {
  if (!on.has(e.k) || e.L < 18) return [e];
  const m = Math.min(4, Math.round(e.L / 10));
  return Array.from({ length: m }, (_, j) => { const a = (e.L * j) / m, b = (e.L * (j + 1)) / m; return { ...e, ax: e.ax + e.ex * a, az: e.az + e.ez * a, bx: e.ax + e.ex * b, bz: e.az + e.ez * b, L: b - a, bolum: j, tam: e }; });
}));
// Ev kapısının kenarı: konutta sokağa bakan en uzun yüz (köşe evde kısa yüze düşmesin), öbür yapılarda ilk ön yüz
const kapiKenar = (E, on, T, P, W) => { let k = -1, L = 0; for (const e of E) if (on.has(e.k) && izgaraSayi(e.L, P, W) >= 1 && (k < 0 || (evMi(T) && e.L > L + 0.05))) { k = e.k; L = e.L; } return k; };
const izgaraSayi = (L, P, W) => { const n = Math.floor(L / P); return n < 1 && L > W + 0.6 ? 1 : n; };
const kapiS = (L, P, W) => { const n = izgaraSayi(L, P, W); return (L - n * P) / 2 + (Math.floor(n / 2) + 0.5) * P; };

// Bir yüzün pencere takımı. Konutta 4 m'den geniş yüzde en az bir, 7 m'den genişte en az iki pencere olur; kapı yüzünde kapının yanında da pencere kalır
// (5 m'den genişte bir, 9 m'den genişte iki). Elle ya da veriden verilen ölçü (on) ön yüzde değişmez, yan ve arka yüzde yalnız pencere sayısı yetmezse değişir.
const yuzPen = (T, on, L, seyrek, kapi, onYuz) => {
  if (!evMi(T) || (onYuz && !seyrek && !T.bicim.pen)) return on;
  const az = kapi ? (L > 9 ? 3 : L > 5 ? 2 : 1) : L > 7 ? 2 : 1, A = seyrek ? [PEN_SEYREK, on, PEN_EV[1], PEN_EV[2]] : kapi ? [on, PEN_EV[1], PEN_EV[2]] : [on, PEN_DUK[0], PEN_EV[1]];
  let iyi = on, n = 0; for (const q of A) { const m = izgaraSayi(L, q[0], q[1]); if (m >= az) return q; if (m > n) { n = m; iyi = q; } }
  return iyi;
};
// Duvarın bir şeridi başka pencere takımıyla çizilir (merdiven, banyo): sütun c'ye gelsin, gölgelendiricinin yüz ortası (s' − nB·P/2) L/2'de kalsın ki
// binanın tonu şeritte değişmesin. { nB, pay }
const seritKod = (P, c, L) => { const k = Math.round((c - L / 2) / (P / 2)); return { nB: Math.abs(k) + 1, pay: c - P / 2 - Math.max(0, k) * P }; };

// Binanın sokak kapısı: { x, z, nx, nz, en, kenar, tur } ya da null. (x, z) kapının duvardaki orta noktası, (nx, nz) dışa bakan birim yön,
// en: önünde boş kalması gereken genişlik (m). tur: 'ev' (ev ya da apartman kapısı) · 'giris' (dükkânların arasındaki apartman kapısı) ·
// 'dukkan' (kapısı vitrinde: x, z vitrinin ortası, en vitrinin boyu). baglam: { yolMesafe } (oyunda dunya.bina.baglam); verilmezse yola
// bakan yüz bilinmez ve en uzun kenar alınır. Hiçbir şeyi değiştirmez; kalıplı yapılarda (bina-kalip.js) null. Uzun tek katlı evde birden çok kapı vardır: hepsi binaKapilari ile.
export const binaKapisi = (tanim, baglam = {}) => binaKapilari(tanim, baglam)[0] ?? null;
export function binaKapilari(tanim, baglam = {}) {
  let p = tanim?.taban;
  if (!p || p.length < 6 || Math.abs(alan(p)) < 2 || kalipVar(tanim.kalip)) return [];
  const ters = alan(p) > 0, nK = p.length / 2, cevir = (k) => (ters ? (nK - 2 - k + nK) % nK : k);
  if (ters) p = tersCevir(p);
  const E = kenarlar(p), on = onYuzler(E, tanim, baglam, cevir), P = sinir(tanim.pAralik, 0.8, 20, 3.2), W = sinir(tanim.pEn, 0.2, 8, 1.2);
  const ver = (e, s, en, tur) => ({ x: e.ax + e.ex * s, z: e.az + e.ez * s, nx: e.nx, nz: e.nz, en, kenar: cevir(e.k), tur });
  if (tanim.dukkan && tanim.tur !== 'cami' && tanim.tur !== 'tarihi') {
    const D = E.filter((e) => on.has(e.k) && e.L >= 2.5), g = tanim.giris != null && tanim.giris !== false ? D.find((e) => e.L >= 9) : null;
    if (g) {
      const n = Math.max(1, Math.round((g.L - 0.6) / 4)), i = Math.min(n, tanim.giris === true ? Math.ceil(n / 2) : Math.max(0, Math.round(tanim.giris)));
      return [ver(g, 0.3 + (i * (g.L - 3)) / n + 1.2, 2.4, 'giris')];
    }
    const u = D.length ? D.reduce((a, b) => (b.L > a.L ? b : a)) : null;
    return u ? [ver(u, u.L / 2, u.L, 'dukkan')] : [];
  }
  const K = [], kk = kapiKenar(E, on, tanim, P, W);
  for (const e of bolumle(E, on, tanim)) {
    if (!on.has(e.k) || izgaraSayi(e.L, P, W) < 1 || !(e.k === kk || e.bolum > 0)) continue;
    const [pP, pW] = yuzPen(tanim, [P, W], e.L, false, true, true), s = kapiS(e.L, pP, pW); K.push(ver(e, s, evMi(tanim) && sundurmaMi(e, s, tanim.bicim, baglam) ? 2.9 : 2, 'ev'));
  }
  return K;
}

// Dükkân cephesini başka modül çizebilir (merkez-cephe.js): T.cesit olmayan binada ya da kanca kurulmadıysa vitrin, kepenk, tabela ve tenteyi binaYap çizer.
let DUKKAN_CIZER = null;
export const dukkanCizerKur = (f) => { DUKKAN_CIZER = f; };

const DEMIR = new Set(['#3d3f42', '#5b4a3a', '#e9e6df', '#4a4c4f', '#e6e3dc']); // demir korkuluk renkleri (varsayilanTanim ve araclar/mahalle-kur.mjs)
const BOLUM_RENK = ['#ddd6c6', '#cfc3a8', '#c9b7a6', '#c4c9c4', '#d8c9a0', '#b9b2a6'];
const DEPO_RENK = ['#2f5f8f', '#1e1f21', '#d8d6cf', '#3f6f5a'];
const BORU = '#2b2a28', GALVANIZ = '#9a9d9b', MERMER_R = '#e6e2da', BETON_R = '#b5b0a6';

// sade: uzak görünüm (LOD) için yalnız duvar, çatı, kubbe/minare; ayrıntı (denizlik, balkon, dükkân, çatı donatısı) yok.
// Pencereler her iki hâlde de gölgelendiricide boyanır (bina-cephe.js): duvar köşeleri pencere ızgarasını taşır.
export function binaYap(tanim, zemin, t, baglam = {}, { sade = false } = {}) {
  const T = {
    ...tanim,
    kat: Math.round(sinir(tanim.kat, 1, 40, 1)), katYuk: sinir(tanim.katYuk, 2, 12, 3), pAralik: sinir(tanim.pAralik, 0.8, 20, 3.2),
    pEn: sinir(tanim.pEn, 0.2, 8, 1.2), pBoy: sinir(tanim.pBoy, 0.2, 6, 1.4), pAlt: sinir(tanim.pAlt, 0, 4, 0.9), dYuk: sinir(tanim.dYuk, 2, 8, 3.8),
    bDer: sinir(tanim.bDer, 0.3, 4, 1.2), bAralik: Math.round(sinir(tanim.bAralik, 1, 8, 2)), egim: sinir(tanim.egim, 2, 60, 22), tasma: sinir(tanim.tasma, 0, 3, 0.4),
  };
  let p = T.taban;
  if (!p || p.length < 6 || Math.abs(alan(p)) < 2) return { tabelalar: [] };
  if (kalipVar(T.kalip)) return kalipYap(T, zemin, t, baglam, sade, { rk, kutu, sekil, geometriMatris, tabanOlcu, binaYap, mobil: !!CEPHE.mobil }); // kendine özgü yapılar (bina-kalip.js)
  const ters = alan(p) > 0, nK = p.length / 2, cevir = (k) => (ters ? (nK - 2 - k + nK) % nK : k);
  if (ters) p = tersCevir(p);
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < p.length; i += 2) { const y = zemin.y(p[i], p[i + 1]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
  const cami = T.tur === 'cami', tarihi = T.tur === 'tarihi';
  const kat = cami ? 1 : T.kat, dukkan = !!T.dukkan && !cami && !tarihi;
  const zYuk = dukkan ? T.dYuk : T.katYuk;
  const E = kenarlar(p), on = onYuzler(E, T, baglam, cevir), tabelalar = [];
  // evin önündeki yer köşelerden yüksekse (yokuş) zemin kat kalkar: pencere altı yerden en az 0,9 m olsun
  const onYer = () => { let y = -Infinity; if (evMi(T) && !dukkan) for (const e of E) if (on.has(e.k)) for (let i = 0; i < 5; i++) y = Math.max(y, zemin.y(e.ax + (e.ex * e.L * i) / 4 + e.nx * 0.8, e.az + (e.ez * e.L * i) / 4 + e.nz * 0.8)); return Math.min(yMax + 1, y + 0.9 - T.pAlt); };
  // onKot: zemin kat, ön yüzün önündeki yerden başlar (arkası yamaca gömülü dükkânlar); yoksa tabanın en yüksek köşesinden
  const onE = T.onKot ? E.filter((e) => on.has(e.k)) : [];
  const kot = onE.length ? onE.reduce((a, e) => a + zemin.y(e.ax, e.az) + zemin.y(e.bx, e.bz), 0) / (2 * onE.length) : Math.max(yMax, onYer()), taban = E.reduce((a, e) => { for (let i = 1, n = Math.ceil(e.L / 3); i < n; i++) a = Math.min(a, zemin.y(e.ax + (e.ex * e.L * i) / n, e.az + (e.ez * e.L * i) / n)); return a; }, yMin) - 0.6, govde = kot + zYuk + (kat - 1) * T.katYuk;
  const duz = T.cati === 'duz' || cami || tarihi;
  const ust = govde + (duz ? 0.5 : 0); // düz çatıda korkuluk duvarı
  const cephe = rk(T.cephe, '#ddd2bd'), zRenk = rk(T.zemin ?? T.cephe, '#cfc4af');
  const sagir = Array.isArray(T.sagir) ? new Set(T.sagir) : null; // sağır (penceresiz) yüzler: tabanın kenar sıraları; sagirRenk: o yüzlerin rengi
  const detay = !sade, mobil = !!CEPHE.mobil;
  let cx0 = 0, cz0 = 0; for (let i = 0; i < p.length; i += 2) { cx0 += p[i]; cz0 += p[i + 1]; } cx0 /= p.length / 2; cz0 /= p.length / 2;
  const rnd = (k) => karistir(cx0, cz0, 60 + k);
  const briketEv = BRIKET_RENK.has(String(T.cephe ?? '').toLowerCase());
  const duvarTip = tarihi ? TIP.TAS : briketEv ? TIP.BRIKET : TIP.SIVA;
  const stil = cami ? 2 : T.tur === 'resmi' ? 1 : (T.tur === 'depo' || tarihi) ? 3 : 0;
  const konut = stil === 0, B = evMi(T) ? T.bicim : null, sayac = detay ? baglam.sayac : null; // B: biçim çeşidi (bicimEkle); yoksa eski düzen
  const sove = konut && T.sove ? rk(T.sove) : null;
  const yarimKat = (T.yarim || B?.yarim) && kat >= 2 && !cami && !tarihi, yarimY = govde - T.katYuk;
  const kapiK = dukkan ? -1 : kapiKenar(E, on, T, T.pAralik, T.pEn); let girisKondu = false;
  // Pencere ön ayarı az harcansın: tek katlıda kat boyu (duvar üst sınırı yeter), balkonsuzda balkon aralığı, tek katlı dükkân yüzünde pencere ölçüsü
  // görüntüyü değiştirmez → ortak kayıt. Yer kalmadıysa (0) sık kullanılan ölçüye düşülür.
  const katY = kat === 1 ? 3 : T.katYuk, zY1 = kat === 1 && konut ? (zYuk <= 3.3 ? 3 : zYuk <= 4.4 ? 4.4 : zYuk) : zYuk, cerK = { '#cfcac0': '#efece6', '#8a7558': '#6b4a36' }[T.cerceve] ?? T.cerceve, kayit = (o) => cepheKayit({ katY, zY: o.dukkan ? zYuk : zY1, bAr: 2, cerceve: cerK, stil: konut && T.temiz ? 1 : stil, ...o }); // kirli beyaz ile beyaz, iki ahşap tonu ortak
  const onBellek = new Map(), onAl = (kapi, dukK, balK, penYok, O = PEN_ON) => {
    const fl = (kapi ? 1 : 0) + (dukK ? 2 : 0) + (balK ? 4 : 0) + (penYok ? 8 : 0) + '|' + O[0] + '|' + O[1];
    let K = onBellek.get(fl);
    if (K === undefined) {
      const bay = { kapi, dukkan: dukK, balkon: balK && kat > 1, penYok, bAr: balK && kat > 1 ? T.bAralik : 2 };
      if (dukK && kat === 1) { O = PEN_DUK[0]; bay.cerceve = '#efece6'; }
      K = kayit({ P: O[0], W: O[1], H: O[2], alt: O[3], ...bay }) || kayit({ P: O[0], W: O[1], H: O[2], alt: O[3], ...bay, cerceve: '#efece6' }) || kayit({ P: O[0], W: 1.3, H: 1.45, alt: 0.9, ...bay, cerceve: '#efece6' });
      onBellek.set(fl, K);
    }
    return K;
  };
  const PEN_ON = [T.pAralik, T.pEn, T.pBoy, T.pAlt], onNorm = E.find((e) => on.has(e.k)) ?? null;
  // duvar dörtgeni: köşeler pencere ızgarasını taşır (K: ön ayar, s' = s − pay, nB, h = y − kot)
  const temiz = cami || tarihi || T.tur === 'resmi' || !!T.temiz; // kör yüzü ve damı yıpranmış çizilmez (bina-cephe.js: K = 0 ve nB > 0 konutun kör yüzü)
  const duvar = (e, y0, y1, c, tip, K, nB, pay, isaret = false, sA = 0, sB = e.L) => {
    if (y1 - y0 < 0.01 || sB - sA < 0.01) return;
    if (!K && temiz) nB = 0;
    const P = (s, y) => { const k = kodUV(K, s - pay, tip, nB, y - kot), x = e.ax + e.ex * s, z = e.az + e.ez * s; return isaret ? t.noktaA(x, y, z, c, k[0], k[1], 0, 0, -1, 0) : t.nokta(x, y, z, c, k[0], k[1]); };
    const v0 = P(sA, y0), v1 = P(sB, y0), v2 = P(sB, y1), v3 = P(sA, y1);
    t.ucgen(v0, v1, v2); t.ucgen(v0, v2, v3);
  };
  const isNoktalari = []; // soba borusu çıkışları (her binada en çok bir)
  const soba = detay && (konut || T.tur === 'depo') && !cami && rnd(1) < 0.4;
  const sobaKenar = soba ? Math.floor(rnd(2) * E.length) : -1;

  for (const e of bolumle(E, on, T)) {
    const onYuz = on.has(e.k), sagirMi = !!sagir?.has(cevir(e.k));
    // yan ve arka yüzün kendi pencere düzeni: ön yüzle aynı, seyrek ya da bir sütunu küçük (banyo)
    const arkaMi = !!onNorm && e.nx * onNorm.nx + e.nz * onNorm.nz < -0.5, yuzT = !B || onYuz || !onNorm ? 0 : arkaMi ? B.arka : B.yan;
    const bolR = e.bolum > 0 && !briketEv ? rk(BOLUM_RENK[Math.floor(rnd(32 + e.bolum) * BOLUM_RENK.length)]) : null; // yan yana evlerin ikincisi, üçüncüsü başka renk
    const yCephe = sagirMi && T.sagirRenk ? rk(T.sagirRenk) : bolR ?? cephe;
    const PO = yuzPen(T, PEN_ON, e.L, yuzT === 1, onYuz && (e.k === kapiK || e.bolum > 0), onYuz), [pP, pW, pH, pA] = PO;
    const nB = izgaraSayi(e.L, pP, pW), pay = (e.L - nB * pP) / 2;
    const kapiBu = onYuz && nB >= 1 && (e.k === kapiK || e.bolum > 0);
    const dukK = dukkan && onYuz && e.L >= 2.5, balK = !!T.balkon && onYuz && !cami, penVar = !!T.pencere && !sagirMi;
    const K = nB >= 1 && (penVar || kapiBu) ? onAl(kapiBu, dukK, balK, !penVar, PO) : 0;
    // merdiven boşluğu: üç ve daha çok katlıda sokak kapısının üstündeki sütunda kat arası küçük pencere (balkon ve büyük pencere yok)
    const sM = pay + (Math.floor(nB / 2) + 0.5) * pP, merd = !!B && kapiBu && penVar && kat >= 3 && !yarimKat && nB >= 3 && sM > 1.4 && e.L - sM > 1.4;
    const gomulu = !!B && !!T.onKot && !onYuz && Math.min(zemin.y(e.ax, e.az), zemin.y(e.bx, e.bz)) > kot + pA; // boydan boya yamaca gömülü zemin katta pencere toprağın içinde kalmasın
    // banyo penceresi (yakın hâlde, en az üç sütunlu yüzde): baştaki ya da sondaki sütun; o sütunun büyük penceresinin yerine geçer, şerit duvarın ucuna kadar gider
    const kuI = detay && yuzT === 2 && penVar && nB >= 3 ? (rnd(33 + e.k) < 0.5 ? 0 : nB - 1) : -1, kuO = pay + (kuI + 0.5) * pP, kuC = e.L / 2 + Math.round((kuO - e.L / 2) / (PEN_KUCUK[0] / 2)) * (PEN_KUCUK[0] / 2);
    const Kk = kuI >= 0 && kuC > 0.6 && kuC < e.L - 0.6 ? onAl(false, false, false, false, PEN_KUCUK) : 0, kuS = seritKod(PEN_KUCUK[0], kuC, e.L), kuX = kuI ? Math.min(kuO - pW / 2, kuC - 0.45) - 0.1 : Math.max(kuO + pW / 2, kuC + 0.45) + 0.1;
    const yuzDuvar = (y0, y1, c, tip, isaret) => { // bütün yüz, varsa banyo şeridiyle
      if (!Kk) return duvar(e, y0, y1, c, tip, K, nB, pay, isaret);
      duvar(e, y0, y1, c, tip, K, nB, pay, isaret, kuI ? 0 : kuX, kuI ? kuX : e.L); duvar(e, y0, y1, c, tip, Kk, kuS.nB, kuS.pay, isaret, kuI ? kuX : 0, kuI ? e.L : kuX);
    };
    const zR = sagirMi || yCephe !== cephe ? (bolR ? bolR.clone().multiplyScalar(0.9) : yCephe) : onYuz || !dukkan ? zRenk : cephe;
    if (gomulu) duvar(e, taban, kot + zYuk, zR, duvarTip, 0, nB, pay); else yuzDuvar(taban, kot + zYuk, zR, duvarTip, detay && dukK);
    if (yarimKat) { yuzDuvar(kot + zYuk, yarimY, cephe, duvarTip); yuzDuvar(yarimY, ust, rk('#9b968e'), TIP.BOS); }
    else if (merd) {
      const Km = kayit({ P: 2.4, W: 0.9, H: 1.0, alt: 0.1, cerceve: '#efece6' }) || K, mS = seritKod(2.4, sM, e.L);
      duvar(e, kot + zYuk, ust, yCephe, duvarTip, K, nB, pay, false, 0, sM - 1.2); duvar(e, kot + zYuk, ust, yCephe, duvarTip, Km, mS.nB, mS.pay, false, sM - 1.2, sM + 1.2); duvar(e, kot + zYuk, ust, yCephe, duvarTip, K, nB, pay, false, sM + 1.2, e.L);
    } else yuzDuvar(kot + zYuk, ust, yCephe, duvarTip);
    if (!detay) continue;
    if (sove && e.L > 2) {
      const bas = dukK ? kot + zYuk : kot;
      const bit = duz ? ust : govde;
      kutu(t, e, -0.09, e.L + 0.09, 0, 0.19, bit - 0.29, bit, sove, true, TIP.SIVA, kot);
      for (const a of [0, e.L - 0.24])
        kutu(t, e, a, a + 0.24, 0, 0.085, bas, bit - 0.29, sove, false, TIP.SIVA, kot);
      if (onYuz) {
        const a = e.L - 0.13;
        kutu(t, e, a - 0.05, a + 0.05, 0.09, 0.2, taban, bit, rk(YENI ? ['#7d7a74', '#8f8b83', '#696660'][Math.floor(rnd(44) * 3)] : '#515354'), true, TIP.METAL, kot);
        for (let y = bas + 0.6; y < bit; y += T.katYuk)
          kutu(t, e, a - 0.065, a + 0.065, 0.08, 0.216, y, y + 0.06, rk('#969799'), true, TIP.METAL, kot);
      }
    }
    if (B && briketEv && !(dukK && kat === 1)) { // sıvasız briket: köşe kolonları, uzun duvarda ara kolon, kat ve dam hatılı (beton)
      const C = rk(rnd(30) < 0.5 ? '#aaa69c' : '#99958c'), y0 = dukK ? kot + zYuk : taban, ek = !dukK && e.L > 9 ? [e.L * (0.4 + 0.2 * rnd(31)) - 0.13] : [], bos = (a) => !penVar || nB < 1 || Math.abs(((a + 0.13 - pay) / pP) - Math.round((a + 0.13 - pay) / pP)) * pP < (pP - pW) / 2 - 0.18;
      for (const a of [0, e.L - 0.26, ...ek.filter(bos)]) yuz(t, e, a, a + 0.26, y0, govde, 0.012, C, TIP.BETON, kot);
      yuz(t, e, 0, e.L, govde - 0.26, govde, 0.016, C, TIP.BETON, kot); if (kat > 1 && !T.silme && !dukK) yuz(t, e, 0, e.L, kot + zYuk - 0.2, kot + zYuk + 0.05, 0.016, C, TIP.BETON, kot);
    }
    if (YENI && B && dukK && kat > 1 && !T.silme && !briketEv) kutu(t, e, 0, e.L, 0, 0.13, kot + zYuk + 0.02, kot + zYuk + 0.19, rk(BETON_R).clone().lerp(yCephe, 0.55), true, TIP.SIVA, kot, true); // dükkân üstü döşeme alnı: gölgesi cepheyi ikiye böler
    if (T.silme) for (let f = 1; f < kat; f++) { const y = kot + zYuk + (f - 1) * T.katYuk; kutu(t, e, 0, e.L, 0, 0.06, y - 0.12, y + 0.08, rk(T.silmeRenk, '#bbb'), true, TIP.SIVA, kot, true); }
    // düz dam: korkuluk duvarının iç yüzü ve üst kapağı
    if (duz && !cami && !e.bolum) {
      const q = e.tam ?? e;
      yuz(t, { ...q, ax: q.bx, az: q.bz, ex: -q.ex, ez: -q.ez, nx: -q.nx, nz: -q.nz }, 0.2, q.L - 0.2, govde, ust, 0.2, cephe, duvarTip, kot);
      kutu(t, q, 0, q.L, -0.2, 0.02, ust, ust + 0.06, rk(BETON_R), false, TIP.BETON, kot);
    }
    if (T.depoKapi && T.tur === 'depo' && kapiBu && zYuk > 2.9 && e.L > 7.5) { // depo, ahır: sürgülü sac kapı (küçük kapının yanında)
      const w = Math.min(3, e.L * 0.34), a = sM + 1 + w < e.L - 0.3 ? sM + 1 : 0.3, y1 = kot + Math.min(3, zYuk - 0.4), c = rk(['#6f7f86', '#8c5444', '#3f6f5a', '#a9aca8'][T.depoKapi - 1]);
      if (a + w < sM - 0.7 || a > sM) { yerelYuz(t, (s, b) => [e.ax + e.ex * s + e.nx * 0.05, b, e.az + e.ez * s + e.nz * 0.05, s], a, a + w, kot + 0.02, y1, c, TIP.KEPENK, kot); kutu(t, e, a - 0.15, a + w + 0.15, 0, 0.12, y1, y1 + 0.12, rk('#55595b'), true, TIP.METAL, kot, true); }
    }

    // dükkân cephesi: vitrin (içi gölgelendiricide), kepenk kutusu, yarı inik kepenk (yeni kasabada az iner: raflar görünsün), tabela, çizgili tente
    if (dukK) {
      const parca = Math.max(1, Math.round((e.L - 0.6) / 4)), vy0 = kot + 0.15, vy1 = kot + zYuk - 0.95;
      // apartman girişi (tanımda giris: true ya da önündeki dükkân sayısı): dükkânların arasında 2,4 m'lik kapı bölmesi; binada bir kez
      const gir = !girisKondu && T.giris != null && T.giris !== false && e.L >= 9 ? Math.min(parca, T.giris === true ? Math.ceil(parca / 2) : Math.max(0, Math.round(T.giris))) : -1;
      const gEn = gir >= 0 ? 2.4 : 0, w = (e.L - 0.6 - gEn) / parca;
      if (gir >= 0) { girisKondu = true; apartmanGirisi(t, e, 0.3 + gir * w, gEn, kot, zYuk, zemin, sove ?? rk(T.cerceve, '#efece6')); }
      const Q = (o) => (a, b) => [e.ax + e.ex * a + e.nx * o, b, e.az + e.ez * a + e.nz * o, a];
      const cizildi = T.cesit && DUKKAN_CIZER ? DUKKAN_CIZER(t, e, T, { k: cevir(e.k), kot, zYuk, kat, govde, ust, duz, gir, gEn, w, parca, nB, pay, zemin, baglam, mobil, rk, kutu, yuz, yerelYuz, geometriMatris, sekil }) : false;
      if (!cizildi) {
      for (let i = 0; i < parca; i++) {
        const gKay = gir >= 0 && i >= gir ? gEn : 0, a0 = 0.3 + i * w + gKay + 0.15, a1 = 0.3 + (i + 1) * w + gKay - 0.15;
        const [vx, , vz] = Q(0)((a0 + a1) / 2, 0), vAd = VITRIN_RESIM ? tabelaAdi(tanim, vx, vz, e.nx, e.nz) ?? (T.levha != null && T.levha >= 0 ? LEVHALAR[T.levha % LEVHALAR.length] : null) : null; // camın içi tabeladaki işe göre
        yerelYuz(t, Q(0.05), a0, a1, vy0, vy1, (vAd && vitrinRenk(vAd, vx, vz)) || rk(T.vitrin, '#3a4a55'), TIP.VITRIN, kot);
        if (karistir(cx0 + i, cz0, 71) < 0.3) { const k = YENI ? 0.1 + 0.2 * karistir(cz0, cx0 + i, 72) : 0.25 + 0.6 * karistir(cz0, cx0 + i, 72); yerelYuz(t, Q(0.08), a0 - 0.05, a1 + 0.05, vy1 - (vy1 - vy0) * k, vy1, rk(T.kepenk, '#9aa3a8'), TIP.KEPENK, kot); }
      }
      kutu(t, e, 0.3, e.L - 0.3, 0, 0.12, kot + zYuk - 0.95, kot + zYuk - 0.75, rk(T.kepenk, '#9aa3a8'), true, TIP.METAL, kot);
      const tBoy = sinir(T.tabelaBoy ?? NaN, 0.3, 2, 0.5); // tabela yazısının boyu (m); büyük tabela yukarı doğru büyür
      kutu(t, e, 0.4, e.L - 0.4, 0, 0.16, kot + zYuk - 0.72, kot + zYuk - 0.62 + tBoy, rk(T.tabelaRenk, '#9b2d20'), false, YENI && !DOGU ? TIP.PVC : 0, kot); // türsüz koyu levha gece cam sanılıp yanıyordu (zaman.js)
      if (!T.tabela && T.levha != null && T.levha >= 0) { // yazılı levha yüzü (atlas hücresi), en çok 4,6 m
        const [u0, v0, u1, v1] = levhaUV(T.levha % LEVHALAR.length, T.levhaDuzen ?? 0), gen = Math.min(e.L - 1.0, 4.6), s0 = gir > 0 && gir * w >= gen ? 0.3 + (gir * w - gen) / 2 : (e.L - gen) / 2, B = rk('#ffffff'); // giriş varsa levha kapının değil dükkânın üstünde
        const P = (q, y, u, v) => t.nokta(e.ax + e.ex * q + e.nx * 0.165, y, e.az + e.ez * q + e.nz * 0.165, B, u, v);
        const a = P(s0, kot + zYuk - 0.69, u0, v0), b = P(s0 + gen, kot + zYuk - 0.69, u1, v0), c = P(s0 + gen, kot + zYuk - 0.15, u1, v1), d = P(s0, kot + zYuk - 0.15, u0, v1);
        t.ucgen(a, b, c); t.ucgen(a, c, d);
      }
      if (T.tabela) {
        const s = e.L / 2;
        tabelalar.push({ x: e.ax + e.ex * s + e.nx * 0.17, y: kot + zYuk - 0.67 + tBoy / 2, z: e.az + e.ez * s + e.nz * 0.17, nx: e.nx, nz: e.nz, en: e.L - 1.0, boy: tBoy, yazi: T.tabela, renk: T.tabelaRenk, yaziRenk: T.yaziRenk });
      }
      if (T.tente) { // eğik tente: duvardan 1,4 m dışarı, 0,5 m aşağı; iki yüzlü, çizgili
        const c = rk(T.tenteRenk, '#c0503d'), y0 = kot + zYuk - 0.98;
        const Q2 = (a, b) => { const o = b * 1.4; return [e.ax + e.ex * a + e.nx * o, y0 - b * 0.5, e.az + e.ez * a + e.nz * o, a]; };
        for (const yon of [1, -1]) {
          const v = [[0.4, 0], [e.L - 0.4, 0], [e.L - 0.4, 1], [0.4, 1]].map(([a, b]) => { const [x, y, z, s] = Q2(a, b); const [uu, vv] = kodUV(0, s, TIP.TENTE, 0, y - kot); return t.noktaA(x, y, z, c, uu, vv, a, b, e.L, 1); });
          t.yonlu(v[0], v[1], v[2], e.nx * 0.3 * yon, yon, e.nz * 0.3 * yon); t.yonlu(v[0], v[2], v[3], e.nx * 0.3 * yon, yon, e.nz * 0.3 * yon);
        }
      }
      }
    }

    // pencere çevresi geometrisi (boyalı pencerelerle aynı yerler): denizlik + panjur kutusu (bilgisayarda),
    // balkon, kapı saçağı, soba borusu ve isi
    if (nB < 1 || (!penVar && !kapiBu)) continue;
    // çıkma: apartmanın üst katlarında sokağa taşan oda (birinci kattan dama kadar). Duvarın önüne aynı pencere düzeniyle ikinci bir yüz konur; o sütunun denizliği, sövesi, kliması da öne gelir
    const cik = new Set(), cikO = duz ? 0.55 : Math.min(0.34, T.tasma - 0.05), eC = { ...e, ax: e.ax + e.nx * cikO, az: e.az + e.nz * cikO, bx: e.bx + e.nx * cikO, bz: e.bz + e.nz * cikO };
    if (YENI && B && onYuz && penVar && !e.bolum && dukK && kat >= 3 && nB >= 3 && (T.cikma || (!T.bolme && rnd(41) < 0.86)) && !T.ustYapi && cikO > 0.2 && !briketEv) {
      const olur = (i) => i >= 0 && i < nB && i !== kuI && !(merd && i === Math.floor(nB / 2)) && !(balK && (T.bAralik < 2 || i % T.bAralik === 0)), tek = rnd(42) < 0.5;
      for (let i = 0; i < nB; i++) if (olur(i) && (balK || (tek ? i > 0 && i < nB - 1 : i % 3 !== 2))) cik.add(i);
      const y0 = kot + zYuk + (T.balkon ? -0.12 : 0.42), yU = yarimKat ? yarimY : govde, renkC = rnd(43) < 0.45 ? yCephe.clone().lerp(sove ?? rk('#efe9dc'), 0.7) : yCephe; // balkonsuz cephede tabela kat çizgisini aşar: çıkma onun üstünden başlar
      for (let i = 0; i < nB; i++) { if (!cik.has(i)) continue; let j = i; while (cik.has(j + 1)) j++;
        const sA = Math.max(0.32, pay + i * pP), sB = Math.min(e.L - 0.32, pay + (j + 1) * pP);
        duvar(eC, y0, yU, renkC, duvarTip, K, nB, pay, false, sA, sB); // ön yüz
        kutu(t, e, sA, sB, 0, cikO - 0.03, y0, yU, renkC, false, TIP.SIVA, kot, true); // yanlar
        kutu(t, e, sA - 0.04, sB + 0.04, 0, cikO + 0.04, y0 - 0.06, y0 + 0.1, rk(BETON_R).clone().lerp(cephe, 0.5), true, TIP.BETON, kot, true); // döşeme alnı
        if (duz || yarimKat) kutu(t, e, sA - 0.05, sB + 0.05, 0, cikO + 0.06, yU - 0.06, yU + 0.1, sove ?? rk(BETON_R), true, TIP.BETON, kot, true); // üst kapak
        sayac?.('çıkma'); i = j; }
    }
    const eD = e;
    for (let f = 0; f < kat; f++) {
      if (f === 0 && (dukK || gomulu)) continue;
      const yT = f === 0 ? kot : kot + zYuk + (f - 1) * T.katYuk, fH = f === 0 ? zYuk : T.katYuk;
      const bosKat = yarimKat && f === kat - 1;
      for (let i = 0; i < nB; i++) {
        const e = f && !bosKat && cik.has(i) ? eC : eD, s = pay + (i + 0.5) * pP;
        if (merd && f && i === Math.floor(nB / 2)) { if (!mobil) kutu(t, e, s - 0.55, s + 0.55, 0, 0.09, yT + 0.045, yT + 0.1, rk(MERMER_R), false, TIP.MERMER, kot, true); continue; } // merdiven penceresinin denizliği
        if (f === 0 && kapiBu && i === Math.floor(nB / 2)) { // kapı saçağı
          const ky = yT + Math.min(2.2, fH - 0.3);
          if (B) { evGirisi(t, e, s, ky, { T, B, kot, zemin, baglam, sove, cephe, mobil, sayac }); continue; }
          if (sove) {
            for (const a of [s - 0.83, s + 0.68])
              kutu(t, e, a, a + 0.15, 0, 0.19, kot, ky + 0.2, sove, false, TIP.SIVA, kot);
            kutu(t, e, s - 0.91, s + 0.91, 0, 0.93, ky + 0.12, ky + 0.21, sove, true, TIP.METAL, kot);
            kutu(t, e, s + 0.7, s + 0.8, 0.19, 0.22, kot + 1.25, kot + 1.5, rk('#b4b2ab'), true, TIP.METAL, kot);
            // Eğimli arsada sahanlıktan zemine kadar in.
            for (let j = 0; j < 16; j++) {
              const d = 0.94 + j * 0.31, y = kot - j * 0.17;
              const yer = zemin.y(e.ax + e.ex * s + e.nx * d, e.az + e.ez * s + e.nz * d);
              if (yer >= y) break;
              kutu(t, e, s - 1, s + 1, j ? d - 0.31 : 0, d, yer - 0.36, y, rk('#b2aaa0'), false, TIP.BETON, kot);
            }
          }
          kutu(t, e, s - 0.85, s + 0.85, 0, 0.85, ky + 0.2, ky + 0.32, rk(BETON_R), true, TIP.BETON, kot);
          continue;
        }
        if (!penVar) continue;
        if (Kk && i === kuI) { // banyo penceresi: sövesi ve denizliği kendi boyunda
          if (mobil || bosKat) continue;
          const [, w2, h2, a2] = PEN_KUCUK, w = w2 / 2, y0 = yT + a2, c = sove && B.sove !== 1 ? rk('#eae4d9') : null;
          kutu(t, e, kuC - w - 0.06, kuC + w + 0.06, 0, 0.08, y0 - 0.045, y0, rk(MERMER_R), false, TIP.MERMER, kot, true);
          if (c) { kutu(t, e, kuC - w - 0.05, kuC + w + 0.05, 0, 0.06, y0 + h2, y0 + h2 + 0.07, c, true, TIP.SIVA, kot, true); if (B.sove !== 2) for (const a of [kuC - w - 0.05, kuC + w]) kutu(t, e, a, a + 0.05, 0, 0.05, y0, y0 + h2, c, false, TIP.SIVA, kot, true); }
          continue;
        }
        const balkon = balK && f >= 1 && i % T.bAralik === 0;
        const y0 = yT + pA, y1 = Math.min(yT + pA + pH, yT + fH - 0.2), w = pW / 2;
        if (balkon && B) {
          let s0 = Math.max(0.1, s - pP * 0.45), s1 = Math.min(e.L - 0.1, s + pP * 0.45);
          if (B.kose) { if (i === 0 && s0 < 1.6) s0 = 0.03; if (i === nB - 1 && e.L - s1 < 1.6) s1 = e.L - 0.03; } // köşe balkonu: binanın köşesine kadar
          evBalkonu(t, e, s0, s1, { T, B, kot, yT, fH, f, i, son: f === kat - 1, govde, sove, solda: i < nB / 2, cephe, mobil, kayit, rs: (k) => karistir(cx0 + e.k * 3.7 + s, cz0 + f * 5.3, 120 + k), sayac });
          continue;
        }
        if (balkon) {
          const s0 = Math.max(0.1, s - T.pAralik * 0.45), s1 = Math.min(e.L - 0.1, s + T.pAralik * 0.45), d = T.bDer, kc = rk(T.korkuluk, '#4a4a4a');
          if (sove) {
            const sol = i < nB / 2, a = sol ? s0 : s1 - 0.16;
            kutu(t, e, a, a + 0.16, 0, d + 0.06, yT - 0.16, yT + fH - 0.16, sove, true, TIP.SIVA, kot);
            kutu(t, e, s0, s1, d, d + 0.055, yT - 0.17, yT + 0.03, sove, true, TIP.SIVA, kot);
            if (f === kat - 1)
              kutu(t, e, s0, s1, 0, d + 0.1, govde - 0.16, govde, sove, true, TIP.BETON, kot);
          }
          kutu(t, e, s0, s1, 0, d, yT - 0.15, yT + 0.02, rk(BETON_R).clone().lerp(cephe, 0.4), true, TIP.BETON, kot); // döşeme
          if (DEMIR.has(String(T.korkuluk).toLowerCase())) { // demir korkuluk: çubuklar gölgelendiricide (çift yüz)
            yerelYuz(t, (a, b) => [e.ax + e.ex * a + e.nx * (d - 0.03), b, e.az + e.ez * a + e.nz * (d - 0.03), a], s0, s1, yT + 0.02, yT + 1.0, kc, TIP.KORKULUK, kot, true, e.nx, e.nz);
            for (const sY of [s0 + 0.02, s1 - 0.02]) yerelYuz(t, (a, b) => [e.ax + e.ex * sY + e.nx * a, b, e.az + e.ez * sY + e.nz * a, sY], 0, d - 0.03, yT + 0.02, yT + 1.0, kc, TIP.KORKULUK, kot, true, e.ex, e.ez);
            kutu(t, e, s0, s1, d - 0.06, d, yT + 0.98, yT + 1.03, kc, true, TIP.METAL, kot); // küpeşte
          } else { // sıvalı dolu korkuluk
            const sol = i < nB / 2, k0 = sove && sol ? s0 + 0.015 : s0, k1 = sove && !sol ? s1 - 0.015 : s1;
            kutu(t, e, k0, k1, d - 0.1, d, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
            kutu(t, e, k0, k0 + 0.1, 0, d - 0.1, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
            kutu(t, e, k1 - 0.1, k1, 0, d - 0.1, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
          }
          if (!mobil && konut && karistir(cx0 + s, cz0 + f, 73) < 0.55) { // saksılar
            const n = 1 + Math.floor(karistir(cz0 + f, cx0 + s, 74) * 3);
            for (let k = 0; k < n; k++) { const sk = s0 + 0.3 + (s1 - s0 - 0.6) * ((k + 0.5) / n); kutu(t, e, sk - 0.12, sk + 0.12, d - 0.32, d - 0.1, yT + 0.02, yT + 0.24, rk('#a4532f'), false); kutu(t, e, sk - 0.1, sk + 0.1, d - 0.3, d - 0.12, yT + 0.24, yT + 0.42, rk(k % 2 ? '#3d6b2c' : '#5b7f2e'), false); }
          }
          continue;
        }
        if (sove && !bosKat && (onYuz || !mobil) && !(B?.sove === 1)) {
          const renk = onYuz && i % 2 === 0 ? sove : rk('#eae4d9');
          if (B?.sove !== 2) for (const a of [s - w - 0.115, s + w])
            kutu(t, e, a, a + 0.115, 0, 0.115, y0 - 0.07, y1, renk, false, TIP.SIVA, kot, true);
          kutu(t, e, s - w - 0.14, s + w + 0.14, 0, 0.146, y1, y1 + 0.19, renk, true, TIP.SIVA, kot, true);
          kutu(t, e, s - w - 0.16, s + w + 0.16, 0, 0.18, y0 - 0.09, y0, rk(MERMER_R), true, TIP.MERMER, kot, true);
        } else if (!mobil && !bosKat) {
          kutu(t, e, s - w - 0.1, s + w + 0.1, 0, 0.09, y0 - 0.055, y0, rk(MERMER_R), false, TIP.MERMER, kot, true); // denizlik
          if (konut) kutu(t, e, s - w - 0.03, s + w + 0.03, 0, 0.1, y1, y1 + 0.2, rk(T.cerceve, '#efece6'), true, TIP.PVC, kot, true); // panjur kutusu
        }
        // pencere altında klima dış ünitesi: apartmanın üst katlarında tek tük (gövde, pervane ızgarası; bilgisayarda ayağı ve hortumu)
        if (YENI && konut && f && kat > 1 && !bosKat && !T.temiz && pA > 0.72 && (onYuz || !mobil) && karistir(e.ax * 1.3 + i * 7.1, e.az + f * 3.7, 205) < 0.15) klimaUnite(t, e, s + (karistir(e.az + i, f + e.ax, 206) - 0.5) * (pP - 1.1), yT + 0.1, kot, mobil, sayac);
        if (B?.demir && f === 0 && !mobil && !bosKat) parmaklik(t, e, s, w, y0, y1, rk(DEMIR_RENK[Math.floor(rnd(9) * 3)]), kot, sayac);
        // soba borusu: pencerenin yanından duvara girer, yukarı çıkar; üstünde is
        const paye = pP - pW;
        if (e.k === E[sobaKenar]?.k && !Kk && !isNoktalari.length && !bosKat && paye > 0.9 && i === Math.min(nB - 1, Math.floor(rnd(3) * nB)) && f === Math.min(kat - 1, Math.floor(rnd(4) * Math.min(kat, 3)))) {
          const sp = Math.min(e.L - 0.45, s + w + paye / 2), cy = yT + fH * 0.72;
          isNoktalari.push([sp, cy]);
          const bx = e.ax + e.ex * sp, bz = e.az + e.ez * sp, yon = Math.atan2(e.nx, e.nz), B = rk(BORU);
          geometriMatris(t, new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6).rotateX(Math.PI / 2), bx + e.nx * 0.2, cy, bz + e.nz * 0.2, 0, yon, 0, B);
          geometriMatris(t, new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), bx + e.nx * 0.4, cy + 0.44, bz + e.nz * 0.4, 0, 0, 0, B);
          geometriMatris(t, new THREE.ConeGeometry(0.14, 0.12, 6), bx + e.nx * 0.4, cy + 0.98, bz + e.nz * 0.4, 0, 0, 0, B);
          if (duvarTip === TIP.SIVA) yerelYuz(t, (a, b) => [e.ax + e.ex * a + e.nx * 0.02, b, e.az + e.ez * a + e.nz * 0.02, a - pay], sp - 0.4, sp + 0.4, cy + 0.1, cy + 1.7, f === 0 && !dukkan ? zRenk : yCephe, TIP.IS, kot, false, 0, 0, K, nB); // duvarın K ve nB'siyle: binanın tonu aynı olsun
        }
      }
    }
  }

  // çatı
  const catiRenk = B ? rk(T.catiRenk, '#8f8a84').clone().multiplyScalar(0.94 + 0.12 * rnd(10)) : rk(T.catiRenk, '#8f8a84'), O = tabanOlcu(p);
  const dikdortgen = Math.abs(alan(p)) / Math.max(1e-6, O.en * O.boy) > 0.82;
  const r = (O.aci * Math.PI) / 180, ux = Math.cos(r), uz = Math.sin(r), vx = -uz, vz = ux;
  // elle çizilmiş köşeli taban: çatı dikdörtgen değil tabanın kendi köşelerinden yükselir (yoksa saçak duvardan metrelerce taşar)
  const kirik = !duz && !cami && !tarihi && T.mahalle && (p.length !== 8 || Math.abs(alan(p)) / Math.max(1e-6, O.en * O.boy) < 0.965) ? cokgenCati(p, O.en / 2) : null;
  let damY = null; // eğik çatının (x, z)'deki yüksekliği: baca, güneş enerjisi, çanak ayağı buna oturur
  // sac damın kodu: h saçaktan yukarı eğim boyunca metre, nB eğim boyu × 5; resmî yapı ve camide h = 1, nB = 0 (temiz dam)
  const damNB = (boy) => (temiz ? 0 : Math.max(1, Math.round(boy * 5))), damH = (h) => (temiz ? 1 : h);
  const alinR = B ? (rnd(11) < 0.5 ? catiRenk.clone().multiplyScalar(0.72) : rk(rnd(11) < 0.8 ? '#d9d6cc' : '#6b5240')) : null; // saçak alnı: çatının koyusu, beyaz ya da ahşap
  if (kirik) {
    const D = halkaKay(p, -T.tasma), I = kirik.p, yI = ust + kirik.d * Math.tan((T.egim * Math.PI) / 180), n = p.length / 2, alt = catiRenk.clone().multiplyScalar(0.6);
    const eB = Math.hypot(kirik.d + T.tasma, yI - ust), eN = damNB(eB);
    for (let i = 0; i < n; i++) { // her kenardan bir eğik yüz; sac olukları eğim yönünde
      const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez) || 1, k = (x, z) => ((x - p[i * 2]) * ex + (z - p[i * 2 + 1]) * ez) / L, y = (Q, m, yy) => { const [u, v] = kodUV(0, k(Q[m * 2], Q[m * 2 + 1]) + 100, TIP.SAC, eN, damH(Q === I ? eB : 0)); return t.nokta(Q[m * 2], yy, Q[m * 2 + 1], catiRenk, u, v); };
      const a = y(D, i, ust), b = y(D, j, ust), c = y(I, j, yI), d = y(I, i, yI); t.yonlu(a, b, c, 0, 1, 0); t.yonlu(a, c, d, 0, 1, 0);
      if (YENI && L < 4.2) { // cephedeki küçük basamak: damda ışın gibi ayrı bir şerit parlamasın, iki yanındaki eğimin ışığını ve oluk yönünü alır
        const o = (i + n - 1) % n, q = (j + 1) % n, ax = p[i * 2] - p[o * 2], az = p[i * 2 + 1] - p[o * 2 + 1], bx = p[q * 2] - p[j * 2], bz = p[q * 2 + 1] - p[j * 2 + 1], la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
        if ((ax * bx + az * bz) / (la * lb) > 0.94) { const s = alan(p) > 0 ? 1 : -1, dx = (az / la + bz / lb) * s, dz = -(ax / la + bx / lb) * s, dl = Math.hypot(dx, dz), Y = yI - ust, X = kirik.d + T.tasma, h = Math.hypot(X, Y); for (const k of [a, b, c, d]) (t.yN ??= []).push([k, ((dx / dl) * Y) / h, X / h, ((dz / dl) * Y) / h]); }
      }
    }
    for (const [Q, yy, ren, tip, yon] of [[I, yI, catiRenk, TIP.SAC, 1], [D, ust - 0.02, alt, TIP.BETON, -1]]) { // üst düzlük ve saçak altı
      const v2 = [], bas = t.n; for (let i = 0; i < Q.length; i += 2) { v2.push(new THREE.Vector2(Q[i], Q[i + 1])); const [u, v] = kodUV(0, (Q[i] - cx0) * ux + (Q[i + 1] - cz0) * uz + 100, tip, 0, damH(0)); t.nokta(Q[i], yy, Q[i + 1], ren, u, v); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2, [])) t.yonlu(bas + a, bas + b, bas + c, 0, yon, 0);
    }
    damY = (x, z) => ust + (yI - ust) * Math.min(1, (icUzak(x, z, p) + T.tasma) / (kirik.d + T.tasma));
    if (B && detay && T.tasma > 0.05 && !T.alinli) { // saçak alnı; bilgisayarda en uzun kenarda oluk, iki köşede iniş borusu
      const G = rk(GALVANIZ), DE = kenarlar(D), uzunE = DE.reduce((a, b) => (b.L > a.L ? b : a));
      for (const e of DE) yuz(t, e, 0, e.L, ust - 0.17, ust + 0.02, 0.004, alinR, TIP.METAL, kot);
      if (!mobil) { kutu(t, uzunE, 0, uzunE.L, 0.005, 0.12, ust - 0.12, ust - 0.02, G, true, TIP.METAL, kot, true); for (const e of [...E].sort((a, b) => b.L - a.L).slice(0, 2)) dikBoru(t, e.ax + e.ex * 0.14 + e.nx * 0.07, e.az + e.ez * 0.14 + e.nz * 0.07, kot - 0.1, ust - 0.03, 0.045, 5, G); }
    }
  } else if (T.cati === 'tek' && dikdortgen && !duz) { // tek eğim: alçak kenardan yüksek kenara; yüksek yanın üstü ve iki yan üçgen duvar
    const g = rnd(12) < 0.5 ? 1 : -1, tn = Math.tan((sinir(T.egim, 4, 13, 10) * Math.PI) / 180), hu = O.boy / 2, hv = O.en / 2, s = T.tasma * 0.7, alt = catiRenk.clone().multiplyScalar(0.6), yB = (b) => ust + (hv + b * g) * tn, eC = Math.hypot(1, tn), eN = damNB(2 * (hv + s) * eC);
    const W = (a, b) => [O.cx + ux * a + vx * b, O.cz + uz * a + vz * b], N4 = (a, b, y, c, tip) => { const [x, z] = W(a, b), [u, v] = tip === TIP.SIVA || tip === TIP.BRIKET ? kodUV(0, a + 60, tip, 0, y - kot) : kodUV(0, a + 100, tip, tip === TIP.SAC ? eN : 0, damH((hv + s + b * g) * eC)); return t.nokta(x, y, z, c, u, v); };
    for (const [dy, c, tip, yon] of [[0.02, catiRenk, TIP.SAC, 1], [-0.05, alt, TIP.BETON, -1]]) { const v = [[-hu - s, -hv - s], [hu + s, -hv - s], [hu + s, hv + s], [-hu - s, hv + s]].map(([a, b]) => N4(a, b, yB(b) + dy, c, tip)); t.yonlu(v[0], v[1], v[2], 0, yon, 0); t.yonlu(v[0], v[2], v[3], 0, yon, 0); }
    const yk = hv * g, Y1 = yB(yk), q = [N4(-hu, yk, ust, cephe, duvarTip), N4(hu, yk, ust, cephe, duvarTip), N4(hu, yk, Y1, cephe, duvarTip), N4(-hu, yk, Y1, cephe, duvarTip)]; t.yonlu(q[0], q[1], q[2], vx * g, 0, vz * g); t.yonlu(q[0], q[2], q[3], vx * g, 0, vz * g);
    for (const a of [-hu, hu]) { const k = [N4(a, -hv * g, ust, cephe, duvarTip), N4(a, yk, ust, cephe, duvarTip), N4(a, yk, Y1, cephe, duvarTip)]; t.yonlu(k[0], k[1], k[2], ux * a, 0, uz * a); }
    damY = (x, z) => yB((x - O.cx) * vx + (z - O.cz) * vz) + 0.02;
    if (detay) { const b = (-hv - s) * g, yA = yB(b), e = kenarDik(O, ux, uz, vx, vz, -hu - s, hu + s, b, -g); yuz(t, e, 0, e.L, yA - 0.14, yA + 0.02, 0.004, alinR ?? alt, TIP.METAL, kot); if (!mobil) kutu(t, e, 0, e.L, 0.005, 0.11, yA - 0.12, yA - 0.03, rk(GALVANIZ), true, TIP.METAL, kot, true); }
  } else if (duz || !dikdortgen) {
    const v2 = []; for (let i = 0; i < p.length; i += 2) v2.push(new THREE.Vector2(p[i], p[i + 1]));
    const yuzler = THREE.ShapeUtils.triangulateShape(v2, []), bas = t.n, yC = duz ? govde : ust;
    const damR = duz && !cami && !tarihi ? catiRenk.clone().lerp(rk('#8a857d'), 0.78) : catiRenk;
    for (let i = 0; i < p.length; i += 2) { const dx = p[i] - cx0, dz = p[i + 1] - cz0, [u, v] = kodUV(0, dx * ux + dz * uz + 100, TIP.DAM, 0, dx * vx + dz * vz + 45); t.nokta(p[i], yC, p[i + 1], damR, u, v); }
    for (const [a, b, c] of yuzler) t.yonlu(bas + a, bas + b, bas + c, 0, 1, 0);
  } else {
    const hu = O.boy / 2 + T.tasma, hv = O.en / 2 + T.tasma, H = (O.en / 2) * Math.tan((T.egim * Math.PI) / 180);
    const rl = T.cati === 'besik' ? hu : Math.max(0, hu - hv);
    damY = (x, z) => { const a = Math.abs((x - O.cx) * ux + (z - O.cz) * uz), b = Math.abs((x - O.cx) * vx + (z - O.cz) * vz); return ust + (H * Math.max(0, T.cati === 'besik' ? hv - b : Math.min(hv - b, hu - a))) / hv; };
    const eN = damNB(Math.hypot(hv, H)), sacUV = (a, b) => kodUV(0, a, TIP.SAC, eN, damH((1 - Math.abs(b) / hv) * Math.hypot(hv, H)));
    const P = (a, b, y, c, tip = TIP.SAC) => { const [u, v] = tip === TIP.SAC ? sacUV(a, b) : kodUV(0, a, tip, 0, y - kot); return t.nokta(O.cx + ux * a + vx * b, y, O.cz + uz * a + vz * b, c, u, v); };
    const koseler = () => [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => P(a, b, ust, catiRenk)), sirt = () => [P(-rl, 0, ust + H, catiRenk), P(rl, 0, ust + H, catiRenk)], C = koseler(), [R1, R2] = sirt();
    // Doğubayazıt: her eğimin köşesi kendine ait. Ortak köşede normal ortalanıyor, yüz boyunca dönüyordu; bina-cephe.js oluk yönünü normalden bulduğundan sac levha deseni piksel piksel bozulup damda beyaz benek saçıyordu
    const Ca = YENI ? koseler() : C, [Ra, Rb] = YENI ? sirt() : [R1, R2], Cy = YENI ? koseler() : C, [Ry, Rz] = YENI ? sirt() : [R1, R2];
    const dis = (a, b) => [ux * a + vx * b, vz * b + uz * a];
    const ekle4 = (A, B, Cc, D, da, db, dy) => { const [dx, dz] = dis(da, db); t.yonlu(A, B, Cc, dx, dy, dz); t.yonlu(A, Cc, D, dx, dy, dz); };
    ekle4(C[0], C[1], R2, R1, 0, -1, 1);
    ekle4(Ca[2], Ca[3], Ra, Rb, 0, 1, 1);
    if (T.cati === 'besik') { // alınlıklar: duvar rengi (sıva, penceresiz)
      const g = [P(hu, -hv, ust, cephe, duvarTip), P(hu, hv, ust, cephe, duvarTip), P(rl, 0, ust + H, cephe, duvarTip), P(-hu, hv, ust, cephe, duvarTip), P(-hu, -hv, ust, cephe, duvarTip), P(-rl, 0, ust + H, cephe, duvarTip)];
      let [dx, dz] = dis(1, 0); t.yonlu(g[0], g[1], g[2], dx, 0, dz);
      [dx, dz] = dis(-1, 0); t.yonlu(g[3], g[4], g[5], dx, 0, dz);
    } else {
      let [dx, dz] = dis(1, 0); t.yonlu(Cy[1], Cy[2], Rz, dx, 1, dz);
      [dx, dz] = dis(-1, 0); t.yonlu(Cy[3], Cy[0], Ry, dx, 1, dz);
    }
    if (T.tasma > 0.05) { // saçak altı
      const alt = catiRenk.clone().multiplyScalar(0.6), S = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => P(a, b, ust - 0.02, alt, TIP.BETON));
      t.yonlu(S[0], S[1], S[2], 0, -1, 0); t.yonlu(S[0], S[2], S[3], 0, -1, 0);
    }
    if (detay && !cami) {
      // mahya: sırt boyunca ters V başlık
      const mR = catiRenk.clone().multiplyScalar(0.88), mw = 0.16;
      for (const sb of [-1, 1]) { const a = P(-rl - 0.02, 0, ust + H + 0.04, mR, TIP.METAL), b = P(rl + 0.02, 0, ust + H + 0.04, mR, TIP.METAL), c = P(rl + 0.02, sb * mw, ust + H - mw * Math.tan((T.egim * Math.PI) / 180) + 0.03, mR, TIP.METAL), d = P(-rl - 0.02, sb * mw, ust + H - mw * Math.tan((T.egim * Math.PI) / 180) + 0.03, mR, TIP.METAL); const [dx, dz] = dis(0, sb); t.yonlu(a, b, c, dx, 1, dz); t.yonlu(a, c, d, dx, 1, dz); }
      if (B && T.tasma > 0.05 && !T.alinli) for (const e of [kenarDik(O, ux, uz, vx, vz, -hu, hu, hv, 1), kenarDik(O, ux, uz, vx, vz, -hu, hu, -hv, -1), ...(T.cati === 'besik' ? [] : [kenarYan(O, ux, uz, vx, vz, -hv, hv, hu, 1), kenarYan(O, ux, uz, vx, vz, -hv, hv, -hu, -1)])]) yuz(t, e, 0, e.L, ust - 0.17, ust + 0.02, 0.004, alinR, TIP.METAL, kot); // saçak alnı
      if (!mobil) { // oluk ve iniş boruları (uzun saçaklar)
        const G = rk(GALVANIZ);
        for (const sb of [-1, 1]) {
          geometriMatris(t, new THREE.BoxGeometry(hu * 2, 0.1, 0.12), O.cx + vx * sb * (hv + 0.04), ust - 0.06, O.cz + vz * sb * (hv + 0.04), 0, -r, 0, G);
          const a = sb * (O.boy / 2 - 0.12), b = sb * (O.en / 2 + 0.07), x = O.cx + ux * a + vx * b, z = O.cz + uz * a + vz * b;
          dikBoru(t, x, z, kot + 0.025, ust - 0.025, 0.045, 5, G);
        }
      }
    }
  }

  // cami: kasnak + kubbe + alem, minareler (tabanın uzun ekseninin köşelerinde)
  if (cami) {
    const kr = sinir(T.kubbe, 2, 40, 10) / 2, kRenk = rk(T.kubbeRenk, '#8e99a2');
    geometriEkle(t, new THREE.CylinderGeometry(kr * 1.04, kr * 1.04, 1.2, 16, 1, true), O.cx, govde + 0.6, O.cz, cephe);
    geometriEkle(t, new THREE.SphereGeometry(kr, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), O.cx, govde + 1.2, O.cz, kRenk);
    geometriEkle(t, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), O.cx, govde + 1.2 + kr + 0.8, O.cz, rk('#c9a646'));
    const kose = [[1, -1], [-1, 1], [1, 1], [-1, -1]], m = Math.round(sinir(T.minare, 0, 4, 1)), mY = sinir(T.minareYuk, 6, 80, 28);
    for (let i = 0; i < m; i++) {
      const [a, b] = kose[i], x = O.cx + ux * a * (O.boy / 2 + 1.4) + vx * b * (O.en / 2 + 1.4), z = O.cz + uz * a * (O.boy / 2 + 1.4) + vz * b * (O.en / 2 + 1.4);
      const y0 = zemin.y(x, z) - 0.5, govdeY = mY - 5;
      geometriEkle(t, new THREE.CylinderGeometry(1.0, 1.15, govdeY, 10), x, y0 + govdeY / 2, z, cephe);
      geometriEkle(t, new THREE.CylinderGeometry(1.55, 1.3, 0.45, 12), x, y0 + govdeY * 0.8, z, cephe);   // şerefe
      geometriEkle(t, new THREE.ConeGeometry(1.05, 5, 10), x, y0 + govdeY + 2.5, z, kRenk);                // külah
    }
  }
  if (detay && T.filiz && duz && !cami && !tarihi && !B?.kolon) { // damda filiz demirleri (kolon başlarında; bilgisayarda ikişer)
    const PAS = rk('#6e4a33'), cubuk = (x, z, h) => {
      for (const [ax, az] of [[0.016, 0], [0, 0.016]]) {
        const a = t.nokta(x - ax, govde, z - az, PAS), b = t.nokta(x + ax, govde, z + az, PAS), c = t.nokta(x + ax, govde + h, z + az, PAS), d = t.nokta(x - ax, govde + h, z - az, PAS);
        t.ucgen(a, b, c); t.ucgen(a, c, d); t.ucgen(a, c, b); t.ucgen(a, d, c); // iki yüzlü
      }
    };
    for (const e of E) { const n = Math.max(1, Math.round(e.L / 3.6)); for (let i = 0; i < n; i++) { const x = e.ax + e.ex * (e.L * i / n) - e.nx * 0.22, z = e.az + e.ez * (e.L * i / n) - e.nz * 0.22; cubuk(x, z, 0.8 + 0.25 * karistir(x, z, 75)); if (!mobil) cubuk(x + e.ex * 0.12, z + e.ez * 0.12, 0.75 + 0.3 * karistir(z, x, 76)); } }
  }
  if (B) evDonati(t, { T, B, p, E, on, O, ux, uz, vx, vz, damY: damY ?? (() => (duz ? govde : ust)), duz, govde, ust, kot, zYuk, kat, cephe, duvarTip, dukkan, mobil, sade, rnd, sayac, baglam });
  else if (detay && !cami && !tarihi && T.tur !== 'depo') aksesuar(t, T, p, E, on, duz ? govde : ust, kot, zYuk, kat, cephe, O, mobil);
  return { tabelalar, onYuz: [...on].map(cevir).sort((a, b) => a - b) };
}

// Doğu Anadolu kasabalarında çok yaygın: düz damda güneşli su ısıtıcısı (güneye eğik panel + depo), su deposu,
// cephede çanak anten
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _o = new THREE.Vector3(1, 1, 1);
// Aksesuar şekilleri (kutu, silindir) ölçüsüne göre bir kez kurulur, her kullanımda kopyası alınır: kopya bayt bayt aynı, sonuç değişmez
// (eskiden her binada sıfırdan kuruluyordu: bina ayrıntısı üretiminin ~%15'i).
const _sekiller = new Map();
function sekil(tur, ...a) {
  const k = tur + a.join(',');
  let g = _sekiller.get(k);
  if (!g) {
    if (tur === 'kutu') g = new THREE.BoxGeometry(a[0], a[1], a[2]);
    else { g = new THREE.CylinderGeometry(a[0], a[1], a[2], a[3]); if (tur === 'silindirX') g.rotateX(Math.PI / 2); else if (tur === 'silindirZ') g.rotateZ(Math.PI / 2); }
    _sekiller.set(k, g);
  }
  return g.clone();
}
function geometriMatris(t, g, x, y, z, rx, ry, rz, c) {
  g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _o));
  geometriEkle(t, g, 0, 0, 0, c);
}
// Dükkânlı apartmanın sokak kapısı (e kenarında s0'dan başlayan en genişliğinde bölme): söveli boşluk, iki kanatlı camlı
// demir kapı, üstünde vasistas, beton saçak, zil paneli ve mermer eşik (eğimli yerde basamaklarla zemine iner).
function apartmanGirisi(t, e, s0, en, kot, zYuk, zemin, cRenk) {
  const c = s0 + en / 2, ust = kot + Math.min(2.15, zYuk - 1.65); // kapı kanadının üstü
  const KAPI = rk('#3b2a22'), CAM = rk('#27343f'), KOL = rk('#b9a25a'), MER = rk(MERMER_R), SAC = rk(BETON_R);
  for (const a of [c - 1.0, c + 0.84]) kutu(t, e, a, a + 0.16, 0, 0.16, kot, ust + 0.44, cRenk, false, TIP.SIVA, kot); // söve yanları
  kutu(t, e, c - 1.0, c + 1.0, 0, 0.18, ust + 0.44, ust + 0.59, cRenk, true, TIP.SIVA, kot);                            // söve başlığı
  for (const yon of [-1, 1]) {
    const a0 = yon < 0 ? c - 0.82 : c + 0.02, a1 = a0 + 0.8;
    kutu(t, e, a0, a1, 0, 0.05, kot + 0.04, kot + 0.85, KAPI, false, TIP.METAL, kot);                 // alt dolu tabla
    kutu(t, e, a0, a0 + 0.08, 0, 0.05, kot + 0.85, ust, KAPI, false, TIP.METAL, kot);                 // kanat çerçevesi
    kutu(t, e, a1 - 0.08, a1, 0, 0.05, kot + 0.85, ust, KAPI, false, TIP.METAL, kot);
    kutu(t, e, a0 + 0.08, a1 - 0.08, 0, 0.05, ust - 0.08, ust, KAPI, false, TIP.METAL, kot);
    kutu(t, e, a0 + 0.08, a1 - 0.08, 0, 0.025, kot + 0.85, ust - 0.08, CAM, false, TIP.METAL, kot);  // cam
    kutu(t, e, c + yon * 0.12 - 0.015, c + yon * 0.12 + 0.015, 0.05, 0.09, kot + 0.95, kot + 1.25, KOL, true, TIP.METAL, kot); // kol
  }
  kutu(t, e, c - 0.84, c + 0.84, 0, 0.05, ust, ust + 0.05, KAPI, false, TIP.METAL, kot);              // üst kayıt
  kutu(t, e, c - 0.84, c + 0.84, 0, 0.025, ust + 0.05, ust + 0.4, CAM, false, TIP.METAL, kot);        // vasistas
  kutu(t, e, c - 0.84, c + 0.84, 0, 0.05, ust + 0.4, ust + 0.44, KAPI, false, TIP.METAL, kot);
  kutu(t, e, c - 1.25, c + 1.25, 0, 1.0, ust + 0.59, ust + 0.69, SAC, true, TIP.BETON, kot);           // saçak
  kutu(t, e, c - 1.27, c + 1.27, 0.96, 1.02, ust + 0.55, ust + 0.7, cRenk, true, TIP.SIVA, kot);       // saçak alnı
  kutu(t, e, c + 1.05, c + 1.17, 0, 0.03, kot + 1.25, kot + 1.52, rk('#b4b2ab'), true, TIP.METAL, kot); // zil paneli
  for (let j = 0; j < 12; j++) { // eşik ve basamaklar
    const d = 0.35 + j * 0.3, y = kot + 0.04 - j * 0.17;
    const yer = zemin.y(e.ax + e.ex * c + e.nx * d, e.az + e.ez * c + e.nz * d);
    kutu(t, e, c - 1.0, c + 1.0, j ? d - 0.3 : 0, d, Math.min(yer, y - 0.17) - 0.05, y, MER, false, TIP.MERMER, kot);
    if (yer >= y - 0.17) break;
  }
}
// ---------- ev parçaları (T.bicim olan ev ve apartman): giriş, balkon, parmaklık, dam ve çatı donatısı ----------
const DEMIR_RENK = ['#2e3033', '#d8d6ce', '#3f5a48'], BACA_RENK = [['#8d5644', TIP.BRIKET], ['#a39c90', TIP.BRIKET], ['#cfc8b8', TIP.SIVA], ['#77706a', TIP.BETON]]; // tuğla, briket, sıvalı, beton
const icUzak = (x, z, p) => { // çokgenin içinde: en yakın kenara uzaklık; dışında: eksi
  let en = Infinity, ic = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) { const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1], ex = bx - ax, ez = bz - az, q = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(ax + ex * q - x, az + ez * q - z)); if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) ic = !ic; }
  return ic ? en : -en;
};
// çatı dikdörtgeninin kenarı (kutu ve yuz işlevlerinin beklediği biçimde, dışa bakan): b sabit (uzun kenar) ya da a sabit (kısa kenar)
const kenarKur = (ax, az, bx, bz, nx, nz) => { if ((bx - ax) * nz - (bz - az) * nx < 0) [ax, az, bx, bz] = [bx, bz, ax, az]; const L = Math.hypot(bx - ax, bz - az) || 1; return { k: -1, ax, az, bx, bz, L, ex: (bx - ax) / L, ez: (bz - az) / L, nx, nz }; };
const kenarDik = (O, ux, uz, vx, vz, a0, a1, b, g) => kenarKur(O.cx + ux * a0 + vx * b, O.cz + uz * a0 + vz * b, O.cx + ux * a1 + vx * b, O.cz + uz * a1 + vz * b, vx * g, vz * g);
const kenarYan = (O, ux, uz, vx, vz, b0, b1, a, g) => kenarKur(O.cx + ux * a + vx * b0, O.cz + uz * a + vz * b0, O.cx + ux * a + vx * b1, O.cz + uz * a + vz * b1, ux * g, uz * g);
function dikBoru(t, x, z, y0, y1, r, n, c, kapak = null) { // dik boru; kapak: üst yüzün rengi (yoksa açık)
  const a = t.n; for (let i = 0; i < n; i++) { const q = (i / n) * 2 * Math.PI, u = Math.cos(q) * r, v = Math.sin(q) * r; t.nokta(x + u, y0, z + v, c); t.nokta(x + u, y1, z + v, c); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = ((i + 0.5) / n) * 2 * Math.PI, u = Math.cos(q), v = Math.sin(q); t.yonlu(a + i * 2, a + j * 2, a + j * 2 + 1, u, 0, v); t.yonlu(a + i * 2, a + j * 2 + 1, a + i * 2 + 1, u, 0, v); }
  if (kapak) { const m = t.nokta(x, y1, z, kapak), b = t.n; for (let i = 0; i < n; i++) { const q = (i / n) * 2 * Math.PI; t.nokta(x + Math.cos(q) * r, y1, z + Math.sin(q) * r, kapak); } for (let i = 0; i < n; i++) t.yonlu(m, b + i, b + ((i + 1) % n), 0, 1, 0); }
}
// dört köşe [x, y, z] → tek ya da çift yüz
function dortlu(t, K, c, dx, dy, dz, cift = false, tip = 0, s = 0) {
  for (const g of cift ? [1, -1] : [1]) { const v = K.map(([x, y, z], i) => { if (!tip) return t.nokta(x, y, z, c); const [u, w] = kodUV(0, s + (i === 1 || i === 2 ? 1 : 0), tip, 0, 5); return t.nokta(x, y, z, c, u, w); }); t.yonlu(v[0], v[1], v[2], dx * g, dy * g, dz * g); t.yonlu(v[0], v[2], v[3], dx * g, dy * g, dz * g); }
}
function parmaklik(t, e, s, w, y0, y1, c, kot, sayac) { // zemin kat penceresinde demir parmaklık: ince düşey ve yatay çubuklar (yalnız ön yüzleri)
  const n = Math.max(3, Math.round((2 * w) / 0.24)); sayac?.('parmaklık (pencere)');
  for (let i = 0; i <= n; i++) { const a = s - w + (2 * w * i) / n; yuz(t, e, a - 0.011, a + 0.011, y0 + 0.02, y1 - 0.02, 0.16, c, TIP.METAL, kot); }
  for (const y of [y0 + 0.05, y1 - 0.07]) yuz(t, e, s - w - 0.03, s + w + 0.03, y, y + 0.025, 0.163, c, TIP.METAL, kot);
}
// sokak kapısının önü: basamak, saçak (beton, sac, direkli sundurma), kapı lambası (ışık kaynağı değil), sayaç kutusu
const sundurmaMi = (e, s, B, baglam) => B?.giris === 2 && s > 1.45 && e.L - s > 1.45 && (!baglam?.yolMesafe || [-1.3, 0, 1.3].every((a) => baglam.yolMesafe(e.ax + e.ex * (s + a) + e.nx * 1.9, e.az + e.ez * (s + a) + e.nz * 1.9) > 0.5));
function evGirisi(t, e, s, ky, { T, B, kot, zemin, baglam, sove, mobil, sayac }) {
  const yer = (a, d) => zemin.y(e.ax + e.ex * a + e.nx * d, e.az + e.ez * a + e.nz * d), yolda = (a, d) => !!baglam.yolMesafe && baglam.yolMesafe(e.ax + e.ex * a + e.nx * d, e.az + e.ez * a + e.nz * d) < 0.25;
  const W = (a, y, d) => [e.ax + e.ex * a + e.nx * d, y, e.az + e.ez * a + e.nz * d], sun = sundurmaMi(e, s, B, baglam), R = (k) => karistir(e.ax + s, e.az, 140 + k);
  if (sove) { // söve ve zil
    for (const a of [s - 0.83, s + 0.68]) kutu(t, e, a, a + 0.15, 0, 0.19, kot, ky + 0.2, sove, false, TIP.SIVA, kot, true);
    kutu(t, e, s + 0.7, s + 0.8, 0.19, 0.22, kot + 1.25, kot + 1.5, rk('#b4b2ab'), true, TIP.METAL, kot, true);
  }
  // sahanlık ve basamaklar: kapı eşiğinden zemine iner; yola giren basamak yok
  const en = sun ? 1.3 : sove ? 1 : 0.85, dTam = sun ? 1.6 : sove ? 0.94 : 0.75, dibi = [s - en, s, s + en].some((a) => yolda(a, dTam)), d0 = dibi ? Math.min(0.58, Math.max(0.3, Math.min(...[s - en, s, s + en].map((a) => baglam.yolMesafe(e.ax + e.ex * a, e.az + e.ez * a))) - 0.05)) : dTam, inis = Math.ceil((kot + 0.035 - yer(s, d0)) / 0.17) - 1; let j = 0;
  // yüksek eşik ve önü yol ya da dik: merdiven duvar boyunca yana iner (alçak yandan; duvarın dışına ve yola taşmaz). Yol kapının dibindeyse yola değmeyen dar sahanlık (0,3–0,6 m).
  let yan = 0; if (dibi ? inis > 0 : inis > 2 && (inis > 7 || yolda(s, d0 + inis * 0.31) || yolda(s - en, d0 + inis * 0.31) || yolda(s + en, d0 + inis * 0.31))) {
    const bak = (g) => { for (let i = 1; i <= 16; i++) { const a = s + g * (en + i * 0.29), y = kot + 0.035 - i * 0.17; if (a < 0.05 || a > e.L - 0.05 || (!dibi && yolda(a, d0))) return 0; if (yer(a, d0 * 0.6) >= y - 0.17) return i; } return 0; }, sol = bak(-1), sag = bak(1);
    yan = sol && (!sag || sol < sag) ? -sol : sag;
  }
  if (yan) {
    const g = Math.sign(yan), M = rk('#b2aaa0'), taban = (a) => Math.min(yer(a, 0.1), yer(a, d0)) - 0.3;
    kutu(t, e, s - en, s + en, 0, d0, Math.min(taban(s - en), taban(s + en)), kot + 0.035, M, false, TIP.BETON, kot, true);
    for (let i = 1; i <= Math.abs(yan); i++) { const a = s + g * (en + (i - 1) * 0.29), b = a + g * 0.29; kutu(t, e, Math.min(a, b), Math.max(a, b), 0, d0, Math.min(taban(a), taban(b)), kot + 0.035 - i * 0.17, M, false, TIP.BETON, kot, true); }
    if (!mobil && inis > 3) { const c = rk('#4a4c4f'), k = d0 - 0.05, y = kot + 0.035; yerelYuz(t, (a, b) => [...W(a, b, k), a], s - en, s + en, y, y + 0.9, c, TIP.KORKULUK, kot, true, e.nx, e.nz); yerelYuz(t, (a, b) => [...W(s - g * (en - 0.03), b, a), a], 0, k, y, y + 0.9, c, TIP.KORKULUK, kot, true, e.ex, e.ez); }
    j = 1; sayac?.('yan merdiven');
  } else for (; j < 16; j++) {
    const d = d0 + j * 0.31, y = kot + 0.035 - j * 0.17, g = yer(s, d);
    if (j && g >= y) break;
    if (dibi ? j || g > y - 0.03 : yolda(s - en, d) || yolda(s, d) || yolda(s + en, d)) break;
    kutu(t, e, s - en, s + en, j ? d - 0.31 : 0, d, Math.min(g, y) - 0.3, y, j || R(1) < 0.7 ? rk('#b2aaa0') : rk(MERMER_R), false, j || R(1) < 0.7 ? TIP.BETON : TIP.MERMER, kot, true);
    if (g >= y - 0.17) { j++; break; }
  }
  if (j) sayac?.('basamak');
  const dar = yolda(s - 0.9, 0.95) || yolda(s + 0.9, 0.95) ? 0.5 : 1; // kapının hemen önü yolsa saçak kısa
  if (sun && j) { // direkli sundurma: iki direk, eğimli sac dam
    const c = rk(T.catiRenk, '#8f8a84'), D = rk(R(2) < 0.5 ? '#8a7a66' : '#d6d2c8'), yU = ky + 0.42, yO = ky + 0.14, o = 1.62;
    for (const a of [s - 1.22, s + 1.12]) kutu(t, e, a, a + 0.1, 1.42, 1.52, Math.min(kot, yer(a, 1.47)) - 0.1, yO, D, false, TIP.BETON, kot);
    dortlu(t, [W(s - 1.4, yU, 0), W(s + 1.4, yU, 0), W(s + 1.4, yO, o), W(s - 1.4, yO, o)], c, e.nx * 0.2, 1, e.nz * 0.2, false, TIP.SAC, 100); dortlu(t, [W(s - 1.4, yU - 0.04, 0), W(s + 1.4, yU - 0.04, 0), W(s + 1.4, yO - 0.04, o), W(s - 1.4, yO - 0.04, o)], c.clone().multiplyScalar(0.55), 0, -1, 0);
    kutu(t, e, s - 1.4, s + 1.4, o - 0.05, o, yO - 0.12, yO + 0.02, D, true, TIP.METAL, kot); sayac?.('sundurma');
  } else if (B.giris === 1) { // sac saçak, iki payanda
    const c = rk(T.catiRenk, '#8f8a84'), yU = ky + 0.52, yO = ky + 0.26, o = 0.95 * dar, g = 0.95;
    dortlu(t, [W(s - g, yU, 0), W(s + g, yU, 0), W(s + g, yO, o), W(s - g, yO, o)], c, e.nx * 0.3, 1, e.nz * 0.3, false, TIP.SAC, 100); dortlu(t, [W(s - g, yU - 0.025, 0), W(s + g, yU - 0.025, 0), W(s + g, yO - 0.025, o), W(s - g, yO - 0.025, o)], c.clone().multiplyScalar(0.6), 0, -1, 0);
    for (const a of [s - g + 0.06, s + g - 0.06]) dortlu(t, [W(a, ky + 0.02, 0), W(a, yU, 0), W(a, yO, o - 0.05), W(a, yO - 0.05, o - 0.05)], rk('#4a4c4f'), e.ex, 0, e.ez, true, TIP.METAL); sayac?.('sac saçak');
  } else { // beton saçak
    if (sove) kutu(t, e, s - 0.91, s + 0.91, 0, 0.93 * dar, ky + 0.12, ky + 0.21, sove, true, TIP.METAL, kot);
    kutu(t, e, s - 0.85, s + 0.85, 0, 0.85 * dar, ky + 0.2, ky + 0.32, rk(BETON_R), true, TIP.BETON, kot); sayac?.('beton saçak');
  }
  if (!mobil) { // kapı lambası ve elektrik sayacı
    const l = s + (R(3) < 0.5 ? 1.02 : -1.12); if (l > 0.1 && l < e.L - 0.2) { kutu(t, e, l, l + 0.1, 0, 0.13, ky - 0.28, ky - 0.08, rk('#e9e4d2'), true, TIP.PVC, kot, true); kutu(t, e, l - 0.02, l + 0.12, 0, 0.15, ky - 0.08, ky - 0.05, rk('#3a3c3e'), false, TIP.METAL, kot, true); }
    if (R(4) < 0.6) { const m = s + (R(3) < 0.5 ? -1.45 : 1.1); if (m > 0.1 && m < e.L - 0.45) kutu(t, e, m, m + 0.35, 0, 0.14, kot + 1.35, kot + 1.8, rk(R(4) < 0.35 ? '#c9c8c0' : '#8d9296'), true, TIP.METAL, kot, true); }
  }
}
// Ev balkonu: açık (demir, dolu ya da yarı dolu korkuluk) ya da camla kapatılmış; bilgisayarda içi (çamaşır, kilim, saksı, tüp, kova, bez perde)
function klimaUnite(t, e, a, y, kot, mobil, sayac) {
  const W = (s, h, o) => [e.ax + e.ex * s + e.nx * o, h, e.az + e.ez * s + e.nz * o], gri = rk('#6a6f71'), H = 0.56, n = 8, m = [a - 0.12, y + H / 2];
  kutu(t, e, a - 0.4, a + 0.4, 0.08, 0.38, y, y + H, rk('#d6d5cd'), true, TIP.PVC, kot, true);
  const P = (s, h) => t.nokta(...W(s, h, 0.386), gri), o = P(...m), c = Array.from({ length: n }, (_, k) => P(m[0] + 0.2 * Math.cos((k / n) * 6.2832), m[1] + 0.2 * Math.sin((k / n) * 6.2832)));
  for (let k = 0; k < n; k++) t.yonlu(o, c[k], c[(k + 1) % n], e.nx, 0, e.nz);
  if (!mobil) { for (const s of [a - 0.3, a + 0.27]) kutu(t, e, s, s + 0.03, 0, 0.36, y - 0.04, y, gri, true, TIP.METAL, kot, true); kutu(t, e, a + 0.34, a + 0.36, 0, 0.02, y - 1.5, y + 0.1, rk('#c9c6bd'), false, TIP.PVC, kot, true); }
  sayac?.('klima');
}
// ipteki çamaşır: dikey kıvrımlı, alt kenarı düz olmayan kumaş. tur: 0..1 (havlu, gömlek, pantolon)
function camasir(t, W, a, w, y1, h, o, c, e, tur, mobil) {
  const n = mobil ? 4 : 6, pan = tur > 0.72, gom = !pan && tur > 0.4, ust = [], alt = [];
  for (let i = 0; i <= n; i++) {
    const q = i / n, kv = Math.sin(q * 9.4 + tur * 20), k = 0.86 + 0.14 * kv - 0.05 * (i % 2), kol = gom && (i === 0 || i === n) ? 0.42 : 1, boy = h * (pan ? 1.25 * (i === n / 2 ? 0.45 : 1) : kol) * (1 + 0.045 * Math.sin(q * 7 + tur * 31));
    const [x, , z] = W(a + w * q, 0, o + 0.012 * kv), [x2, , z2] = W(a + w * (0.5 + (q - 0.5) * (pan ? 1.05 : 0.94)), 0, o + 0.03 + 0.026 * kv);
    ust.push(t.nokta(x, y1 - (i % 2 ? 0.025 : 0), z, { r: c.r * (k + 0.06), g: c.g * (k + 0.06), b: c.b * (k + 0.06) })); alt.push(t.nokta(x2, y1 - boy, z2, { r: c.r * k * 0.9, g: c.g * k * 0.9, b: c.b * k * 0.9 }));
  }
  for (let i = 0; i < n; i++) { t.yonlu(alt[i], alt[i + 1], ust[i + 1], e.nx, 0, e.nz); t.yonlu(alt[i], ust[i + 1], ust[i], e.nx, 0, e.nz); }
}
function evBalkonu(t, e, s0, s1, { T, B, kot, yT, fH, son, govde, sove, solda, cephe, mobil, kayit, rs, sayac }) {
  const d = T.bDer, kc = rk(T.korkuluk, '#4a4a4a'), demir0 = DEMIR.has(String(T.korkuluk).toLowerCase()), demir = demir0 || B.kor < 0.26, ustDemir = !demir && !B.yari && B.kor < (YENI ? 0.9 : 0.7), dolu = demir ? cephe : kc, kapali = rs(1) < B.kapali && fH > 2.5;
  const W = (a, y, o) => [e.ax + e.ex * a + e.nx * o, y, e.az + e.ez * a + e.nz * o];
  sayac?.('balkon');
  const tas = YENI && !sove ? 0.035 : 0, kap = rk(rs(31) < 0.5 ? '#c9c4b8' : '#b7b1a5'); // tas: döşeme alnının korkuluktan taşması; kap: korkuluk duvarının üst kapağı (harpuşta)
  kutu(t, e, s0 - tas, s1 + tas, 0, d + tas, yT - 0.15 - tas * 0.6, yT + 0.02, rk(BETON_R).clone().lerp(cephe, 0.4).multiplyScalar(tas ? 0.94 : 1), true, TIP.BETON, kot, true); // döşeme
  if (kapali) { // PVC doğramayla kapatılmış balkon: ön yüzünde pencereler gölgelendiricide (perdesi, gece ışığı var)
    const n = Math.max(1, Math.floor((s1 - s0) / 1.25)), pay = (s1 - s0 - n * 1.25) / 2, K = kayit({ P: 1.25, W: 1.1, H: 1.3, alt: 1.02, katY: 3, zY: 3, cerceve: '#efece6' }), y1 = yT + fH - 0.15;
    const P = (a, y) => { const [u, v] = kodUV(K, a - s0 - pay, TIP.SIVA, n, 3 + y - yT), [x, , z] = W(a, 0, d); return t.nokta(x, y, z, dolu, u, v); }, v = [P(s0, yT + 0.02), P(s1, yT + 0.02), P(s1, y1), P(s0, y1)]; t.ucgen(v[0], v[1], v[2]); t.ucgen(v[0], v[2], v[3]);
    for (const [a, g] of [[s0, -1], [s1, 1]]) { // yan yüzü de doğramalı: tek pencere aralığı balkonun derinliğine yayılır
      const k = [[0, yT + 0.02], [d, yT + 0.02], [d, y1], [0, y1]].map(([o, y]) => { const [u, w] = kodUV(K, ((g > 0 ? d - o : o) * 1.25) / d, TIP.SIVA, 1, 3 + y - yT), [x, , z] = W(a, 0, o); return t.nokta(x, y, z, dolu, u, w); });
      t.yonlu(k[0], k[1], k[2], e.ex * g, 0, e.ez * g); t.yonlu(k[0], k[2], k[3], e.ex * g, 0, e.ez * g);
    }
    dortlu(t, [W(s0 - 0.05, y1 + 0.02, 0), W(s1 + 0.05, y1 + 0.02, 0), W(s1 + 0.05, y1 - 0.02, d + 0.08), W(s0 - 0.05, y1 - 0.02, d + 0.08)], rk('#b9bfbd'), 0, 1, 0, false, TIP.BETON);
    sayac?.('kapalı balkon'); return;
  }
  if (sove) { // söveli apartman: yan perde, döşeme alnı, son katta saçak
    const a = solda ? s0 : s1 - 0.16;
    kutu(t, e, a, a + 0.16, 0, d + 0.06, yT - 0.16, yT + fH - 0.16, sove, true, TIP.SIVA, kot, true); kutu(t, e, s0, s1, d, d + 0.055, yT - 0.17, yT + 0.03, sove, true, TIP.SIVA, kot, true);
    if (son) kutu(t, e, s0, s1, 0, d + 0.1, govde - 0.16, govde, sove, true, TIP.BETON, kot, true);
  }
  const cR = demir0 ? kc : rk('#3d3f42'), cubuk = (y0, y1) => {
    yerelYuz(t, (a, b) => { const [x, , z] = W(a, 0, d - 0.03); return [x, b, z, a]; }, s0, s1, y0, y1, cR, TIP.KORKULUK, kot, true, e.nx, e.nz);
    for (const q of [s0 + 0.02, s1 - 0.02]) yerelYuz(t, (a, b) => { const [x, , z] = W(q, 0, a); return [x, b, z, q]; }, 0, d - 0.03, y0, y1, cR, TIP.KORKULUK, kot, true, e.ex, e.ez);
    kutu(t, e, s0, s1, d - 0.06, d, y1 - 0.02, y1 + 0.03, cR, true, TIP.METAL, kot); // küpeşte
  }, duvarcik = (y1) => { const k0 = sove && solda ? s0 + 0.015 : s0, k1 = sove && !solda ? s1 - 0.015 : s1; // yan perdenin yüzüyle aynı düzlemde kalmasın (iki yüzey üst üste titriyordu)
    kutu(t, e, k0, k1, d - 0.1, d, yT + 0.02, y1, dolu, false, TIP.SIVA, kot); kutu(t, e, k0, k0 + 0.1, 0, d - 0.1, yT + 0.02, y1, dolu, false, TIP.SIVA, kot, true); kutu(t, e, k1 - 0.1, k1, 0, d - 0.1, yT + 0.02, y1, dolu, false, TIP.SIVA, kot, true);
    if (YENI) { // kapak: duvardan iki yana 3–4 cm taşar, altına ince gölge düşer; söveli balkonda yan perdenin içinden başlar
      const a = sove && solda ? s0 + 0.16 : k0 - 0.035, b = sove && !solda ? s1 - 0.16 : k1 + 0.035; kutu(t, e, a, b, d - 0.135, d + 0.04, y1, y1 + 0.05, kap, true, TIP.BETON, kot);
      if (!(sove && solda)) kutu(t, e, a, a + 0.17, 0, d - 0.135, y1, y1 + 0.05, kap, true, TIP.BETON, kot, true); if (!(sove && !solda)) kutu(t, e, b - 0.17, b, 0, d - 0.135, y1, y1 + 0.05, kap, true, TIP.BETON, kot, true);
      if (s1 - s0 > 1.6 && B.kor > 0.5) { const n = B.kor > 0.8 ? 1 : Math.max(2, Math.round((s1 - s0) / 1.5)), h0 = yT + 0.16, h1 = y1 - 0.12, gen = (s1 - s0 - 0.24) / n; // ön yüzde kabartma pano: çerçevesi 2 cm öne çıkar
        for (let k = 0; k < n; k++) { const x0 = s0 + 0.12 + k * gen + 0.05, x1 = s0 + 0.12 + (k + 1) * gen - 0.05; if (h1 - h0 > 0.3) kutu(t, e, x0, x1, d, d + 0.022, h0, h1, dolu, true, TIP.SIVA, kot, true); } }
    } };
  if (B.yari) { duvarcik(yT + 0.5); cubuk(yT + 0.5, yT + 1.02); } else if (ustDemir) { duvarcik(yT + 0.74); cubuk(yT + 0.74, yT + 1.06); } else if (demir) cubuk(yT + 0.02, yT + 1.0); else duvarcik(yT + 1.0);
  sayac?.(B.yari || ustDemir ? 'yarı dolu korkuluk' : demir ? 'demir korkuluk' : 'dolu korkuluk');
  const en = s1 - s0, acik = demir || B.yari; let esya = 0;
  // Açık balkonlardaki kilim ve çamaşırın telefonda da görünen, birkaç üçgenlik ön yüzü.
  // Gövdeyle aynı ağda kalır. Korkuluğun gerisindeki eşyalar yalnız bilgisayarda.
  if (mobil && (rs(2) >= 0.44 || yT - kot > 10.5)) return;
  if (rs(2) < 0.36 && en > 1.5) { // çamaşır: korkuluğun dışındaki ipte
    const n = mobil ? 3 : 3 + Math.floor(rs(3) * 3), CR = ['#f2f0ea', '#7f9fc0', '#b5463f', '#e3d3a8', '#4c5b6b', '#d9a7a0', '#6f8a5f'], o = d + 0.1; let a = s0 + 0.2 + rs(4) * 0.4;
    for (let k = 0; k < n && a < s1 - 0.5; k++) { const w = Math.min(0.32 + 0.3 * rs(5 + k), s1 - 0.1 - a), h = 0.45 + 0.4 * rs(9 + k); camasir(t, W, a, w, yT + 0.98, h, o, rk(CR[Math.floor(rs(13 + k) * CR.length)]), e, rs(40 + k), mobil); a += w + 0.08; }
    if (!mobil) for (const q of [s0 + 0.12, s1 - 0.15]) kutu(t, e, q, q + 0.025, d, o + 0.02, yT + 0.97, yT + 1.0, rk('#8f9294'), true, TIP.METAL, kot, true);
    esya++; sayac?.('çamaşır');
  } else if (rs(2) < 0.44 && en > 1.6) { const a = s0 + 0.25 + rs(4) * (en - 1.5); dortlu(t, [W(a, yT + 0.3, d + 0.03), W(a + 1.05, yT + 0.3, d + 0.03), W(a + 1.05, yT + 1.05, d + 0.015), W(a, yT + 1.05, d + 0.015)], rk(['#8e3b34', '#7a4a35', '#4f5f7a'][Math.floor(rs(5) * 3)]), e.nx, 0, e.nz); esya++; sayac?.('kilim'); }
  if (YENI && !esya && rs(33) < 0.16 && en > 1.4) { const q = rs(34) < 0.5 ? s0 + 0.45 : s1 - 0.45, [x, , z] = W(q, 0, d + 0.42), [ax, , az] = W(q, 0, d + 0.02); canak(t, x, yT + 1.18, z, ax, yT + 0.9, az, 0.36, rk('#c9cac6'), rk('#6d7072')); esya++; sayac?.('balkonda çanak'); }
  if (mobil) return;
  if (rs(17) < 0.42 && !esya) { // saksılar: dolu korkulukta duvarın üstünde, demirde döşemede
    const n = 1 + Math.floor(rs(18) * 3), ust = acik ? yT + 0.02 : yT + (YENI ? 1.05 : 1.0), o = acik ? d - 0.3 : d - 0.15;
    for (let k = 0; k < n; k++) { const q = s0 + 0.3 + (en - 0.6) * ((k + 0.5) / n), h = 0.14 + 0.05 * rs(19 + k); kutu(t, e, q - 0.1, q + 0.1, o, o + 0.18, ust, ust + h, rk(rs(22) < 0.6 ? '#a4532f' : '#d9d5ca'), false); kutu(t, e, q - 0.12, q + 0.12, o - 0.02, o + 0.2, ust + h, ust + h + 0.2, rk(k % 2 ? '#3d6b2c' : '#5b7f2e'), false); } sayac?.('saksı');
  }
  if (acik && rs(23) < 0.32) { // tüp ya da kova
    const [x, , z] = W(rs(24) < 0.5 ? s0 + 0.3 : s1 - 0.3, 0, 0.3);
    if (rs(25) < 0.5) { const c = rk('#7e8b93'), k = rk('#5b5f62'); dikBoru(t, x, z, yT + 0.02, yT + 0.52, 0.15, 7, c, c); dikBoru(t, x, z, yT + 0.52, yT + 0.62, 0.05, 4, k, k); } else dikBoru(t, x, z, yT + 0.02, yT + 0.3, 0.15, 7, rk(['#3f6f9f', '#a33d35', '#d8d6cf'][Math.floor(rs(26) * 3)]), rk('#3a3d40'));
    sayac?.('tüp ya da kova');
  }
  if (rs(27) < 0.1 && fH > 2.5) { // bez perde: üst döşemeden sarkar
    const c = rk(['#a8573f', '#4f7a5b', '#5f7f9f', '#c9b48a'][Math.floor(rs(28) * 4)]), a0 = s0 + 0.05, a1 = s0 + en * (0.45 + 0.5 * rs(29)), y1 = yT + fH - 0.17, y0 = y1 - 0.9 - 0.4 * rs(30);
    for (const g of [1, -1]) { const v = [[a0, y0], [a1, y0], [a1, y1], [a0, y1]].map(([a, y]) => { const [x, , z] = W(a, 0, d - 0.02), [u, w] = kodUV(0, a, TIP.TENTE, 0, y - kot); return t.noktaA(x, y, z, c, u, w, a - a0, y - y0, a1 - a0, 1); }); t.yonlu(v[0], v[1], v[2], e.nx * g, 0, e.nz * g); t.yonlu(v[0], v[2], v[3], e.nx * g, 0, e.nz * g); } sayac?.('bez perde');
  }
}
// Çanak anten: güneye, 45° yukarı bakar (yayın uydusu güneyde, ufkun ~44° üstünde); (x, y, z) çanağın ortası, (ax, ay, az) tutunduğu yer
function canak(t, x, y, z, ax, ay, az, r, c, K) {
  const D = [0, 0.695, 0.719], n = CEPHE.mobil ? 10 : 16, nokta = (q, m, der, k) => t.nokta(x + Math.cos(q) * r * m, y + D[2] * Math.sin(q) * r * m + D[1] * der, z - D[1] * Math.sin(q) * r * m + D[2] * der, { r: c.r * k, g: c.g * k, b: c.b * k });
  // çukur yüzde gölge köşe renginden gelir: üst yarı koyu, alt yarı açık; ağız kenarı parlak bir halka, arkası düz gri
  const h = CEPHE.mobil ? [[0, -0.1], [1, 0]] : [[0, -0.1], [0.55, -0.07], [0.94, -0.012], [1, 0]], H = h.map(([m, der], j) => { const b = t.n; for (let i = 0; i < (m ? n : 1); i++) { const q = (i / n) * 2 * Math.PI; nokta(q, m, der, j === h.length - 1 ? 0.98 : 0.74 + 0.1 * m - 0.12 * m * Math.sin(q)); } return b; });
  for (let i = 0; i < n; i++) { const q = (i + 1) % n; t.yonlu(H[0], H[1] + i, H[1] + q, 0, D[1], D[2]); for (let j = 1; j + 1 < H.length; j++) { t.yonlu(H[j] + i, H[j + 1] + i, H[j + 1] + q, 0, D[1], D[2]); t.yonlu(H[j] + i, H[j + 1] + q, H[j] + q, 0, D[1], D[2]); } }
  { const m = nokta(0, 0, -0.12, 0.66), b = t.n; for (let i = 0; i < n; i++) nokta((i / n) * 2 * Math.PI, 1, -0.004, 0.74); for (let i = 0; i < n; i++) t.yonlu(m, b + i, b + ((i + 1) % n), 0, -D[1], -D[2]); }
  const lx = x, ly = y + D[1] * 0.36 - 0.1, lz = z + D[2] * 0.36; // alıcı kolu ve ayak: ince iki yüzlü şeritler
  for (const [p, q] of [[[x, y - r * 0.65, z + r * 0.6], [lx, ly, lz]], [[ax, ay, az], [x, y - D[1] * 0.1, z - D[2] * 0.1]]]) dortlu(t, [p, q, [q[0] + 0.03, q[1] + 0.03, q[2]], [p[0] + 0.03, p[1] + 0.03, p[2]]], K, 1, 0.3, 0.2, true);
}
// Dam ve çatı donatısı: baca, güneş enerjisi, su deposu, çanak, merdiven kulesi, yarım kat kolonları, dam ipinde çamaşır, klima.
// Uzakta (sade) yalnız merdiven kulesi çizilir: siluet yaklaşınca değişmesin.
function evDonati(t, { T, B, p, E, on, O, ux, uz, vx, vz, damY, duz, govde, ust, kot, zYuk, kat, cephe, duvarTip, dukkan, mobil, sade, rnd, sayac, baglam }) {
  if (sade && !B.kule) return;
  const dolu = [], METAL = rk('#b9bcbf'), BEYAZ = rk('#eceae4'), W = (a, b) => [O.cx + ux * a + vx * b, O.cz + uz * a + vz * b];
  const yer = (k, pay, r, ea = 0.8, eb = 0.8) => { // damda boş yer: kenardan pay, öbür eşyadan r uzakta
    for (let i = 0; i < 7; i++) { const [x, z] = W((rnd(k + i * 2) - 0.5) * O.boy * ea, (rnd(k + i * 2 + 1) - 0.5) * O.en * eb); if (icUzak(x, z, p) < pay || dolu.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r)) continue; dolu.push([x, z, r]); return [x, z]; }
    return null;
  };
  const blok = (x, z, hu, hv, y0, y1, c, tip, alt = false) => kutu(t, { ax: x - ux * hu, az: z - uz * hu, ex: ux, ez: uz, nx: vx, nz: vz }, 0, hu * 2, -hv, hv, y0, y1, c, alt, tip, kot);
  if (B.kule && O.en > 7) { // merdiven kulesi (dama çıkış)
    const q = yer(200, 1.9, 1.9, 0.6, 0.5); if (q) { blok(q[0], q[1], 1.5, 1.25, govde, govde + 2.35, cephe, duvarTip); if (!sade) { const e = kenarKur(q[0] - ux * 1.5 + vx * 1.25, q[1] - uz * 1.5 + vz * 1.25, q[0] + ux * 1.5 + vx * 1.25, q[1] + uz * 1.5 + vz * 1.25, vx, vz); yuz(t, e, 0.95, 1.8, govde + 0.05, govde + 2.0, 0.02, rk('#4b4f52'), TIP.METAL, kot); blok(q[0], q[1], 1.65, 1.4, govde + 2.35, govde + 2.45, rk(BETON_R), TIP.BETON, true); sayac?.('merdiven kulesi'); } }
  }
  if (sade) return;
  // baca: tuğla, briket, sıvalı ya da beton gövde ve başlık; ikincisi bazen boru
  for (let i = 0, n = B.baca + (kat === 1 && O.boy > 18 ? Math.min(3, Math.round(O.boy / 10) - 1) : 0); i < n; i++) {
    const q = duz ? yer(220 + i * 14, 0.55, 0.5, 0.92, 0.92) : yer(220 + i * 14, 0.9, 0.5, 0.72, 0.36); if (!q) continue;
    const y = damY(q[0], q[1]), boru = i > 0 && rnd(250) < 0.5, uc = (duz ? ust + 0.55 : Math.max(y + 0.75, damY(O.cx, O.cz) + 0.35)) + 0.35 * rnd(251 + i);
    if (boru) { dikBoru(t, q[0], q[1], y - 0.1, uc, 0.09, 6, rk(rnd(252) < 0.5 ? BORU : GALVANIZ)); dikBoru(t, q[0], q[1], uc + 0.06, uc + 0.14, 0.15, 6, rk('#6d6a64'), rk('#6d6a64')); }
    else { const [r, tip] = BACA_RENK[B.bacaTip], h = 0.24 + 0.08 * rnd(253 + i); blok(q[0], q[1], h, h, y - 0.3, uc, rk(r), tip); blok(q[0], q[1], h + 0.07, h + 0.07, uc, uc + 0.08, rk(BETON_R), TIP.BETON, true); if (!mobil) blok(q[0], q[1], h * 0.6, h * 0.6, uc + 0.08, uc + 0.2, rk('#2e2b29'), TIP.BETON); }
    sayac?.(i ? 'ikinci baca' : 'baca');
  }
  // güneş enerjisi: düz damda güneye eğik panel ve yatık depo; eğik çatıda güneye bakan yamaca yatar
  if (B.gunes) {
    const PANEL = rk('#26384a'), DEPO = rnd(260) < 0.7 ? BEYAZ : rk('#a9b1b5');
    if (duz) { const q = yer(262, 1.35, 1.3); if (q) { const [cx, cz] = q, y = govde + 0.55; geometriMatris(t, sekil('kutu', 2.0, 0.06, 1.15), cx, y, cz + 0.2, -0.7, 0, 0, PANEL); geometriMatris(t, sekil('silindirZ', 0.26, 0.26, 2.0, 8), cx, y + 0.55, cz - 0.35, 0, 0, 0, DEPO); for (const sx of [-0.85, 0.85]) geometriMatris(t, sekil('kutu', 0.05, 0.9, 0.05), cx + sx, govde + 0.45, cz - 0.3, 0, 0, 0, METAL); sayac?.('güneş enerjisi'); } }
    else if (T.cati !== 'tek' && O.en > 5.5 && O.boy > 6 && Math.abs(vz) > 0.35) { // uzun yamaçlardan güneye bakanı
      const g = vz > 0 ? 1 : -1, a0 = (rnd(270) - 0.5) * Math.max(0, O.boy - O.en - 1.2), b0 = O.en * 0.36, b1 = Math.max(0.35, b0 - 1.75), k = (a, b, h) => { const [x, z] = W(a, b * g); return [x, damY(x, z) + h, z]; };
      if ([[-1, b0], [1, b0], [-1, b1], [1, b1]].every(([a, b]) => { const [x, z] = W(a0 + a, b * g); return icUzak(x, z, p) > 0.25 && !dolu.some(([m, n, q]) => Math.hypot(m - x, n - z) < q + 0.35); })) {
        const K = [k(a0 - 0.95, b0, 0.14), k(a0 + 0.95, b0, 0.14), k(a0 + 0.95, b1, 0.16), k(a0 - 0.95, b1, 0.16)], A = [k(a0 - 0.95, b0, 0), k(a0 + 0.95, b0, 0), k(a0 + 0.95, b1, 0), k(a0 - 0.95, b1, 0)];
        dortlu(t, K, PANEL, vx * g * 0.4, 1, vz * g * 0.4, false, TIP.PVC); dortlu(t, [A[0], A[1], K[1], K[0]], METAL, vx * g, 0, vz * g); dortlu(t, [A[0], A[3], K[3], K[0]], METAL, -ux, 0, -uz); dortlu(t, [A[1], A[2], K[2], K[1]], METAL, ux, 0, uz);
        const [x, y, z] = k(a0, Math.max(0.1, b1 - 0.2), 0.36); geometriMatris(t, sekil('silindirZ', 0.24, 0.24, 1.9, 8), x, y, z, 0, -Math.atan2(uz, ux), 0, DEPO); dolu.push([...W(a0, ((b0 + b1) / 2) * g), 1.2]); sayac?.('güneş enerjisi');
      }
    }
  }
  if (B.depo) { const q = yer(280, 0.95, 0.75); if (q) { const R = rk(DEPO_RENK[Math.floor(rnd(294) * DEPO_RENK.length)]), h = 0.95 + 0.4 * rnd(295); blok(q[0], q[1], 0.6, 0.6, govde, govde + 0.32, rk('#9b968e'), TIP.BRIKET); dikBoru(t, q[0], q[1], govde + 0.32, govde + 0.32 + h, 0.55, 10, R, R); dikBoru(t, q[0], q[1], govde + 0.32 + h, govde + 0.4 + h, 0.2, 6, R, R); sayac?.('su deposu'); } }
  // çanak antenler: önce güneyi gören duvar (köşeye yakın, pencereye gelmez), yoksa dam ya da çatı. Tek katlı evin duvarında baş hizasındadır: yolun üstüne gelecekse öbür köşeye, o da olmazsa dama
  for (let i = 0; i < B.canak; i++) {
    const r = 0.36 + 0.08 * rnd(300 + i), G = E.filter((e) => e.nz > 0.25 && e.L > 3 && !(dukkan && on.has(e.k) && kat === 1)), e = G.length ? G[Math.floor(rnd(304 + i) * G.length)] : null;
    const f = kat === 1 ? 0 : 1 + Math.floor(rnd(310 + i) * (kat - 1)), bosMu = (a) => f > 0 || !baglam?.yolMesafe || baglam.yolMesafe(e.ax + e.ex * a + e.nx * 0.42, e.az + e.ez * a + e.nz * 0.42) > r + 0.1;
    const kos = e && (kat > 1 || rnd(308) < 0.45) ? (rnd(314 + i) < 0.5 ? [0.42, e.L - 0.42] : [e.L - 0.42, 0.42]).find(bosMu) : undefined;
    if (kos !== undefined) { const y = (f ? kot + zYuk + (f - 1) * T.katYuk + 1.75 : kot + Math.min(2.25, zYuk - 0.35)) + 0.35 * (rnd(318 + i) - 0.5), x = e.ax + e.ex * kos, z = e.az + e.ez * kos; canak(t, x + e.nx * 0.42, y, z + e.nz * 0.42, x, y - 0.12, z, r, BEYAZ, METAL); }
    else { const q = duz ? yer(322 + i * 14, 0.45, 0.45, 0.95, 0.95) : yer(322 + i * 14, 0.5, 0.4, 0.8, 0.8); if (!q) continue; const y = damY(q[0], q[1]); canak(t, q[0], y + (duz ? 1.0 : 0.62), q[1], q[0], y - 0.05, q[1] - 0.05, r, BEYAZ, METAL); }
    sayac?.(i ? 'ek çanak' : 'çanak');
  }
  if (B.kolon) { // yarım kalmış üst kat: köşelerde ve kenar boyunca kolonlar, tepesinde filiz
    const PAS = rk('#6e4a33'), C = rk('#a9a49a'), h = rnd(360) < 0.6 ? 0.9 + 0.5 * rnd(361) : 2.3; let n = 0;
    for (const e of E) { const m = Math.max(1, Math.round(e.L / 4.2)); for (let i = 0; i < m && n < 14; i++, n++) { const x = e.ax + e.ex * ((e.L * i) / m + 0.22) - e.nx * 0.22, z = e.az + e.ez * ((e.L * i) / m + 0.22) - e.nz * 0.22, y1 = govde + h * (0.85 + 0.3 * karistir(x, z, 362)); if (icUzak(x, z, p) < 0.05) continue; blok(x, z, 0.15, 0.15, govde, y1, C, TIP.BETON); if (!mobil) for (const a of [-0.09, 0.09]) dortlu(t, [[x + a, y1, z], [x + a + 0.02, y1, z], [x + a + 0.02, y1 + 0.55, z], [x + a, y1 + 0.55, z]], PAS, 0, 0, 1, true); } }
    sayac?.('yarım kat kolonları');
  }
  if (B.ip && !mobil) { // damda çamaşır ipi
    const q = yer(370, 1.7, 1.5); if (q) { const CR = ['#f2f0ea', '#7f9fc0', '#b5463f', '#e3d3a8', '#4c5b6b', '#d9a7a0'], n = (s, y) => [q[0] + ux * s, y, q[1] + uz * s]; for (const g of [-1, 1]) dikBoru(t, q[0] + ux * 1.45 * g, q[1] + uz * 1.45 * g, govde, govde + 1.75, 0.03, 4, METAL); for (let k = 0, a = -1.25; k < 5 && a < 0.95; k++) { const w = 0.35 + 0.25 * rnd(385 + k), h = 0.5 + 0.45 * rnd(391 + k); dortlu(t, [n(a, govde + 1.68 - h), n(a + w, govde + 1.68 - h), n(a + w, govde + 1.68), n(a, govde + 1.68)], rk(CR[Math.floor(rnd(397 + k) * CR.length)]), vx, 0, vz, true); a += w + 0.07; } sayac?.('damda çamaşır'); }
  }
  if (B.klima && !mobil) { const e = E.filter((q) => q.L > 4).sort((a, b) => b.L - a.L)[1]; if (e) { const s = 0.5 + rnd(410) * 0.4, y = kot + (kat > 1 ? zYuk + 0.35 : zYuk - 0.85); kutu(t, e, s, s + 0.8, 0.06, 0.36, y, y + 0.55, rk('#dfe0dc'), true, TIP.PVC, kot); yuz(t, e, s + 0.1, s + 0.52, y + 0.07, y + 0.48, 0.365, rk('#4c5052'), TIP.METAL, kot); sayac?.('klima'); } }
}
function aksesuar(t, T, p, E, on, damY, kot, zYuk, kat, cephe, O, mobil) {
  let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2;
  const r = karistir(cx, cz, 21), r2 = karistir(cz, cx, 22), BEYAZ = rk('#eceae4'), PANEL = rk('#26384a'), METAL = rk('#b9bcbf');
  if (T.cati === 'duz' && r < 0.55) { // güneşli su ısıtıcısı: panel güneye (+z) 40° eğik, arkasında yatay depo
    const y = damY + 0.55;
    geometriMatris(t, sekil('kutu', 2.0, 0.06, 1.15), cx, y, cz + 0.2, -0.7, 0, 0, PANEL);
    geometriMatris(t, sekil('silindirZ', 0.26, 0.26, 2.0, 8), cx, y + 0.55, cz - 0.35, 0, 0, 0, BEYAZ);
    for (const sx of [-0.85, 0.85]) geometriMatris(t, sekil('kutu', 0.05, 0.9, 0.05), cx + sx, damY + 0.45, cz - 0.3, 0, 0, 0, METAL);
  }
  if (T.cati === 'duz' && karistir(cx, cz, 77) < 0.45 && O.boy > 6) { // su deposu (ayaklı plastik tank)
    const r3 = (O.aci * Math.PI) / 180, a = O.boy * 0.28 * (karistir(cz, cx, 78) < 0.5 ? 1 : -1), x = O.cx + Math.cos(r3) * a, z = O.cz + Math.sin(r3) * a;
    const R = rk(DEPO_RENK[Math.floor(karistir(cx, cz, 79) * DEPO_RENK.length)]);
    geometriMatris(t, sekil('silindir', 0.55, 0.55, 1.15, mobil ? 8 : 12), x, damY + 0.5 + 0.58, z, 0, 0, 0, R);
    geometriMatris(t, sekil('silindir', 0.2, 0.2, 0.08, 8), x, damY + 1.69, z, 0, 0, 0, R);
    if (!mobil) for (const [sx, sz] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) geometriMatris(t, sekil('kutu', 0.05, 0.5, 0.05), x + sx, damY + 0.25, z + sz, 0, 0, 0, METAL);
  }
  if (r2 < 0.6 && kat >= 2) { // çanak anten: ön yüzde, bir pencerenin yanında
    const ons = E.filter((e) => on.has(e.k) && e.L > 4);
    const e = ons[Math.floor(karistir(cx, cz, 23) * ons.length)];
    if (e) {
      const s = e.L * (0.2 + 0.6 * karistir(cz, cx, 24)), f = 1 + Math.floor(karistir(cx, cz, 25) * (kat - 1)), y = kot + zYuk + (f - 1) * T.katYuk + 1.9;
      const x = e.ax + e.ex * s + e.nx * 0.45, z = e.az + e.ez * s + e.nz * 0.45, yon = Math.atan2(e.nx, e.nz);
      geometriMatris(t, sekil('silindirX', 0.42, 0.36, 0.06, 12), x, y, z, -0.35, yon, 0, BEYAZ);
      geometriMatris(t, sekil('kutu', 0.05, 0.05, 0.5), e.ax + e.ex * s + e.nx * 0.2, y - 0.25, e.az + e.ez * s + e.nz * 0.2, 0, yon, 0, METAL);
    }
  }
}

function geometriEkle(t, g, x, y, z, c) {
  g.translate(x, y, z);
  const P = g.attributes.position, A = P.array, bas = t.n; // erişimci yerine dizi (düz Float32, itemSize 3: getX ile aynı)
  for (let i = 0; i < P.count; i++) t.nokta(A[i * 3], A[i * 3 + 1], A[i * 3 + 2], c);
  if (g.index) { const I = g.index.array; for (let i = 0; i < g.index.count; i += 3) t.ucgen(bas + I[i], bas + I[i + 1], bas + I[i + 2]); }
  else for (let i = 0; i < P.count; i += 3) t.ucgen(bas + i, bas + i + 1, bas + i + 2);
  g.dispose();
}

export function binaGeometrisi(tanim, zemin, baglam) {
  const t = new Toplayici(), { tabelalar, onYuz } = binaYap(tanim, zemin, t, baglam);
  return { geometri: t.geometri(), tabelalar, onYuz };
}
