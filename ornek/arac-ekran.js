// Araç içi canlı ekranlar: gösterge (dijital ya da ibreli) ve orta ekran (oyunun gerçek haritası).
//  · Hız, devir, vites, yakıt oyunun kendi sürüş durumundan gelir (kabin.js icGuncelle → ibreler); saat oyun saatidir.
//  · Orta ekran: bulunulan yerin gerçek yolları, binaları, dereleri, mahalle sınırları (harita-tema.js ile aynı renk ve veri),
//    araç yönü yukarı; etkin yol tarifi (ctx.nav), sıradaki dönüş, kalan yol, mahalle ve cadde adı, gerçek rakım, yön, eğim.
//    Harita gündüz açık, gece koyu temadır.
//  · İbreler gölgelendiricide döner (uIbre): kadran yüzü bir kez çizilir, her karede yalnız dört sayı değişir (doku yüklenmez).
// Kullanım: aracEkranBagla(ctx, { sehir, rota }) bir kez (ornek.js); ekranKur({...}) her kokpitte (arac-kokpit.js).
import { ILCE_AD } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { TEMALAR, yolRenk, yolGen, kentCiz, mahalleCiz, mahalleBul } from './harita-tema.js';

let CTX = null, SEHIR = null, ROTA = null;
export function aracEkranBagla(ctx, { sehir = null, rota = null } = {}) { CTX = ctx; SEHIR = sehir; ROTA = rota; harita.surum = ''; }

const yuvarlak = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
const F = (kalin, boy, dar = false) => `${kalin} ${boy}px "Barlow ${dar ? 'C' : 'SC'}", system-ui, sans-serif`;
const KM = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
const iki = (n) => String(Math.floor(n)).padStart(2, '0');

// ---- oyunun o anki durumu ----
const HAVA_AD = { acik: 'Açık', bulutlu: 'Bulutlu', yagmur: 'Yağmur', kar: 'Kar', sis: 'Sisli' };
const YON_AD = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
export function ekranVerisi() {
  const z = CTX?.o?.zaman, simdi = new Date(), saat = z ? z.saat : simdi.getHours() + simdi.getMinutes() / 60;
  const k = CTX?.kip?.konum?.() ?? { x: 0, y: 1600, z: 0, yon: 0 }, h = CTX?.hava?.durum?.() ?? null;
  // dış sıcaklık: mevsim, gün saati, hava ve rakımdan hesaplanır (oyunun kendi havası; gerçek ölçüm değildir)
  const mevsim = { kis: -7, ilkbahar: 9, yaz: 23, sonbahar: 10 }[h?.mevsim] ?? 18;
  const gunluk = Math.cos(((saat - 15) / 24) * Math.PI * 2) * (h?.mevsim === 'kis' ? 4 : 7);
  let sicak = mevsim + gunluk - Math.max(-400, k.y - 1600) * 0.0065 - (h?.tur === 'yagmur' ? 4 : h?.tur === 'bulutlu' ? 2 : 0);
  if (h?.tur === 'kar') sicak = Math.min(sicak, -1);
  const s = CTX?.d?.surus, der = ((180 - ((k.yon ?? 0) * 180) / Math.PI) % 360 + 360) % 360; // yon 0: güney (+z)
  return {
    x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0, saat, saatYazi: `${iki(saat)}:${iki((saat % 1) * 60)}`, gece: saat < 6.2 || saat > 19.2,
    sicak: Math.round(sicak), hava: HAVA_AD[h?.tur] ?? 'Açık', derece: der, yonAd: YON_AD[Math.round(der / 45) % 8],
    yakit: Number.isFinite(s?.yakit) ? Math.max(0, Math.min(1, s.yakit / 100)) : 0.78, bagli: !!CTX,
  };
}

