// Parametrik bina üreticisi: taban (OSM / Microsoft / elle çizilmiş) + tanım → köşe renkli üçgenler.
// Doku yok: pencere, vitrin, kepenk, tabela, tente, balkon, çatı, kubbe, minare hepsi geometri. Böylece her üslupta
// (low-poly, çizgi film, gerçekçi...) aynı bina doğru görünür ve her ölçü canlı değiştirilebilir.
// Tanımın alanları SEMA'da; düzenleyici paneli SEMA'dan kendiliğinden kurar.
import * as THREE from './lib/three.module.js';
import { normalHesap, kureHesap, kaydirHesap } from './hizli-geo.js';
import { CEPHE, TIP, kodUV, cepheKayit, BRIKET_RENK } from './bina-cephe.js';
import { kalipVar, kalipYap } from './bina-kalip.js';
import { DOGU, ILCE_MERKEZ } from './ilce.js';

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
  { grup: 'Çatı', alan: 'cati', ad: 'Çatı', tip: 'secim', secenek: [['duz', 'Düz (teras)'], ['kirma', 'Kırma'], ['besik', 'Beşik']] },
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
  constructor() { this.kap = 2048; this.p = new Float64Array(6144); this.c = new Float64Array(6144); this.u = new Float64Array(4096); this.i = new Uint32Array(6144); this.ni = 0; this.n = 0; this.a = null; }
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
    const P = g.attributes.position.array, N = normalHesap(P, g.index.array, g.index.count);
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
    t.yarim = kat >= 2 && karistir(cx, cz, 31) < 0.18;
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
function kutu(t, E, s0, s1, o0, o1, y0, y1, c, altYuz = false, tip = 0, kot = 0) {
  const X = (s, o) => E.ax + E.ex * s + E.nx * o, Z = (s, o) => E.az + E.ez * s + E.nz * o;
  const ms = (s0 + s1) / 2, mo = (o0 + o1) / 2, mx = X(ms, mo), my = (y0 + y1) / 2, mz = Z(ms, mo);
  const kose = (s, o, y) => { const x = X(s, o), z = Z(s, o); if (!tip) return t.nokta(x, y, z, c); const [u, v] = kodUV(0, s, tip, 0, y - kot); return t.nokta(x, y, z, c, u, v); };
  const yuzEkle = (sA, oA, yA, sB, oB, yB, sC, oC, yC, sD, oD, yD) => {
    const i0 = kose(sA, oA, yA), i1 = kose(sB, oB, yB), i2 = kose(sC, oC, yC), i3 = kose(sD, oD, yD);
    const fx = (X(sA, oA) + X(sC, oC)) / 2 - mx, fy = (yA + yC) / 2 - my, fz = (Z(sA, oA) + Z(sC, oC)) / 2 - mz;
    t.yonlu(i0, i1, i2, fx, fy, fz); t.yonlu(i0, i2, i3, fx, fy, fz);
  };
  // köşeler: a (s0,o0,y0) b (s1,o0,y0) cc (s1,o1,y0) d (s0,o1,y0) · e (s0,o0,y1) f (s1,o0,y1) g (s1,o1,y1) h (s0,o1,y1)
  yuzEkle(s0, o1, y0, s1, o1, y0, s1, o1, y1, s0, o1, y1); // d cc g h
  yuzEkle(s0, o0, y1, s1, o0, y1, s1, o1, y1, s0, o1, y1); // e f g h
  yuzEkle(s0, o0, y0, s0, o1, y0, s0, o1, y1, s0, o0, y1); // a d h e
  yuzEkle(s1, o0, y0, s1, o1, y0, s1, o1, y1, s1, o0, y1); // b cc g f
  yuzEkle(s0, o0, y0, s1, o0, y0, s1, o0, y1, s0, o0, y1); // a b f e
  if (altYuz) yuzEkle(s0, o0, y0, s1, o0, y0, s1, o1, y0, s0, o1, y0); // a b cc d
}
// yerel koordinatlı düzlem (aCep: u, v, en, boy): Q(a, b) → dünya; ciftYuz: arkası da (ayrı köşelerle)
function yerelYuz(t, Q, a0, a1, b0, b1, c, tip, kot, ciftYuz = false, nx = 0, nz = 0) {
  const W = a1 - a0, H = b1 - b0;
  for (const yon of ciftYuz ? [1, -1] : [1]) {
    const v = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => { const [x, y, z, s] = Q(a, b); const [uu, vv] = kodUV(0, s, tip, 0, y - kot); return t.noktaA(x, y, z, c, uu, vv, a - a0, b - b0, W, H); });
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

const DEMIR = new Set(['#3d3f42', '#5b4a3a', '#e9e6df']); // varsayilanTanim'daki demir korkuluk renkleri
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
  // onKot: zemin kat, ön yüzün önündeki yerden başlar (arkası yamaca gömülü dükkânlar); yoksa tabanın en yüksek köşesinden
  const onE = T.onKot ? E.filter((e) => on.has(e.k)) : [];
  const kot = onE.length ? onE.reduce((a, e) => a + zemin.y(e.ax, e.az) + zemin.y(e.bx, e.bz), 0) / (2 * onE.length) : yMax, taban = yMin - 0.6, govde = kot + zYuk + (kat - 1) * T.katYuk;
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
  const konut = stil === 0;
  const sove = konut && T.sove ? rk(T.sove) : null;
  const yarimKat = T.yarim && kat >= 2 && !cami && !tarihi, yarimY = govde - T.katYuk;
  let kapiKondu = dukkan, girisKondu = false;
  const onBellek = new Map(), onAl = (kapi, dukK, balK, penYok) => {
    const fl = (kapi ? 1 : 0) + (dukK ? 2 : 0) + (balK ? 4 : 0) + (penYok ? 8 : 0);
    let K = onBellek.get(fl);
    if (K === undefined) onBellek.set(fl, (K = cepheKayit({ P: T.pAralik, W: T.pEn, H: T.pBoy, alt: T.pAlt, katY: T.katYuk, zY: zYuk, kapi, dukkan: dukK, balkon: balK, penYok, bAr: T.bAralik, cerceve: T.cerceve, stil })));
    return K;
  };
  // duvar dörtgeni: köşeler pencere ızgarasını taşır (K: ön ayar, s' = s − pay, nB, h = y − kot)
  const duvar = (e, y0, y1, c, tip, K, nB, pay, isaret = false) => {
    if (y1 - y0 < 0.01) return;
    const P = (s, y) => { const k = kodUV(K, s - pay, tip, nB, y - kot), x = e.ax + e.ex * s, z = e.az + e.ez * s; return isaret ? t.noktaA(x, y, z, c, k[0], k[1], 0, 0, -1, 0) : t.nokta(x, y, z, c, k[0], k[1]); };
    const v0 = P(0, y0), v1 = P(e.L, y0), v2 = P(e.L, y1), v3 = P(0, y1);
    t.ucgen(v0, v1, v2); t.ucgen(v0, v2, v3);
  };
  const isNoktalari = []; // soba borusu çıkışları (her binada en çok bir)
  const soba = detay && (konut || T.tur === 'depo') && !cami && rnd(1) < 0.4;
  const sobaKenar = soba ? Math.floor(rnd(2) * E.length) : -1;

  for (const e of E) {
    const onYuz = on.has(e.k), sagirMi = !!sagir?.has(cevir(e.k)), yCephe = sagirMi && T.sagirRenk ? rk(T.sagirRenk) : cephe;
    let nB = Math.floor(e.L / T.pAralik);
    if (nB < 1 && e.L > T.pEn + 0.6) nB = 1;
    const pay = (e.L - nB * T.pAralik) / 2;
    const kapiBu = !kapiKondu && onYuz && nB >= 1;
    if (kapiBu) kapiKondu = true;
    const dukK = dukkan && onYuz && e.L >= 2.5, balK = !!T.balkon && onYuz && !cami, penVar = !!T.pencere && !sagirMi;
    const K = nB >= 1 && (penVar || kapiBu) ? onAl(kapiBu, dukK, balK, !penVar) : 0;
    duvar(e, taban, kot + zYuk, sagirMi ? yCephe : onYuz || !dukkan ? zRenk : cephe, duvarTip, K, nB, pay, detay && dukK);
    if (yarimKat) { duvar(e, kot + zYuk, yarimY, cephe, duvarTip, K, nB, pay); duvar(e, yarimY, ust, rk('#9b968e'), TIP.BOS, K, nB, pay); }
    else duvar(e, kot + zYuk, ust, yCephe, duvarTip, K, nB, pay);
    if (!detay) continue;
    if (sove && e.L > 2) {
      const bas = dukK ? kot + zYuk : kot;
      const bit = duz ? ust : govde;
      kutu(t, e, -0.09, e.L + 0.09, 0, 0.19, bit - 0.29, bit, sove, true, TIP.SIVA, kot);
      for (const a of [0, e.L - 0.24])
        kutu(t, e, a, a + 0.24, 0, 0.085, bas, bit - 0.29, sove, false, TIP.SIVA, kot);
      if (onYuz) {
        const a = e.L - 0.13;
        kutu(t, e, a - 0.05, a + 0.05, 0.09, 0.2, taban, bit, rk('#515354'), true, TIP.METAL, kot);
        for (let y = bas + 0.6; y < bit; y += T.katYuk)
          kutu(t, e, a - 0.065, a + 0.065, 0.08, 0.216, y, y + 0.06, rk('#969799'), true, TIP.METAL, kot);
      }
    }
    if (T.silme) for (let f = 1; f < kat; f++) { const y = kot + zYuk + (f - 1) * T.katYuk; kutu(t, e, 0, e.L, 0, 0.06, y - 0.12, y + 0.08, rk(T.silmeRenk, '#bbb'), true, TIP.SIVA, kot); }
    // düz dam: korkuluk duvarının iç yüzü ve üst kapağı
    if (duz && !cami) {
      yuz(t, { ...e, ax: e.bx, az: e.bz, ex: -e.ex, ez: -e.ez, nx: -e.nx, nz: -e.nz }, 0.2, e.L - 0.2, govde, ust, 0.2, cephe, duvarTip, kot);
      kutu(t, e, 0, e.L, -0.2, 0.02, ust, ust + 0.06, rk(BETON_R), false, TIP.BETON, kot);
    }

    // dükkân cephesi: vitrin (içi gölgelendiricide), kepenk kutusu, yarı inik kepenk, tabela, çizgili tente
    if (dukK) {
      const parca = Math.max(1, Math.round((e.L - 0.6) / 4)), vy0 = kot + 0.15, vy1 = kot + zYuk - 0.95;
      // apartman girişi (tanımda giris: true ya da önündeki dükkân sayısı): dükkânların arasında 2,4 m'lik kapı bölmesi; binada bir kez
      const gir = !girisKondu && T.giris != null && T.giris !== false && e.L >= 9 ? Math.min(parca, T.giris === true ? Math.ceil(parca / 2) : Math.max(0, Math.round(T.giris))) : -1;
      const gEn = gir >= 0 ? 2.4 : 0, w = (e.L - 0.6 - gEn) / parca;
      if (gir >= 0) { girisKondu = true; apartmanGirisi(t, e, 0.3 + gir * w, gEn, kot, zYuk, zemin, sove ?? rk(T.cerceve, '#efece6')); }
      const Q = (o) => (a, b) => [e.ax + e.ex * a + e.nx * o, b, e.az + e.ez * a + e.nz * o, a];
      for (let i = 0; i < parca; i++) {
        const gKay = gir >= 0 && i >= gir ? gEn : 0, a0 = 0.3 + i * w + gKay + 0.15, a1 = 0.3 + (i + 1) * w + gKay - 0.15;
        yerelYuz(t, Q(0.05), a0, a1, vy0, vy1, rk(T.vitrin, '#3a4a55'), TIP.VITRIN, kot);
        if (karistir(cx0 + i, cz0, 71) < 0.3) { const k = 0.25 + 0.6 * karistir(cz0, cx0 + i, 72); yerelYuz(t, Q(0.08), a0 - 0.05, a1 + 0.05, vy1 - (vy1 - vy0) * k, vy1, rk(T.kepenk, '#9aa3a8'), TIP.KEPENK, kot); }
      }
      kutu(t, e, 0.3, e.L - 0.3, 0, 0.12, kot + zYuk - 0.95, kot + zYuk - 0.75, rk(T.kepenk, '#9aa3a8'), true, TIP.METAL, kot);
      const tBoy = sinir(T.tabelaBoy ?? NaN, 0.3, 2, 0.5); // tabela yazısının boyu (m); büyük tabela yukarı doğru büyür
      kutu(t, e, 0.4, e.L - 0.4, 0, 0.16, kot + zYuk - 0.72, kot + zYuk - 0.62 + tBoy, rk(T.tabelaRenk, '#9b2d20'));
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

    // pencere çevresi geometrisi (boyalı pencerelerle aynı yerler): denizlik + panjur kutusu (bilgisayarda),
    // balkon, kapı saçağı, soba borusu ve isi
    if (nB < 1 || (!penVar && !kapiBu)) continue;
    for (let f = 0; f < kat; f++) {
      if (f === 0 && dukK) continue;
      const yT = f === 0 ? kot : kot + zYuk + (f - 1) * T.katYuk, fH = f === 0 ? zYuk : T.katYuk;
      const bosKat = yarimKat && f === kat - 1;
      for (let i = 0; i < nB; i++) {
        const s = pay + (i + 0.5) * T.pAralik;
        if (f === 0 && kapiBu && i === Math.floor(nB / 2)) { // kapı saçağı
          const ky = yT + Math.min(2.2, fH - 0.3);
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
        const balkon = balK && f >= 1 && i % T.bAralik === 0;
        const y0 = yT + T.pAlt, y1 = Math.min(yT + T.pAlt + T.pBoy, yT + fH - 0.2), w = T.pEn / 2;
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
            kutu(t, e, s0, s1, d - 0.1, d, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
            kutu(t, e, s0, s0 + 0.1, 0, d - 0.1, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
            kutu(t, e, s1 - 0.1, s1, 0, d - 0.1, yT + 0.02, yT + 1.0, kc, false, TIP.SIVA, kot);
          }
          if (!mobil && konut && karistir(cx0 + s, cz0 + f, 73) < 0.55) { // saksılar
            const n = 1 + Math.floor(karistir(cz0 + f, cx0 + s, 74) * 3);
            for (let k = 0; k < n; k++) { const sk = s0 + 0.3 + (s1 - s0 - 0.6) * ((k + 0.5) / n); kutu(t, e, sk - 0.12, sk + 0.12, d - 0.32, d - 0.1, yT + 0.02, yT + 0.24, rk('#a4532f'), false); kutu(t, e, sk - 0.1, sk + 0.1, d - 0.3, d - 0.12, yT + 0.24, yT + 0.42, rk(k % 2 ? '#3d6b2c' : '#5b7f2e'), false); }
          }
          continue;
        }
        if (sove && !bosKat && (onYuz || !mobil)) {
          const renk = onYuz && i % 2 === 0 ? sove : rk('#eae4d9');
          for (const a of [s - w - 0.115, s + w])
            kutu(t, e, a, a + 0.115, 0, 0.115, y0 - 0.07, y1, renk, true, TIP.SIVA, kot);
          kutu(t, e, s - w - 0.14, s + w + 0.14, 0, 0.146, y1, y1 + 0.19, renk, true, TIP.SIVA, kot);
          kutu(t, e, s - w - 0.16, s + w + 0.16, 0, 0.18, y0 - 0.09, y0, rk(MERMER_R), true, TIP.MERMER, kot);
        } else if (!mobil && !bosKat) {
          kutu(t, e, s - w - 0.1, s + w + 0.1, 0, 0.09, y0 - 0.055, y0, rk(MERMER_R), false, TIP.MERMER, kot); // denizlik
          if (konut) kutu(t, e, s - w - 0.03, s + w + 0.03, 0, 0.1, y1, y1 + 0.2, rk(T.cerceve, '#efece6'), true, TIP.PVC, kot); // panjur kutusu
        }
        // soba borusu: pencerenin yanından duvara girer, yukarı çıkar; üstünde is
        const paye = T.pAralik - T.pEn;
        if (e.k === E[sobaKenar]?.k && !isNoktalari.length && !bosKat && paye > 0.9 && i === Math.min(nB - 1, Math.floor(rnd(3) * nB)) && f === Math.min(kat - 1, Math.floor(rnd(4) * Math.min(kat, 3)))) {
          const sp = Math.min(e.L - 0.45, s + w + paye / 2), cy = yT + fH * 0.72;
          isNoktalari.push([sp, cy]);
          const bx = e.ax + e.ex * sp, bz = e.az + e.ez * sp, yon = Math.atan2(e.nx, e.nz), B = rk(BORU);
          geometriMatris(t, new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6).rotateX(Math.PI / 2), bx + e.nx * 0.2, cy, bz + e.nz * 0.2, 0, yon, 0, B);
          geometriMatris(t, new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), bx + e.nx * 0.4, cy + 0.44, bz + e.nz * 0.4, 0, 0, 0, B);
          geometriMatris(t, new THREE.ConeGeometry(0.14, 0.12, 6), bx + e.nx * 0.4, cy + 0.98, bz + e.nz * 0.4, 0, 0, 0, B);
          if (duvarTip === TIP.SIVA) yerelYuz(t, (a, b) => [e.ax + e.ex * a + e.nx * 0.02, b, e.az + e.ez * a + e.nz * 0.02, a - pay], sp - 0.4, sp + 0.4, cy + 0.1, cy + 1.7, f === 0 && !dukkan ? zRenk : cephe, TIP.IS, kot);
        }
      }
    }
  }

  // çatı
  const catiRenk = rk(T.catiRenk, '#8f8a84'), O = tabanOlcu(p);
  const dikdortgen = Math.abs(alan(p)) / Math.max(1e-6, O.en * O.boy) > 0.82;
  const r = (O.aci * Math.PI) / 180, ux = Math.cos(r), uz = Math.sin(r), vx = -uz, vz = ux;
  // elle çizilmiş köşeli taban: çatı dikdörtgen değil tabanın kendi köşelerinden yükselir (yoksa saçak duvardan metrelerce taşar)
  const kirik = !duz && !cami && !tarihi && T.mahalle && (p.length !== 8 || Math.abs(alan(p)) / Math.max(1e-6, O.en * O.boy) < 0.965) ? cokgenCati(p, O.en / 2) : null;
  if (kirik) {
    const D = halkaKay(p, -T.tasma), I = kirik.p, yI = ust + kirik.d * Math.tan((T.egim * Math.PI) / 180), n = p.length / 2, alt = catiRenk.clone().multiplyScalar(0.6);
    for (let i = 0; i < n; i++) { // her kenardan bir eğik yüz; sac olukları eğim yönünde
      const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez) || 1, k = (x, z) => ((x - p[i * 2]) * ex + (z - p[i * 2 + 1]) * ez) / L, y = (Q, m, yy) => { const [u, v] = kodUV(0, k(Q[m * 2], Q[m * 2 + 1]) + 100, TIP.SAC, 0, 0); return t.nokta(Q[m * 2], yy, Q[m * 2 + 1], catiRenk, u, v); };
      const a = y(D, i, ust), b = y(D, j, ust), c = y(I, j, yI), d = y(I, i, yI); t.yonlu(a, b, c, 0, 1, 0); t.yonlu(a, c, d, 0, 1, 0);
    }
    for (const [Q, yy, ren, tip, yon] of [[I, yI, catiRenk, TIP.SAC, 1], [D, ust - 0.02, alt, TIP.BETON, -1]]) { // üst düzlük ve saçak altı
      const v2 = [], bas = t.n; for (let i = 0; i < Q.length; i += 2) { v2.push(new THREE.Vector2(Q[i], Q[i + 1])); const [u, v] = kodUV(0, (Q[i] - cx0) * ux + (Q[i + 1] - cz0) * uz + 100, tip, 0, 0); t.nokta(Q[i], yy, Q[i + 1], ren, u, v); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2, [])) t.yonlu(bas + a, bas + b, bas + c, 0, yon, 0);
    }
  } else if (duz || !dikdortgen) {
    const v2 = []; for (let i = 0; i < p.length; i += 2) v2.push(new THREE.Vector2(p[i], p[i + 1]));
    const yuzler = THREE.ShapeUtils.triangulateShape(v2, []), bas = t.n, yC = duz ? govde : ust;
    const damR = duz && !cami && !tarihi ? catiRenk.clone().lerp(rk('#8a857d'), 0.78) : catiRenk;
    for (let i = 0; i < p.length; i += 2) { const dx = p[i] - cx0, dz = p[i + 1] - cz0, [u, v] = kodUV(0, dx * ux + dz * uz + 100, TIP.DAM, 0, dx * vx + dz * vz + 45); t.nokta(p[i], yC, p[i + 1], damR, u, v); }
    for (const [a, b, c] of yuzler) t.yonlu(bas + a, bas + b, bas + c, 0, 1, 0);
  } else {
    const hu = O.boy / 2 + T.tasma, hv = O.en / 2 + T.tasma, H = (O.en / 2) * Math.tan((T.egim * Math.PI) / 180);
    const rl = T.cati === 'besik' ? hu : Math.max(0, hu - hv);
    const sacUV = (a, b) => kodUV(0, a, TIP.SAC, 0, 0);
    const P = (a, b, y, c, tip = TIP.SAC) => { const [u, v] = tip === TIP.SAC ? sacUV(a, b) : kodUV(0, a, tip, 0, y - kot); return t.nokta(O.cx + ux * a + vx * b, y, O.cz + uz * a + vz * b, c, u, v); };
    const C = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => P(a, b, ust, catiRenk));
    const R1 = P(-rl, 0, ust + H, catiRenk), R2 = P(rl, 0, ust + H, catiRenk);
    const dis = (a, b) => [ux * a + vx * b, vz * b + uz * a];
    const ekle4 = (A, B, Cc, D, da, db, dy) => { const [dx, dz] = dis(da, db); t.yonlu(A, B, Cc, dx, dy, dz); t.yonlu(A, Cc, D, dx, dy, dz); };
    ekle4(C[0], C[1], R2, R1, 0, -1, 1);
    ekle4(C[2], C[3], R1, R2, 0, 1, 1);
    if (T.cati === 'besik') { // alınlıklar: duvar rengi (sıva, penceresiz)
      const g = [P(hu, -hv, ust, cephe, duvarTip), P(hu, hv, ust, cephe, duvarTip), P(rl, 0, ust + H, cephe, duvarTip), P(-hu, hv, ust, cephe, duvarTip), P(-hu, -hv, ust, cephe, duvarTip), P(-rl, 0, ust + H, cephe, duvarTip)];
      let [dx, dz] = dis(1, 0); t.yonlu(g[0], g[1], g[2], dx, 0, dz);
      [dx, dz] = dis(-1, 0); t.yonlu(g[3], g[4], g[5], dx, 0, dz);
    } else {
      let [dx, dz] = dis(1, 0); t.yonlu(C[1], C[2], R2, dx, 1, dz);
      [dx, dz] = dis(-1, 0); t.yonlu(C[3], C[0], R1, dx, 1, dz);
    }
    if (T.tasma > 0.05) { // saçak altı
      const alt = catiRenk.clone().multiplyScalar(0.6), S = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => P(a, b, ust - 0.02, alt, TIP.BETON));
      t.yonlu(S[0], S[1], S[2], 0, -1, 0); t.yonlu(S[0], S[2], S[3], 0, -1, 0);
    }
    if (detay && !cami) {
      // mahya: sırt boyunca ters V başlık
      const mR = catiRenk.clone().multiplyScalar(0.88), mw = 0.16;
      for (const sb of [-1, 1]) { const a = P(-rl - 0.02, 0, ust + H + 0.04, mR, TIP.METAL), b = P(rl + 0.02, 0, ust + H + 0.04, mR, TIP.METAL), c = P(rl + 0.02, sb * mw, ust + H - mw * Math.tan((T.egim * Math.PI) / 180) + 0.03, mR, TIP.METAL), d = P(-rl - 0.02, sb * mw, ust + H - mw * Math.tan((T.egim * Math.PI) / 180) + 0.03, mR, TIP.METAL); const [dx, dz] = dis(0, sb); t.yonlu(a, b, c, dx, 1, dz); t.yonlu(a, c, d, dx, 1, dz); }
      if (!mobil) { // oluk ve iniş boruları (uzun saçaklar)
        const G = rk(GALVANIZ);
        for (const sb of [-1, 1]) {
          geometriMatris(t, new THREE.BoxGeometry(hu * 2, 0.1, 0.12), O.cx + vx * sb * (hv + 0.04), ust - 0.06, O.cz + vz * sb * (hv + 0.04), 0, -r, 0, G);
          const a = sb * (O.boy / 2 - 0.12), b = sb * (O.en / 2 + 0.07), x = O.cx + ux * a + vx * b, z = O.cz + uz * a + vz * b;
          geometriMatris(t, new THREE.CylinderGeometry(0.045, 0.045, ust - kot - 0.05, 6), x, (ust + kot) / 2, z, 0, 0, 0, G);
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
  if (detay && T.filiz && duz && !cami && !tarihi) { // damda filiz demirleri (kolon başlarında; bilgisayarda ikişer)
    const PAS = rk('#6e4a33'), cubuk = (x, z, h) => {
      for (const [ax, az] of [[0.016, 0], [0, 0.016]]) {
        const a = t.nokta(x - ax, govde, z - az, PAS), b = t.nokta(x + ax, govde, z + az, PAS), c = t.nokta(x + ax, govde + h, z + az, PAS), d = t.nokta(x - ax, govde + h, z - az, PAS);
        t.ucgen(a, b, c); t.ucgen(a, c, d); t.ucgen(a, c, b); t.ucgen(a, d, c); // iki yüzlü
      }
    };
    for (const e of E) { const n = Math.max(1, Math.round(e.L / 3.6)); for (let i = 0; i < n; i++) { const x = e.ax + e.ex * (e.L * i / n) - e.nx * 0.22, z = e.az + e.ez * (e.L * i / n) - e.nz * 0.22; cubuk(x, z, 0.8 + 0.25 * karistir(x, z, 75)); if (!mobil) cubuk(x + e.ex * 0.12, z + e.ez * 0.12, 0.75 + 0.3 * karistir(z, x, 76)); } }
  }
  if (detay && !cami && !tarihi && T.tur !== 'depo') aksesuar(t, T, p, E, on, duz ? govde : ust, kot, zYuk, kat, cephe, O, mobil);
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
