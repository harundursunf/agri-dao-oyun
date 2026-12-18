// Av torbası: vurulan av torbaya girer (kalıcı, localStorage), Av Bayii'nde satılır. Vuruş raporu: hayvanın yandan
// silueti üstünde isabet noktaları (kırmızı), bölge, uzaklık, ağırlık, et kalitesi ve tahmini değer.
// Av kipi (kipler/av.js) ile Av Bayii (av-bayii.js) ortak kullanır; bayi bu dosyayı av modülleri yüklenmeden de açar.

export const TORBA_KAYIT = 'agrida_av_torba_v1';
// Av Bayii (av-bayii.js): Rıfkı Başkaya Caddesi, çarşıya ~140 m; 6 katlı binanın (u-3814_-2859_576) sokağa bakan zemin katı.
// Cephe ortası ve cephe doğrultusu; dışa bakan yön kurulumda seçilir (dışarısı bina olmamalı). Harita durak ve yol tarifi de buradan.
// (İlk yer bu binanın yan duvarıydı: komşu bina 2 m ötede, dükkân aralıkta kalıyordu.)
export const AV_BAYI = { x: -3810.9, z: -2863.3, ex: -0.8053, ez: -0.5928, en: 8.94, bina: 'u-3814_-2859_576' };
export const BOLGE_AD = {
  bas: 'Baştan', boyun: 'Boyundan', kalp: 'Kalp-akciğer', omuz: 'Omuzdan', sirt: 'Sırttan (omurga)', karin: 'Karından',
  arka: 'Buttan', on: 'Göğüsten', sacma: 'Saçma', tufek: 'Tüfek mermisi',
};
const AD = { geyik: 'Geyik', tavsan: 'Tavşan', keklik: 'Keklik', domuz: 'Yaban domuzu', tilki: 'Tilki' };
// taban fiyat (₺): keklik ve tavşan tane başı; geyik ve domuz kilo başı (karkas) + erkekte boynuz / azı dişi; tilki postu
const TABAN = { keklik: 220, tavsan: 420, geyikKg: 16, boynuz: 1400, domuzKg: 12, azi: 800, tilki: 650 };
export const FIYAT_YAZI = 'keklik 220 ₺, tavşan 420 ₺, tilki postu 650 ₺, geyik eti kilosu 16 ₺ (erkekte boynuz +1.400 ₺), domuz eti kilosu 12 ₺ (erkekte azı dişi +800 ₺)';

// ---- fişek: arabadaki kutular (stok, Av Bayii'nden alınır) ve elde/fişeklikte olanlar; kalıcı ----
export const FISEK_KAYIT = 'agrida_av_fisek_v1';
export const FISEK = { tufek: { ad: 'Tüfek fişeği', kutu: 20, fiyat: 600, kap: 5, el: 30 }, cifte: { ad: 'Saçma fişeği', kutu: 25, fiyat: 375, kap: 2, el: 40 } };
export function fisekOku() {
  let f = null; try { f = JSON.parse(localStorage.getItem(FISEK_KAYIT) ?? 'null'); } catch {}
  if (!f?.stok || !f?.el) f = { stok: { tufek: 40, cifte: 50 }, el: { tufek: { sarjor: 5, yedek: 30 }, cifte: { sarjor: 2, yedek: 40 } } }; // ilk çıkış: av çantası dolu
  return f;
}
export function fisekYaz(f) { try { localStorage.setItem(FISEK_KAYIT, JSON.stringify(f)); } catch {} try { dispatchEvent(new Event('av-fisek')); } catch {} }