// ---- harita: çevre bir kez çizilip saklanır (bütün araçlar ortak), uzaklaşınca yenilenir ----
const harita = { c: null, g: null, x: NaN, z: NaN, surum: '', Q: 1, kenar: 0, kova: null, koyKova: new Map(), koySay: 0, adlar: [] };
const BH = 200;
function kovala(K, p, x, z) { const a = Math.floor(x / BH) + ',' + Math.floor(z / BH); let L = K.get(a); if (!L) K.set(a, (L = [])); L.push(p); }
function haritaKare(x, z, T, mobil) {
  const H = harita; H.kenar = 1080; H.Q = mobil ? 0.62 : 1.25; H.x = x; H.z = z;
  const n = Math.round(H.kenar * H.Q);
  if (!H.c) { H.c = document.createElement('canvas'); H.g = H.c.getContext('2d'); }
  if (H.c.width !== n) H.c.width = H.c.height = n;
  const g = H.g, Q = H.Q, x0 = x - H.kenar / 2, z0 = z - H.kenar / 2, cevir = (a, b) => [(a - x0) * Q, (b - z0) * Q];
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = T.bos; g.fillRect(0, 0, n, n);
  if (!SEHIR) return;
  kentCiz(g, cevir, 1 / Q, SEHIR, T); mahalleCiz(g, cevir, SEHIR, T, { cizgi: 1.5 });
  g.lineCap = g.lineJoin = 'round';
  const cizgi = (p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) { const a = (p[i] - x0) * Q, b = (p[i + 1] - z0) * Q; if (i) g.lineTo(a, b); else g.moveTo(a, b); } };
  g.strokeStyle = T.su; for (const d of SEHIR.dereler ?? []) { g.lineWidth = Math.max(2.5, d.g * Q); cizgi(d.p); g.stroke(); }
  if (!H.kova) { H.kova = new Map(); for (const b of SEHIR.binalar ?? []) if (b.p.length > 5) kovala(H.kova, b.p, b.p[0], b.p[1]); }
  const koyler = CTX?.koyler?.koyler;
  if ((koyler?.length ?? 0) !== H.koySay) { H.koySay = koyler.length; H.koyKova.clear(); for (const k of koyler) for (const b of k.binalar) kovala(H.koyKova, b.p.flat(), b.p[0][0], b.p[0][1]); }
  g.fillStyle = T.bina; g.strokeStyle = T.binaKenar; g.lineWidth = 0.9;
  for (let a = Math.floor(x0 / BH) - 1; a <= Math.floor((x0 + H.kenar) / BH); a++) for (let b = Math.floor(z0 / BH) - 1; b <= Math.floor((z0 + H.kenar) / BH); b++) {
    for (const K of [H.kova, H.koyKova]) for (const p of K.get(a + ',' + b) ?? []) { cizgi(p); g.closePath(); g.fill(); g.stroke(); }
  }
  const icinde = (p) => { let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const [a, b] of p) { if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; } return a1 > x0 && a0 < x0 + H.kenar && b1 > z0 && b0 < z0 + H.kenar; };
  const yaya = (SEHIR.yollar ?? []).filter((y) => y.s === 'yaya').map((y) => { const q = []; for (let i = 0; i < y.p.length; i += 2) q.push([y.p[i], y.p[i + 1]]); return { n: q, tur: 'yaya', g: y.g }; });
  const onem = { ana: 3, ara: 2, yaya: 2 }, L = [...(CTX?.yolAgi?.yollar ?? []), ...yaya].filter((y) => icinde(y.n)).sort((a, b) => (onem[a.tur] ?? 1) - (onem[b.tur] ?? 1));
  for (const dolgu of [0, 1]) for (const y of L) {
    const w = Math.max(4, yolGen(y) * Q * 1.2); g.strokeStyle = yolRenk(T, y)[dolgu ? 0 : 1]; g.lineWidth = dolgu ? w : w + 2.2;
    g.beginPath(); y.n.forEach(([a, b], i) => { if (i) g.lineTo((a - x0) * Q, (b - z0) * Q); else g.moveTo((a - x0) * Q, (b - z0) * Q); }); g.stroke();
  }
  H.adlar = L.filter((y) => y.ad);
}

// harita alanı: (X, Y, W, H) dikdörtgenine, araç alttan 1/3'te ve yönü yukarı
export function haritaAlani(g, X, Y, W, Hh, v, { mobil = false, olcek = 1.45 } = {}) {
  const T = TEMALAR[v.gece ? 'gece' : 'gunduz'], H = harita;
  const surum = `${v.gece}|${CTX?.yolAgi?.surum ?? 0}|${CTX?.koyler?.koyler?.length ?? 0}|${mobil}`;
  if (surum !== H.surum || !(Math.max(Math.abs(v.x - H.x), Math.abs(v.z - H.z)) < 170)) { H.surum = surum; haritaKare(v.x, v.z, T, mobil); }
  const px = X + W / 2, py = Y + Hh * 0.68, a = v.yon - Math.PI, c = Math.cos(a), n = Math.sin(a), S = olcek;
  g.save(); g.beginPath(); g.rect(X, Y, W, Hh); g.clip(); g.fillStyle = T.bos; g.fillRect(X, Y, W, Hh);
  g.translate(px, py); g.rotate(a);
  g.imageSmoothingEnabled = true; g.drawImage(H.c, (H.x - H.kenar / 2 - v.x) * S, (H.z - H.kenar / 2 - v.z) * S, H.kenar * S, H.kenar * S);
  const rota = ROTA?.();
  if (rota?.length > 1) { g.strokeStyle = '#ff8a1f'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); rota.forEach(([x, z], i) => { if (i) g.lineTo((x - v.x) * S, (z - v.z) * S); else g.moveTo((x - v.x) * S, (z - v.z) * S); }); g.stroke(); }
  CTX?.nav?.miniCiz?.(g, { x0: v.x, z0: v.z }, S, 0.42);
  g.restore();
  g.save(); g.beginPath(); g.rect(X, Y, W, Hh); g.clip();
  // yol adları: ekranda dik okunur, yol boyunca döner; ad başına bir kez
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const yazildi = new Set(), kutular = [];
  for (let q = H.adlar.length - 1; q >= 0 && yazildi.size < 7; q--) {
    const y = H.adlar[q]; if (yazildi.has(y.ad)) continue;
    let en = null, enL = 0;
    for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], mx = ((ax + bx) / 2 - v.x) * S, mz = ((az + bz) / 2 - v.z) * S, sx = px + mx * c - mz * n, sy = py + mx * n + mz * c;
      if (sx < X + 70 || sx > X + W - 70 || sy < Y + 30 || sy > Y + Hh - 40) continue;
      const u = Math.hypot(bx - ax, bz - az); if (u > enL) { enL = u; en = [sx, sy, Math.atan2(bz - az, bx - ax) + a]; }
    }
    if (!en) continue;
    if (kutular.some((k) => Math.hypot(k[0] - en[0], k[1] - en[1]) < 78)) continue;
    let t = Math.atan2(Math.sin(en[2]), Math.cos(en[2])); if (t > Math.PI / 2) t -= Math.PI; else if (t < -Math.PI / 2) t += Math.PI;
    yazildi.add(y.ad); kutular.push(en);
    g.save(); g.translate(en[0], en[1]); g.rotate(t); g.font = F(700, 19); g.lineWidth = 5; g.strokeStyle = T.hale; g.fillStyle = T.cadde; g.strokeText(y.ad, 0, 0); g.fillText(y.ad, 0, 0); g.restore();
  }
  // araç oku
  g.translate(px, py); g.fillStyle = 'rgba(20,110,255,0.20)'; g.beginPath(); g.arc(0, 0, 36, 0, 6.2832); g.fill();
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
  g.beginPath(); g.moveTo(0, -25); g.lineTo(18, 19); g.lineTo(0, 9); g.lineTo(-18, 19); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
  g.shadowColor = 'transparent'; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13.5); g.lineTo(0, 6); g.lineTo(-12, 13.5); g.closePath(); g.fillStyle = '#1673ff'; g.fill();
  g.restore();
  // pusula
  const kx = X + W - 40, ky = Y + 40; g.save(); g.translate(kx, ky); g.fillStyle = T.koyu ? 'rgba(12,18,26,0.86)' : 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(0, 0, 25, 0, 6.2832); g.fill();
  g.rotate(a); g.fillStyle = '#e5383b'; g.beginPath(); g.moveTo(0, -19); g.lineTo(6.5, 0); g.lineTo(-6.5, 0); g.closePath(); g.fill(); g.fillStyle = T.koyu ? '#8ea3b8' : '#9aa5b1'; g.beginPath(); g.moveTo(0, 19); g.lineTo(6.5, 0); g.lineTo(-6.5, 0); g.closePath(); g.fill(); g.restore();
  return T;
}

const yerBilgisi = (v) => {
  const y = CTX?.yerAdi ?? (typeof window !== 'undefined' ? window.__yerAdi : null);
  const ad = y?.ad?.() || (SEHIR ? mahalleBul(SEHIR, v.x, v.z)?.tam : null) || ILCE_AD;
  return { ad, cadde: y?.cadde?.() || '' };
};
const kisalt = (g, yazi, en) => { let t = yazi; if (g.measureText(t).width <= en) return t; while (t.length > 3 && g.measureText(t + '…').width > en) t = t.slice(0, -1); return t.trimEnd() + '…'; };