export function torbaOku() { try { const l = JSON.parse(localStorage.getItem(TORBA_KAYIT) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export function torbaYaz(l) { try { localStorage.setItem(TORBA_KAYIT, JSON.stringify(l)); } catch {} try { dispatchEvent(new Event('av-torba')); } catch {} } // Av Bayii dinler
export function torbaEkle(k) { const l = torbaOku(); l.push(k); torbaYaz(l); return l; }
export function torbaSayim(l = torbaOku()) { const s = { keklik: 0, tavsan: 0, geyik: 0, deger: 0 }; for (const k of l) { s[k.tur] = (s[k.tur] ?? 0) + 1; s.deger += k.fiyat ?? 0; } return s; }

// et kalitesi çarpanı ve kısa not
function kalite(k) {
  const n = k.sacma ?? 0;
  if (k.tur === 'keklik') {
    if (k.silah === 'tufek') return [0.3, 'Tüfek mermisi kuşu parçaladı'];
    return n <= 5 ? [1, 'Temiz: az saçma'] : n <= 11 ? [0.85, 'Birkaç saçma ete girmiş'] : [0.6, 'Çok yakından: et saçma dolu'];
  }
  if (k.tur === 'tilki') { // post: başından ya da az saçmayla temiz
    if (k.silah === 'cifte') return n <= 4 ? [1, 'Post temiz'] : n <= 10 ? [0.8, 'Postta saçma delikleri'] : [0.55, 'Post delik deşik'];
    return k.bolge === 'bas' ? [1, 'Baştan: post temiz'] : [0.65, 'Mermi postu yırtmış'];
  }
  if (k.tur === 'tavsan') {
    if (k.silah === 'cifte') return n <= 6 ? [1, 'Temiz: az saçma'] : n <= 14 ? [0.85, 'Birkaç saçma ete girmiş'] : [0.6, 'Çok yakından: et saçma dolu'];
    return k.bolge === 'bas' ? [1, 'Baştan: temiz atış'] : k.bolge === 'on' ? [0.6, 'Mermi göğsü dağıtmış'] : [0.5, 'Mermi butu dağıtmış'];
  }
  return {
    bas: [1, 'Temiz atış (baş)'], boyun: [1, 'Temiz atış (boyun)'], kalp: [1, 'Temiz atış (kalp-akciğer)'],
    omuz: [0.8, 'Omuz eti zarar görmüş'], sirt: [0.85, 'Sırt filetosu zarar görmüş'], karin: [0.65, 'Karın vuruşu: et bozulmaya yüz tuttu'],
    arka: [0.75, 'But eti zarar görmüş'],
  }[k.bolge] ?? [0.8, ''];
}

// vurulan hayvandan torba kaydı (rapor ve satış): h = av-hayvan.js ya da av-kus.js kaydı (h.vurus: bölge, noktalar, uzaklık, silah)
export function avKaydi(h) {
  const v = h.vurus ?? { bolge: 'govde', noktalar: [], mesafe: h.olumMesafe ?? 0, silah: 'tufek', saçma: 0 };
  const r = Math.random;
  const kg = h.tur === 'geyik' ? (h.erkek ? 150 + r() * 70 : 85 + r() * 35) : h.tur === 'domuz' ? (h.erkek ? 80 + r() * 50 : 50 + r() * 30) : h.tur === 'tilki' ? 5 + r() * 3 : h.tur === 'tavsan' ? 3.1 + r() * 1.7 : 0.45 + r() * 0.25;
  const k = {
    id: Date.now().toString(36) + Math.floor(r() * 1e4).toString(36), tur: h.tur, erkek: !!h.erkek, kg: Math.round(kg * 10) / 10,
    bolge: v.bolge, mesafe: Math.round(v.mesafe ?? 0), silah: v.silah ?? 'tufek', sacma: v.saçma ?? 0,
    noktalar: (v.noktalar ?? []).slice(0, 40).map((p) => p.map((q) => Math.round(q * 1000) / 1000)), zaman: Date.now(),
  };
  const [c, not] = kalite(k);
  k.kalite = c; k.not = not;
  let f = h.tur === 'geyik' ? k.kg * 0.55 * TABAN.geyikKg * c + (k.erkek ? TABAN.boynuz * (k.bolge === 'bas' ? 0.5 : 1) : 0)
    : h.tur === 'domuz' ? k.kg * 0.6 * TABAN.domuzKg * c + (k.erkek ? TABAN.azi * (k.bolge === 'bas' ? 0.5 : 1) : 0) : TABAN[h.tur] * c;
  k.fiyat = Math.round(f / 5) * 5;
  return k;
}
export const avAdi = (k) => AD[k.tur] + ((k.tur === 'geyik' || k.tur === 'domuz') && k.erkek ? ' (erkek)' : '');
export const kgYazi = (kg) => (kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kg`);
export const tl = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
export function bolgeYazi(k) {
  if (k.bolge === 'sacma') return `${k.sacma} saçma tanesi`;
  if (k.tur === 'keklik' && k.silah === 'tufek') return 'Tüfek mermisi';
  return BOLGE_AD[k.bolge] ?? k.bolge;
}

// ---- yandan siluet (yerel: +z ileri → sağ, +y yukarı) ve isabet noktaları ----
const CER = { geyik: { z0: -0.95, z1: 1.35, y0: -0.02, y1: 2.45 }, tavsan: { z0: -0.32, z1: 0.32, y0: -0.01, y1: 0.56 }, keklik: { z0: -0.22, z1: 0.22, y0: -0.01, y1: 0.3 },
  domuz: { z0: -0.78, z1: 1.18, y0: -0.02, y1: 1.05 }, tilki: { z0: -0.85, z1: 0.62, y0: -0.01, y1: 0.66 } };
export function raporCiz(cv, k) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, c = CER[k.tur] ?? CER.geyik;
  const s = Math.min((W - 24) / (c.z1 - c.z0), (H - 20) / (c.y1 - c.y0)), ox = W / 2 - ((c.z0 + c.z1) / 2) * s, oy = H - 10 - (0 - c.y0) * s;
  const P = (z, y) => [ox + z * s, oy - y * s], u = W / 300; // u: çizgi ve nokta ölçeği (tuval çözünürlüğü)
  g.clearRect(0, 0, W, H);
  g.save();
  g.fillStyle = 'rgba(232,226,214,0.16)'; g.strokeStyle = 'rgba(232,226,214,0.7)'; g.lineWidth = 1.4 * u; g.lineJoin = 'round'; g.lineCap = 'round';
  const elips = (z, y, rz, ry, a = 0) => { const [x, yy] = P(z, y); g.beginPath(); g.ellipse(x, yy, rz * s, ry * s, a, 0, Math.PI * 2); g.fill(); g.stroke(); };
  const cizgi = (pts, w) => { g.save(); g.lineWidth = w * s; g.strokeStyle = 'rgba(232,226,214,0.28)'; g.beginPath(); pts.forEach(([z, y], i) => { const [x, yy] = P(z, y); i ? g.lineTo(x, yy) : g.moveTo(x, yy); }); g.stroke(); g.restore(); };
  if (k.tur === 'geyik') {
    for (const [z, d] of [[0.38, 0.06], [0.3, -0.04], [-0.38, 0.04], [-0.46, -0.04]]) cizgi([[z, 0.95], [z + d, 0.5], [z + d * 0.5, 0.05]], 0.085);
    elips(-0.03, 1.09, 0.8, 0.31);
    cizgi([[0.55, 1.18], [0.75, 1.48], [0.88, 1.64]], 0.2);
    elips(1.0, 1.7, 0.19, 0.12, -0.35); elips(0.86, 1.86, 0.07, 0.03, -0.9);
    elips(-0.84, 1.22, 0.08, 0.04, 0.6);
    if (k.erkek) { g.save(); g.lineWidth = 2.2 * u; g.strokeStyle = 'rgba(232,226,214,0.75)'; g.beginPath(); const yol = [[0.92, 1.82], [0.84, 2.05], [0.76, 2.3], [0.7, 2.42]]; yol.forEach(([z, y], i) => { const [x, yy] = P(z, y); i ? g.lineTo(x, yy) : g.moveTo(x, yy); }); for (const [z, y, dz, dy] of [[0.87, 1.95, 0.14, 0.05], [0.8, 2.15, 0.13, 0.08], [0.75, 2.32, 0.1, 0.1]]) { const [a, b] = P(z, y), [c2, d2] = P(z + dz, y + dy); g.moveTo(a, b); g.lineTo(c2, d2); } g.stroke(); g.restore(); }
    // hayati bölge (kalp-akciğer) kesik çizgiyle
    g.save(); g.setLineDash([4 * u, 3 * u]); g.strokeStyle = 'rgba(226,183,74,0.8)'; g.fillStyle = 'rgba(226,183,74,0.1)'; const [hx, hy] = P(0.33, 1.0); g.beginPath(); g.ellipse(hx, hy, 0.22 * s, 0.17 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  } else if (k.tur === 'domuz') {
    for (const [z, d] of [[0.42, 0.02], [0.36, -0.03], [-0.42, 0.04], [-0.48, -0.03]]) cizgi([[z, 0.5], [z + d, 0.25], [z + d * 0.5, 0.02]], 0.06);
    elips(0.0, 0.64, 0.62, 0.3);
    cizgi([[0.55, 0.62], [0.75, 0.55], [0.95, 0.46], [1.07, 0.4]], 0.17);
    elips(1.07, 0.4, 0.02, 0.05); elips(0.66, 0.8, 0.04, 0.09, -0.4);
    g.save(); g.lineWidth = 3 * u; g.strokeStyle = 'rgba(232,226,214,0.6)'; g.beginPath(); const [a1, b1] = P(-0.15, 0.92), [a2, b2] = P(0.5, 0.98); g.moveTo(a1, b1); g.lineTo(a2, b2); g.stroke(); g.restore(); // yele
    g.save(); g.setLineDash([4 * u, 3 * u]); g.strokeStyle = 'rgba(226,183,74,0.8)'; g.fillStyle = 'rgba(226,183,74,0.1)'; const [hx, hy] = P(0.2, 0.55); g.beginPath(); g.ellipse(hx, hy, 0.17 * s, 0.13 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  } else if (k.tur === 'tilki') {
    for (const [z, d] of [[0.22, 0.01], [0.19, -0.02], [-0.22, 0.02], [-0.26, -0.02]]) cizgi([[z, 0.3], [z + d, 0.15], [z + d * 0.5, 0.01]], 0.028);
    elips(-0.02, 0.36, 0.3, 0.11);
    elips(0.42, 0.45, 0.1, 0.06, -0.15); elips(0.36, 0.56, 0.02, 0.05, -0.25);
    elips(-0.55, 0.3, 0.24, 0.07, 0.3); // gür kuyruk
    g.save(); g.setLineDash([4 * u, 3 * u]); g.strokeStyle = 'rgba(226,183,74,0.8)'; const [hx, hy] = P(0.1, 0.35); g.beginPath(); g.ellipse(hx, hy, 0.08 * s, 0.06 * s, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  } else if (k.tur === 'tavsan') {
    for (const [z, y0] of [[0.07, 0.1], [-0.17, 0.12]]) cizgi([[z, y0], [z + 0.02, 0.02]], 0.04);
    cizgi([[-0.2, 0.12], [-0.08, 0.04], [0.02, 0.02]], 0.05);
    elips(-0.03, 0.19, 0.245, 0.13);
    elips(0.17, 0.3, 0.075, 0.06, 0.2);
    elips(0.14, 0.44, 0.028, 0.1, -0.35); elips(0.11, 0.43, 0.025, 0.095, -0.55);
    elips(-0.28, 0.22, 0.035, 0.035);
    g.save(); g.setLineDash([4 * u, 3 * u]); g.strokeStyle = 'rgba(226,183,74,0.8)'; const [hx, hy] = P(0.06, 0.2); g.beginPath(); g.ellipse(hx, hy, 0.07 * s, 0.065 * s, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  } else {
    cizgi([[0.0, 0.075], [0.01, 0.008]], 0.012); cizgi([[0.01, 0.008], [0.04, 0.004]], 0.008);
    elips(-0.01, 0.135, 0.145, 0.085);
    elips(-0.17, 0.15, 0.045, 0.012, 0.35);
    elips(0.1, 0.19, 0.035, 0.035, 0.5);
    elips(0.125, 0.228, 0.047, 0.04);
    g.save(); g.fillStyle = 'rgba(200,60,40,0.8)'; const [bx, by] = P(0.175, 0.222); g.beginPath(); g.moveTo(bx - 0.012 * s, by - 0.012 * s); g.lineTo(bx + 0.018 * s, by); g.lineTo(bx - 0.012 * s, by + 0.012 * s); g.fill(); g.restore();
  }
  g.restore();
  // isabet noktaları: kırmızı, beyaz kenarlı; tek mermide büyük, saçmada küçük
  const tek = k.bolge !== 'sacma';
  for (const p of k.noktalar ?? []) {
    const [x, y] = P(p[2], p[1]);
    g.beginPath(); g.arc(x, y, (tek ? 5.5 : 3) * u, 0, Math.PI * 2); g.fillStyle = '#e0321f'; g.fill(); g.lineWidth = 1.4 * u; g.strokeStyle = '#fff'; g.stroke();
    if (tek) { g.beginPath(); g.arc(x, y, 10 * u, 0, Math.PI * 2); g.strokeStyle = 'rgba(224,50,31,0.6)'; g.stroke(); }
  }
}
export function raporSatirlari(k) {
  const s = [
    ['Vuruş', bolgeYazi(k)],
    ['Uzaklık', `${k.mesafe} m`],
    ['Silah', k.silah === 'cifte' ? 'Çifte (saçma)' : 'Tüfek'],
    ['Ağırlık', kgYazi(k.kg)],
    ['Et', `%${Math.round(k.kalite * 100)}${k.not ? ' · ' + k.not : ''}`],
    ['Değer', tl(k.fiyat)],
  ];
  return s.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
}