// ---------------------------------------------------------------------------------------------
// Ekran çifti
// ---------------------------------------------------------------------------------------------
const AC0 = -2.18, AC1 = 2.18; // ibre açısı: saat yönünde, yukarı = 0
export function ekranKur({ mobil = false, tema = {}, maxKmh = 200, maxRpm = 7000, tarz = 'dijital', orta = 'genis', uL = null }) {
  if (typeof document === 'undefined') return null;
  const olc = mobil ? 0.5 : 1, VURGU = tema.ekranVurgu ?? '#ff2b2b', analog = tarz === 'analog';
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w * olc; c.height = h * olc; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return [c, c.getContext('2d'), t]; };
  const [, gx, gT] = tuval(1024, 384), [, ox, oT] = tuval(1024, 576);
  const durum = { kmh: 0, rpm: 850, vites: 'P', km: 12480 + Math.floor(Math.random() * 9000), v: ekranVerisi() };
  const uIbre = { value: new THREE.Vector4(AC0, AC0, 0, 0) }, uParlak = { value: 1 };
  let sonG = '', sonO = '', gZaman = 0, oZaman = 0, sonKonum = null, yuz = null, topla = 0, sonT = 0;

  // ---- ibreli gösterge: kadran yüzü ----
  const RENKLER = { klasik: ['#f3f1ea', '#ff5a1f', '#0b0c0e'], spor: ['#ffffff', '#ff2a1a', '#0a0a0b'], luks: ['#f0e2c4', '#ff7a2a', '#0d0c0b'] }[tema.kadran ?? 'klasik'];
  const D = [{ x: 232, y: 196, r: 168 }, { x: 792, y: 196, r: 168 }, { x: 512, y: 122, r: 76 }]; // hız, devir, yakıt
  function kadran(x, d, adet, alt, yazi, kirmizi, boy) {
    const { x: cx, y: cy, r } = d, [Y, , Z] = RENKLER;
    let g = x.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r * 1.02); g.addColorStop(0, '#1b1c1f'); g.addColorStop(1, Z);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
    x.lineWidth = r * 0.018; x.strokeStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.arc(cx, cy, r * 0.55, 0, 6.2832); x.stroke();
    if (kirmizi < 1) { x.lineWidth = r * 0.05; x.strokeStyle = '#d8231a'; x.beginPath(); x.arc(cx, cy, r * 0.925, -Math.PI / 2 + AC0 + (AC1 - AC0) * kirmizi, -Math.PI / 2 + AC1); x.stroke(); }
    const top = adet * alt;
    for (let i = 0; i <= top; i++) {
      const t = i / top, a = AC0 + (AC1 - AC0) * t, s = Math.sin(a), c = -Math.cos(a), buyuk = i % alt === 0, orta_ = i % (alt / 2) === 0;
      const r0 = r * (buyuk ? 0.80 : orta_ ? 0.855 : 0.89); x.lineWidth = r * (buyuk ? 0.028 : 0.012); x.lineCap = 'butt'; x.strokeStyle = t >= kirmizi - 1e-6 ? '#ff4a3a' : Y;
      x.beginPath(); x.moveTo(cx + s * r0, cy + c * r0); x.lineTo(cx + s * r * 0.95, cy + c * r * 0.95); x.stroke();
      if (buyuk) { x.fillStyle = t >= kirmizi - 1e-6 ? '#ff6a58' : Y; x.font = F(600, r * boy); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(yazi(i / alt)), cx + s * r * 0.645, cy + c * r * 0.645); }
    }
  }
  function yuzCiz() {
    const c = document.createElement('canvas'); c.width = 1024 * olc; c.height = 384 * olc; const x = c.getContext('2d'); x.setTransform(olc, 0, 0, olc, 0, 0);
    x.fillStyle = '#060607'; x.fillRect(0, 0, 1024, 384);
    const hAdim = maxKmh > 200 ? 40 : 20, hAdet = Math.round(maxKmh / hAdim), dAdet = Math.round(maxRpm / 1000);
    kadran(x, D[0], hAdet, hAdim === 40 ? 4 : 4, (i) => i * hAdim, 2, 0.165);
    kadran(x, D[1], dAdet, 10, (i) => i, Math.max(0.5, (dAdet - 1) / dAdet), 0.21);
    kadran(x, D[2], 2, 4, (i) => ['', '', ''][i], 2, 0.2);
    const [Y] = RENKLER; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = Y; x.globalAlpha = 0.75; x.font = F(600, 22); x.fillText('km/sa', D[0].x, D[0].y + 62); x.fillText('x1000', D[1].x, D[1].y + 54); x.font = F(500, 17); x.fillText('dev/dk', D[1].x, D[1].y + 76); x.globalAlpha = 1;
    x.fillStyle = Y; x.font = F(700, 21); x.fillText('B', D[2].x - 52, D[2].y + 44); x.fillText('D', D[2].x + 52, D[2].y + 44); // boş / dolu
    // yakıt pompası simgesi
    x.save(); x.translate(D[2].x - 8, D[2].y + 22); x.fillRect(0, 0, 13, 20); x.fillStyle = '#0b0c0e'; x.fillRect(3, 3, 7, 6); x.strokeStyle = Y; x.lineWidth = 2; x.beginPath(); x.moveTo(13, 8); x.lineTo(18, 11); x.lineTo(18, 18); x.stroke(); x.restore();
    return c;
  }
  const lambaOku = (i) => (uL?.value?.[i] ?? 0) > 0.6;
  function lambaSimge(x, tip, X, Y, renk) {
    x.save(); x.translate(X, Y); x.fillStyle = x.strokeStyle = renk; x.lineWidth = 3; x.lineJoin = x.lineCap = 'round'; x.beginPath();
    if (tip === 'sol' || tip === 'sag') { const s = tip === 'sol' ? -1 : 1; x.moveTo(s * 17, 0); x.lineTo(s * 2, -13); x.lineTo(s * 2, -6); x.lineTo(-s * 13, -6); x.lineTo(-s * 13, 6); x.lineTo(s * 2, 6); x.lineTo(s * 2, 13); x.closePath(); x.fill(); }
    else if (tip === 'far') { x.arc(3, 0, 9, -Math.PI / 2, Math.PI / 2); x.closePath(); x.fill(); x.beginPath(); for (const q of [-7, 0, 7]) { x.moveTo(-3, q); x.lineTo(-14, q + 3); } x.stroke(); }
    x.restore();
  }
  function analogCiz() {
    const x = gx; yuz ??= yuzCiz(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(yuz, 0, 0); x.setTransform(olc, 0, 0, olc, 0, 0);
    // orta bilgi ekranı (LCD)
    const v = durum.v, X = 418, Y = 214, W = 188, H = 140;
    const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#10151b'); g.addColorStop(1, '#0a0d11'); x.fillStyle = g; yuvarlak(x, X, Y, W, H, 10); x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2a3038'; x.stroke();
    x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = F(700, 58, true);
    const vt = durum.vites; x.fillStyle = vt === 'R' ? '#ffd23f' : '#ffffff'; x.fillText(vt.startsWith('D') ? vt.slice(1) || 'D' : vt, X + 40, Y + 46);
    x.textAlign = 'right'; x.fillStyle = '#ffffff'; x.font = F(700, 46, true); x.fillText(String(Math.round(durum.kmh)), X + W - 14, Y + 38); x.fillStyle = '#9aa3ae'; x.font = F(500, 16); x.fillText('km/sa', X + W - 14, Y + 68);
    x.fillStyle = '#28303a'; x.fillRect(X + 12, Y + 84, W - 24, 1.5);
    x.textAlign = 'left'; x.fillStyle = '#dfe5ec'; x.font = F(600, 21); x.fillText(v.saatYazi, X + 14, Y + 102); x.textAlign = 'right'; x.fillText(`${v.sicak} °C`, X + W - 14, Y + 102);
    x.textAlign = 'center'; x.fillStyle = '#9aa3ae'; x.font = F(500, 18); x.fillText(`${Math.floor(durum.km).toLocaleString('tr-TR')} km`, X + W / 2, Y + 125);
    lambaSimge(x, 'sol', 440, 40, lambaOku(3) ? '#2cf052' : '#17201a'); lambaSimge(x, 'sag', 584, 40, lambaOku(4) ? '#2cf052' : '#17201a'); lambaSimge(x, 'far', 512, 22, lambaOku(0) ? '#39d06a' : '#16201a');
    gT.needsUpdate = true;
  }

  // ---- dijital gösterge ----
  function dijitalCiz() {
    const x = gx, W = 1024, H = 384, v = durum.v; x.setTransform(olc, 0, 0, olc, 0, 0);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0f15'); g.addColorStop(1, '#040507'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 204, r = 168, a0 = Math.PI * 0.80, a1 = Math.PI * 2.20;
    const pr = x.createRadialGradient(cx, cy, 30, cx, cy, r * 1.25); pr.addColorStop(0, 'rgba(70,90,120,0.30)'); pr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = pr; x.fillRect(cx - 230, 0, 460, H);
    const oran = Math.max(0, Math.min(1, durum.rpm / maxRpm)), kirmizi = 0.84, adim = Math.round(maxRpm / 1000);
    x.lineCap = 'butt'; x.lineWidth = 17; x.strokeStyle = '#1b212a'; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();
    const dg = x.createLinearGradient(cx - r, 0, cx + r, 0); dg.addColorStop(0, '#6f8096'); dg.addColorStop(0.6, '#f2f6fb'); dg.addColorStop(1, '#ffffff');
    x.strokeStyle = dg; x.beginPath(); x.arc(cx, cy, r, a0, a0 + (a1 - a0) * Math.min(oran, kirmizi)); x.stroke();
    if (oran > kirmizi) { x.strokeStyle = '#ff2b2b'; x.beginPath(); x.arc(cx, cy, r, a0 + (a1 - a0) * kirmizi, a0 + (a1 - a0) * oran); x.stroke(); }
    x.lineWidth = 4; x.strokeStyle = '#ff2b2b'; x.beginPath(); x.arc(cx, cy, r + 14, a0 + (a1 - a0) * kirmizi, a1); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= adim * 2; i++) { const a = a0 + (a1 - a0) * (i / (adim * 2)), b = i % 2 === 0; x.strokeStyle = b ? '#c8d0da' : '#4d5763'; x.lineWidth = b ? 3 : 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); x.lineTo(cx + Math.cos(a) * (r - (b ? 22 : 18)), cy + Math.sin(a) * (r - (b ? 22 : 18))); x.stroke(); if (b) { x.fillStyle = '#9aa5b2'; x.font = F(600, 21); x.fillText(String(i / 2), cx + Math.cos(a) * (r - 38), cy + Math.sin(a) * (r - 38)); } }
    x.fillStyle = '#ffffff'; x.font = F(700, 148, true); x.fillText(String(Math.round(durum.kmh)), cx, cy + 4);
    x.fillStyle = '#a7b1bd'; x.font = F(600, 27); x.fillText('km/sa', cx, cy + 82);
    // vites (göbeğin altında) ve sinyaller
    const vt = durum.vites; x.font = F(700, 50, true); x.fillStyle = vt === 'R' ? '#ffd23f' : '#ffffff'; x.fillText(vt, cx, cy + 134);
    lambaSimge(x, 'sol', cx - 210, 34, lambaOku(3) ? '#2cf052' : '#141a18'); lambaSimge(x, 'sag', cx + 210, 34, lambaOku(4) ? '#2cf052' : '#141a18');
    // sol: saat, sıcaklık, kip, yakıt
    x.textAlign = 'left'; x.fillStyle = '#f0f4f8'; x.font = F(600, 44); x.fillText(v.saatYazi, 56, 74); x.fillStyle = '#a7b1bd'; x.font = F(500, 28); x.fillText(`${v.sicak} °C  ${v.hava}`, 56, 116);
    x.fillStyle = VURGU; x.font = F(700, 25); x.fillText(tema.surusKipi ?? 'SPOR', 56, 172); if (lambaOku(0)) lambaSimge(x, 'far', 250, 172, '#39d06a');
    x.fillStyle = '#8a95a2'; x.font = F(600, 21); x.fillText('YAKIT', 56, 240); x.fillStyle = '#1b212a'; yuvarlak(x, 56, 260, 200, 14, 7); x.fill(); x.fillStyle = v.yakit < 0.12 ? '#ffb020' : '#eef3f8'; yuvarlak(x, 56, 260, Math.max(14, 200 * v.yakit), 14, 7); x.fill();
    x.fillStyle = '#c8d0da'; x.font = F(500, 25); x.fillText(`${Math.round(560 * v.yakit)} km menzil`, 56, 306);
    // sağ: yol tarifi ya da bulunulan yer
    const n = CTX?.nav?.durum?.(), y = yerBilgisi(v); x.textAlign = 'right';
    if (n?.donus) { x.fillStyle = '#ffffff'; x.font = F(700, 92); x.fillText(n.donus.ok, W - 56, 92); x.font = F(600, 38); x.fillText(n.donus.mesafe != null ? KM(n.donus.mesafe) : KM(n.kalan ?? 0), W - 150, 84); x.fillStyle = '#a7b1bd'; x.font = F(500, 26); x.fillText(kisalt(x, n.hedef.ad, 230), W - 56, 172); x.fillText(`${KM(n.kalan ?? 0)} kaldı`, W - 56, 206); }
    else { x.fillStyle = '#ffffff'; x.font = F(600, 44); x.fillText(v.yonAd, W - 56, 74); x.fillStyle = '#a7b1bd'; x.font = F(500, 26); x.fillText(kisalt(x, y.cadde || y.ad, 235), W - 56, 116); x.fillText(`Rakım ${Math.round(v.y).toLocaleString('tr-TR')} m`, W - 56, 172); }
    x.fillStyle = '#77828f'; x.font = F(500, 24); x.fillText(`${Math.floor(durum.km).toLocaleString('tr-TR')} km`, W - 56, 306);
    gT.needsUpdate = true;
  }

  // ---- orta ekran ----
  function ortaCiz() {
    const x = ox, W = 1024, H = 576, v = durum.v, n = CTX?.nav?.durum?.(), y = yerBilgisi(v); x.setTransform(olc, 0, 0, olc, 0, 0);
    x.fillStyle = '#0c1015'; x.fillRect(0, 0, W, H);
    const sol = orta === 'genis' ? 300 : 0, ust = 46;
    const hiz = Math.min(1, durum.kmh / 90), T = haritaAlani(x, sol, ust, W - sol, H - ust, v, { mobil, olcek: 1.75 - 0.6 * hiz });
    // üst çubuk
    x.fillStyle = '#0c1015'; x.fillRect(0, 0, W, ust); x.textBaseline = 'middle';
    x.textAlign = 'left'; x.fillStyle = '#f0f4f8'; x.font = F(600, 28); x.fillText(v.saatYazi, 20, 25);
    x.textAlign = 'right'; x.fillStyle = '#c4cdd7'; x.font = F(500, 24); x.fillText(`${v.hava}   ${v.sicak} °C`, W - 20, 25);
    x.textAlign = 'center'; x.fillStyle = '#e4eaf0'; x.font = F(600, 24); x.fillText(kisalt(x, y.ad, 420), W / 2 + 20, 25);
    // bulunulan cadde: haritanın altında
    const alt = y.cadde || y.ad; x.font = F(600, 27); const w = Math.min(460, x.measureText(alt).width + 48), mx = sol + (W - sol) / 2;
    x.fillStyle = T.koyu ? 'rgba(12,18,26,0.92)' : 'rgba(255,255,255,0.95)'; yuvarlak(x, mx - w / 2, H - 62, w, 44, 22); x.fill(); x.fillStyle = T.yazi; x.fillText(kisalt(x, alt, w - 36), mx, H - 39);
    const kart = (X, Y, w2, h2) => { x.fillStyle = '#171d25'; yuvarlak(x, X, Y, w2, h2, 16); x.fill(); };
    if (sol) {
      x.fillStyle = '#0c1015'; x.fillRect(0, ust, sol, H - ust);
      kart(14, ust + 8, sol - 28, 236); x.textAlign = 'left';
      if (n) {
        x.fillStyle = '#ffffff'; x.font = F(700, 92); x.fillText(n.donus?.ok ?? '↑', 34, ust + 72); x.font = F(700, 42); x.fillText(n.donus?.mesafe != null ? KM(n.donus.mesafe) : 'Düz', 140, ust + 64);
        x.fillStyle = '#c4cdd7'; x.font = F(500, 24); x.fillText(kisalt(x, n.donus?.ne ?? 'Düz devam', 145), 140, ust + 100);
        x.fillStyle = '#2a323d'; x.fillRect(34, ust + 134, sol - 68, 2); x.fillStyle = '#32c5ff'; x.font = F(700, 26); x.fillText(kisalt(x, n.hedef.ad, sol - 68), 34, ust + 162);
        x.fillStyle = '#e8edf3'; x.font = F(600, 28); x.fillText(n.kalan != null ? KM(n.kalan) : '…', 34, ust + 204); if (n.kalan != null) { const dk = Math.max(1, Math.round(n.kalan / 11.5 / 60)); x.textAlign = 'right'; x.fillText(`${dk} dk`, sol - 34, ust + 204); x.textAlign = 'left'; }
      } else {
        x.fillStyle = '#8a95a2'; x.font = F(600, 21); x.fillText('YÖN', 34, ust + 38); x.fillStyle = '#ffffff'; x.font = F(700, 84); x.fillText(v.yonAd, 34, ust + 92); x.textAlign = 'right'; x.fillStyle = '#c4cdd7'; x.font = F(500, 34); x.fillText(`${Math.round(v.derece)}°`, sol - 34, ust + 96); x.textAlign = 'left';
        x.fillStyle = '#2a323d'; x.fillRect(34, ust + 140, sol - 68, 2); x.fillStyle = '#8a95a2'; x.font = F(600, 21); x.fillText('RAKIM', 34, ust + 166); x.fillStyle = '#ffffff'; x.font = F(700, 38); x.fillText(`${Math.round(v.y).toLocaleString('tr-TR')} m`, 34, ust + 204);
      }
      kart(14, ust + 254, sol - 28, H - ust - 268); const k = CTX?.kip?.aktifAd === 'arazi' ? CTX?.arazi?.surus : CTX?.d?.surus, eg = ((k?.egim ?? 0) * 180) / Math.PI, ya = ((k?.yatis ?? 0) * 180) / Math.PI;
      // eğim ve yatış: aracın arkadan görünüşü + ufuk çizgisi
      x.fillStyle = '#8a95a2'; x.font = F(600, 21); x.fillText('EĞİM', 34, ust + 284); x.fillText('YATIŞ', 34, ust + 354); x.textAlign = 'right'; x.fillStyle = '#ffffff'; x.font = F(600, 32); x.fillText(`${Math.round(eg)}°`, sol - 34, ust + 284); x.fillText(`${Math.round(ya)}°`, sol - 34, ust + 354); x.textAlign = 'left';
      for (const [q, d] of [[eg, 312], [ya, 382]]) { x.fillStyle = '#2a323d'; yuvarlak(x, 34, ust + d, sol - 68, 8, 4); x.fill(); x.fillStyle = VURGU; const o = Math.max(-1, Math.min(1, q / 25)); yuvarlak(x, 34 + (sol - 68) / 2 + (o < 0 ? o : 0) * (sol - 68) / 2 - 4, ust + d, Math.abs(o) * (sol - 68) / 2 + 8, 8, 4); x.fill(); }
      x.fillStyle = '#8a95a2'; x.font = F(600, 21); x.fillText('ORT. HIZ', 34, ust + 424); x.textAlign = 'right'; x.fillStyle = '#ffffff'; x.font = F(600, 30); x.fillText(`${Math.round(topla)} km/sa`, sol - 34, ust + 424);
    } else if (n) { // küçük ekran: yol tarifi haritanın üstünde
      x.fillStyle = 'rgba(12,18,26,0.92)'; yuvarlak(x, 16, ust + 14, 420, 104, 16); x.fill(); x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = F(700, 78); x.fillText(n.donus?.ok ?? '↑', 34, ust + 66); x.font = F(700, 38); x.fillText(n.donus?.mesafe != null ? KM(n.donus.mesafe) : 'Düz devam', 122, ust + 46); x.fillStyle = '#9fe3ff'; x.font = F(500, 25); x.fillText(kisalt(x, `${n.hedef.ad} · ${KM(n.kalan ?? 0)}`, 296), 122, ust + 88);
    }
    oT.needsUpdate = true;
  }

  // ---- malzemeler ----
  const gMat = new THREE.MeshBasicMaterial({ map: gT, toneMapped: false, fog: false }), oMat = new THREE.MeshBasicMaterial({ map: oT, toneMapped: false, fog: false });
  for (const m of [gMat, oMat]) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; m.userData.outlineParameters = { visible: false }; }
  if (analog) {
    const IB = new THREE.Color(RENKLER[1]);
    gMat.onBeforeCompile = (sh) => {
      sh.uniforms.uIbre = uIbre; sh.uniforms.uParlak = uParlak;
      const f = (v) => v.toFixed(3);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uIbre; uniform float uParlak;
void ibre(inout vec3 r, vec2 p, vec2 m, float R, float a, float w) {
  float e = fwidth(p.x) * 1.2; vec2 q = p - m, d = vec2(sin(a), cos(a)), sg = q - vec2(3.0, -4.0);
  float u = dot(sg, d), n = abs(dot(sg, vec2(d.y, -d.x)));
  r *= 1.0 - 0.45 * smoothstep(w + 6.0, w, n) * step(-R * 0.18, u) * step(u, R * 0.84);            // ibre gölgesi
  u = dot(q, d); n = abs(dot(q, vec2(d.y, -d.x)));
  float kal = mix(w, w * 0.38, clamp(u / (R * 0.86), 0.0, 1.0));
  r = mix(r, vec3(${f(IB.r)}, ${f(IB.g)}, ${f(IB.b)}) * (1.0 + 0.25 * step(n, kal * 0.4)), smoothstep(kal + e, kal - e, n) * step(-R * 0.2, u) * step(u, R * 0.86));
  float g = length(q), gr = R * 0.135;
  r = mix(r, mix(vec3(0.16), vec3(0.02), clamp(g / gr, 0.0, 1.0)) + 0.10 * smoothstep(gr * 0.9, 0.0, length(q - vec2(-gr, gr) * 0.35)), smoothstep(gr + e, gr - e, g));
}`).replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 p = vMapUv * vec2(1024.0, 384.0);
  ibre(diffuseColor.rgb, p, vec2(${f(D[0].x)}, ${f(384 - D[0].y)}), ${f(D[0].r)}, uIbre.x, 4.6);
  ibre(diffuseColor.rgb, p, vec2(${f(D[1].x)}, ${f(384 - D[1].y)}), ${f(D[1].r)}, uIbre.y, 4.6);
  ibre(diffuseColor.rgb, p, vec2(${f(D[2].x)}, ${f(384 - D[2].y)}), ${f(D[2].r)}, uIbre.z, 3.2);
  diffuseColor.rgb *= uParlak; }`);
    };
    gMat.customProgramCacheKey = () => `agrida-kadran-v1-${RENKLER[1]}`;
  }
  const P = [], U = [];
  const dortgen = (c, t, w, h) => {
    const k = (su, sv) => c.clone().addScaledVector(t.u, su * w / 2).addScaledVector(t.v, sv * h / 2), a = k(-1, -1), b = k(1, -1), cc = k(1, 1), d = k(-1, 1);
    for (const q of [a, b, cc, a, cc, d]) P.push(q.x, q.y, q.z); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  let mesh = null;
  return {
    analog, uIbre, uParlak,
    yerlestir(gosterge, ortaE) {
      dortgen(gosterge.c, gosterge.t, gosterge.w, gosterge.h); dortgen(ortaE.c, ortaE.t, ortaE.w, ortaE.h);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      geo.addGroup(0, 6, 0); geo.addGroup(6, 6, 1);
      mesh = new THREE.Mesh(geo, [gMat, oMat]); mesh.name = 'kokpit_ekranlar'; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false;
      return mesh;
    },
    deger(ad, v) { durum[ad] = v; },
    guncelle(zorla = false) {
      if (!mesh?.visible && !zorla) return;
      const simdi = performance.now(), dt = Math.min(0.2, (simdi - (sonT || simdi)) / 1000); sonT = simdi;
      durum.km += (durum.kmh * dt) / 3600; topla += (durum.kmh - topla) * Math.min(1, dt / 25);
      if (analog) {
        const u = uIbre.value, k = Math.min(1, dt * 14), hz = AC0 + (AC1 - AC0) * Math.min(1.02, durum.kmh / maxKmh), dv = AC0 + (AC1 - AC0) * Math.min(1.02, durum.rpm / maxRpm);
        u.x += (hz - u.x) * (zorla ? 1 : Math.min(1, dt * 20)); u.y += (dv - u.y) * (zorla ? 1 : k); u.z = AC0 + (AC1 - AC0) * durum.v.yakit;
      }
      if (zorla || simdi - gZaman > (mobil ? 160 : 66)) {
        durum.v = ekranVerisi();
        if (typeof window !== 'undefined') window.__aracEkran = () => ({ ekran: Math.round(durum.kmh), vites: durum.vites, rpm: durum.rpm, x: sonKonum?.[0] ?? NaN, z: sonKonum?.[1] ?? NaN }); // deneme (araclar/arac-oyun.mjs)
        const a = `${Math.round(durum.kmh)}|${analog ? 0 : Math.round(durum.rpm / 60)}|${durum.vites}|${durum.v.saatYazi}|${durum.v.sicak}|${lambaOku(0)}${lambaOku(3)}${lambaOku(4)}|${Math.floor(durum.km)}`;
        if (zorla || a !== sonG) { sonG = a; gZaman = simdi; if (analog) analogCiz(); else dijitalCiz(); }
      }
      const v = durum.v, d = sonKonum ? Math.hypot(v.x - sonKonum[0], v.z - sonKonum[1]) + Math.abs(v.yon - sonKonum[2]) * 30 : 1e9;
      if (zorla || (simdi - oZaman > (mobil ? 450 : 110) && (d > 0.35 || simdi - oZaman > 1000))) {
        const a = `${Math.round(v.x * 3)}|${Math.round(v.z * 3)}|${Math.round(v.yon * 60)}|${v.saatYazi}|${CTX?.nav?.aktif?.()}|${CTX?.yolAgi?.surum ?? 0}`;
        if (zorla || a !== sonO) { sonO = a; sonKonum = [v.x, v.z, v.yon]; ortaCiz(); } oZaman = simdi;
      }
    },
    get mesh() { return mesh; },
    durum,
  };
}
