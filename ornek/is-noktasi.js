// İş noktaları (omurga işi 4): her işin başladığı yer. Kasabada dört nokta (taksi durağı, çay ocağı, minibüs garajı, hal),
// her köyde meydanda, caminin ya da çeşmenin yanında bir iş tahtası (ahşap ilan panosu: üstünde hardal boyalı ad levhası, iğnelenmiş ilanlar, sac çatı).
//   - Noktalar kayıt defterinde tutulur (koordinat + iş listesi): telefon (İşler) ve harita buradan okur; tahta ağı yalnız yakın köyde kurulur.
//   - İş yerinde F ile pano açılır: işin adı, ücreti, gereken araç; araç varsa "Başla", yoksa kilit cümlesi
//     ("Bu iş için kamyonet lazım. Fiyatı 9.000 ₺, 3.400 ₺ daha biriktirmen gerek.").
//   - İşi telefon başlatmaz; yalnız gösterir. Başlatma ilgili modülü çağırır (taksi.vardiyaAc, tasima.isAc, tarla.koyIsiBaslat, gorevler, av).
// Çizim: tahta başına 2 ağ (iskelet + ad levhası), ~330 üçgen; geometri, ahşap ve ilan dokusu (tek atlas) bütün tahtalarda ortak, yalnız ad levhası ayrı.
// Karda çatısı beyazlar (stiller/ortak.js dokuEkle).
import { ilceYer } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { IS_ARAC } from './ekonomi.js';
import { GOREV_LISTE, eldekiSorulsun } from './gorevler.js';
import { TL } from './meslek-ortak.js';
import { yolKm, erzakUcret, ILAC_PRIM } from './kis-fizik.js';
import { dokuEkle } from './stiller/ortak.js';

const CARSI = ilceYer('carsi') ?? { x: -3950, z: -2880 }; // tasima.js ile aynı: çarşı (teslim noktası)
const GEREKEN_YAKINLIK = 16; // pano açıkken bu kadar uzaklaşınca kapanır (m)

// ---- iş bilgisi: telefonda, haritada ve panoda aynı satırlar ----
// ucret(nokta): kısa metin; nasil: başlatınca ne yapılır; yakinda: iş henüz yok (sonraki sohbet)
const caySonuc = () => GOREV_LISTE.find((g) => g.id === 'cay')?.odul ?? 240;
const tasimaUcret = (n) => {
  const km = n?.tur === 'koy' ? (Math.hypot(n.x - CARSI.x, n.z - CARSI.z) * 1.3) / 1000 : null;
  const t = (kg) => Math.round((150 + 42 * km + kg * 0.12) / 5) * 5;
  return km == null ? 'sefer başı ~400–900 ₺' : `sefer başı ~${TL(t(500))}–${TL(t(900))}`;
};
const kisUcret = (n) => { // erzak.js: (500 ₺ + 80 ₺ × yol km) × tür; depo çarşıda (hal yanı)
  if (n?.tur !== 'koy') return 'köye göre ~1.300–4.500 ₺ (500 ₺ + 80 ₺/km)';
  const km = yolKm(CARSI.x, CARSI.z, n.x, n.z);
  return `~${TL(erzakUcret(km, 'erzak'))}–${TL(erzakUcret(km, 'ilac') * ILAC_PRIM)}`;
};
export const IS_BILGI = {
  taksi: { ad: 'Taksi', ikon: '🚕', ucret: () => 'açılış 30 ₺ + 26 ₺/km (yeni taksiyle 45 ₺ + 40 ₺/km)', gerekli: () => 'Taksi ya da eski taksi (sedan)', nasil: 'Taksiye bin; kaldırımda el kaldıranı al' },
  cay: { ad: 'Çay ocağı servisi', ikon: '🍵', ucret: () => `${TL(caySonuc())} (tepsiyle 3 dükkân)`, gerekli: () => 'araç gerekmez, yürüyerek', nasil: 'Yürüyerek tepsiyle çay götür; koşarsan dökülür' },
  tasima: { ad: 'Ürün taşıma', ikon: '📦', ucret: tasimaUcret, nasil: 'Kamyonetle köydeki evden ürün al, kasabaya (hale) götür' },
  tarla: { ad: 'Tarla işi (sürme, ekme)', ikon: '🚜', ucret: () => 'tarla başı 240–720 ₺', nasil: 'Traktöre bin, alet tak, tarlayı sür ya da ek' },
  hasat: { ad: 'Hasat', ikon: '🌾', ucret: () => 'hasat primi 180–540 ₺ + tahıl satışı', nasil: 'Biçerdöverle olgun tarlayı biç, römorka boşalt' },
  yolcu: { ad: 'Köy yolcu seferi', ikon: '🚐', ucret: () => 'yolcu başı 30 ₺ + 9 ₺/km', nasil: 'Minibüsle durakta yolcu al, köylere bırak' },
  av: { ad: 'Av', ikon: '🎯', ucret: () => 'avı Av Bayii’ne satarsın', nasil: 'Tüfekle Yiğityatağı av sahasına çık' },
  kis: { ad: 'Kış erzağı', ikon: '❄️', mevsim: 'kis', ucret: kisUcret,
    nasil: (n) => (n?.tur === 'koy' ? 'Erzak, odun ya da ilaç kasabadaki Kış deposunda 4x4’e yüklenir, bu tahtaya teslim edilir' : '4x4’e erzak, odun ya da ilaç yükle; karla kapanan dağ köyünün tahtasına götür') },
  cekme: { ad: 'Araç kurtarma (vinç)', ikon: '🪝', ucret: () => '700–1.500 ₺, çekmede + 40 ₺/km', gerekli: () => 'Keşif 4x4 + 4x4 vinci',
    nasil: 'Köy yolunda kara, çamura saplanan ya da şarampole kayan arabayı vinçle çıkar; arızalıysa buraya çek' },
};

// ---- ortak geometri ve malzeme ----
// Atlas (kare): üst yarı ilanlı yüz; alt sol ahşap damarı (en altta taş şeridi); alt sağ oluklu sac
const _geo = {};
const PANO = { en: 2.44, y0: 0.94, y1: 2.08, levhaEn: 2.6, levhaY0: 2.15, levhaY1: 2.69 };
const rast = (tohum) => { let a = tohum >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function damarCiz(g, x, y, w, h, r, [R, G, B], adim = 1) { // tahta zemini + boyuna damar + budak
  g.fillStyle = `rgb(${R},${G},${B})`; g.fillRect(x, y, w, h);
  for (let i = 0; i < h * 0.9 / adim; i++) {
    const yy = y + r() * h, k = r() > 0.5 ? 1 : -1; g.strokeStyle = k > 0 ? `rgba(255,232,196,${0.05 + r() * 0.09})` : `rgba(26,14,6,${0.06 + r() * 0.16})`; g.lineWidth = (0.6 + r() * 1.6) * adim;
    const x0 = x + r() * w * 0.6, x1 = Math.min(x + w, x0 + w * (0.2 + r() * 0.8)); g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy + (r() - 0.5) * 5 * adim, x0 + (x1 - x0) * 0.7, yy + (r() - 0.5) * 5 * adim, x1, yy); g.stroke();
  }
}
// ilan resimleri: birim kare (0..1) içinde basit damga çizimler
const RESIM = {
  kamyonet(g) { g.fillRect(0.02, 0.3, 0.52, 0.34); g.fillRect(0.57, 0.4, 0.34, 0.24); g.clearRect(0.68, 0.44, 0.13, 0.1); teker(g, 0.2, 0.68, 0.1); teker(g, 0.74, 0.68, 0.1); },
  traktor(g) { g.fillRect(0.42, 0.36, 0.44, 0.2); g.fillRect(0.2, 0.12, 0.3, 0.07); g.fillRect(0.22, 0.12, 0.05, 0.4); g.fillRect(0.44, 0.12, 0.05, 0.3); g.fillRect(0.74, 0.16, 0.05, 0.22); teker(g, 0.28, 0.62, 0.2); teker(g, 0.78, 0.7, 0.12); },
  basak(g) { for (const [x, e] of [[0.3, -0.12], [0.5, 0], [0.7, 0.12]]) { g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.5, 0.95); g.quadraticCurveTo(x, 0.6, x + e, 0.2); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [1, -1]) { g.beginPath(); g.ellipse(x + e * (1 - i * 0.16) + s * 0.045, 0.16 + i * 0.09, 0.028, 0.055, s * 0.5, 0, 7); g.fill(); } } },
  minibus(g) { g.beginPath(); g.moveTo(0.04, 0.66); g.lineTo(0.04, 0.3); g.quadraticCurveTo(0.05, 0.24, 0.12, 0.24); g.lineTo(0.72, 0.24); g.lineTo(0.9, 0.46); g.lineTo(0.94, 0.66); g.closePath(); g.fill(); for (const x of [0.12, 0.3, 0.48]) g.clearRect(x, 0.32, 0.13, 0.13); teker(g, 0.24, 0.68, 0.1); teker(g, 0.74, 0.68, 0.1); },
  koli(g) { g.fillRect(0.12, 0.44, 0.36, 0.36); g.fillRect(0.52, 0.44, 0.36, 0.36); g.fillRect(0.32, 0.1, 0.36, 0.31); g.clearRect(0.28, 0.44, 0.04, 0.14); g.clearRect(0.68, 0.44, 0.04, 0.14); g.clearRect(0.48, 0.1, 0.04, 0.12); },
  kar(g) { g.lineWidth = 0.055; for (let i = 0; i < 6; i++) { g.save(); g.translate(0.5, 0.5); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.44); g.moveTo(-0.11, 0.38); g.lineTo(0, 0.27); g.lineTo(0.11, 0.38); g.stroke(); g.restore(); } },
  bardak(g) { g.beginPath(); g.moveTo(0.3, 0.14); g.quadraticCurveTo(0.42, 0.42, 0.33, 0.6); g.quadraticCurveTo(0.34, 0.76, 0.42, 0.78); g.lineTo(0.58, 0.78); g.quadraticCurveTo(0.66, 0.76, 0.67, 0.6); g.quadraticCurveTo(0.58, 0.42, 0.7, 0.14); g.closePath(); g.fill(); g.beginPath(); g.ellipse(0.5, 0.86, 0.34, 0.06, 0, 0, 7); g.fill(); },
  kanca(g) { g.lineWidth = 0.09; g.beginPath(); g.moveTo(0.5, 0.05); g.lineTo(0.5, 0.42); g.arc(0.5, 0.62, 0.2, -Math.PI / 2, Math.PI * 0.85); g.stroke(); g.beginPath(); g.arc(0.5, 0.12, 0.09, 0, 7); g.fill(); },
};
function teker(g, x, y, r) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r * 1.35, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); g.fill(); g.restore(); }
function resimTuvali(ad, boy, renk) { const c = document.createElement('canvas'); c.width = c.height = boy; const g = c.getContext('2d'); g.scale(boy, boy); g.fillStyle = g.strokeStyle = renk; g.lineCap = 'round'; RESIM[ad](g); return c; }
// [x, y, en, boy (yüzün oranı, boy enin katı), eğim, kâğıt rengi, mürekkep, başlık satırları, alt yazı, resim, tutturma]
const ILAN = [
  [0.035, 0.07, 0.165, 1.32, -0.035, '#f3ead2', '#2c2a28', ['ŞOFÖR', 'ARANIYOR'], 'kamyonet kullanan', 'kamyonet', 'igne'],
  [0.225, 0.12, 0.185, 1.02, 0.028, '#e9d9a6', '#5a2316', ['TARLA', 'SÜRÜLECEK'], 'traktörü olan gelsin', 'traktor', 'bant'],
  [0.432, 0.05, 0.15, 1.42, -0.012, '#f6f1e4', '#1f3c5c', ['YOLCU VAR'], 'kasabaya inecek', 'minibus', 'igne'],
  [0.602, 0.10, 0.185, 1.08, 0.04, '#dfe6d6', '#25472c', ['ÜRÜN', 'TAŞINACAK'], 'köyden hale', 'koli', 'igne'],
  [0.808, 0.06, 0.158, 1.36, -0.03, '#f1dcae', '#6b3a12', ['HASAT', 'BAŞLADI'], 'biçerdöver lazım', 'basak', 'bant'],
  [0.085, 0.655, 0.15, 0.62, 0.05, '#e8e2d2', '#7a1d16', ['YOLDA KALANA', 'YARDIM'], '', null, 'igne'],
  [0.455, 0.60, 0.13, 0.92, 0.03, '#ece3c8', '#4a4038', ['ÇEKİCİ', 'ARANIYOR'], '', 'kanca', 'bant'],
  [0.268, 0.665, 0.135, 0.70, -0.04, '#dfe8ee', '#1d3f63', ['KIŞ ERZAĞI'], '4x4 lazım', 'kar', 'igne'],
  [0.655, 0.63, 0.155, 0.92, -0.022, '#f3ead2', '#3a3128', ['ÇAY SERVİSİ'], 'yürüyerek', 'bardak', 'bant'],
];
function atlasDokusu(mobil) {
  const T = mobil ? 1024 : 2048, k = T / 2048, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), r = rast(41), W = T, H = T / 2;
  // --- ilan yüzü: altı yatay tahta ---
  for (let i = 0; i < 6; i++) { const t = 0.86 + r() * 0.24; damarCiz(g, 0, i * H / 6, W, H / 6 + 1, r, [Math.round(126 * t), Math.round(92 * t), Math.round(60 * t)], 2.2 * k); g.fillStyle = 'rgba(14,8,4,0.75)'; g.fillRect(0, i * H / 6, W, 5 * k); g.fillStyle = 'rgba(255,226,180,0.13)'; g.fillRect(0, i * H / 6 + 5 * k, W, 3 * k);
    for (const x of [0.012, 0.5, 0.988]) { g.fillStyle = 'rgba(30,26,24,0.85)'; g.beginPath(); g.arc(W * x, (i + 0.5) * H / 6, 5 * k, 0, 7); g.fill(); g.fillStyle = 'rgba(70,34,14,0.25)'; g.fillRect(W * x - 3 * k, (i + 0.5) * H / 6, 6 * k, 40 * k); } }
  // eski ilanlardan kalan solgun izler, iğne delikleri
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(214,190,150,${0.06 + r() * 0.07})`; g.save(); g.translate(r() * W, r() * H); g.rotate((r() - 0.5) * 0.2); g.fillRect(0, 0, W * 0.12, W * 0.09); g.restore(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(12,8,5,0.7)'; g.beginPath(); g.arc(r() * W, r() * H, 2.4 * k, 0, 7); g.fill(); }
  for (const [x, y, en, oran, egim, kagit, murekkep, baslik, alt, resim, tut] of ILAN) {
    const w = en * W, h = w * oran, yy = y * H; g.save(); g.translate(x * W + w / 2, yy + h / 2); g.rotate(egim); g.translate(-w / 2, -h / 2);
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 16 * k; g.shadowOffsetX = 5 * k; g.shadowOffsetY = 9 * k; g.fillStyle = kagit; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - w * 0.07); g.lineTo(w * 0.93, h); g.lineTo(0, h); g.closePath(); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(90,60,20,0.16)'; g.beginPath(); g.moveTo(w, h - w * 0.07); g.lineTo(w * 0.93, h); g.lineTo(w * 0.93, h - w * 0.07); g.closePath(); g.fill(); // kıvrık köşe
    { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, 'rgba(255,255,255,0.16)'); q.addColorStop(1, 'rgba(120,84,34,0.20)'); g.fillStyle = q; g.fillRect(0, 0, w * 0.93, h); }
    g.fillStyle = 'rgba(120,90,50,0.13)'; g.fillRect(0, h * 0.5, w, 2 * k); // kat izi
    g.fillStyle = murekkep; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = w * 0.17; const yazT = (m, boy, kal) => `${kal} ${boy}px "Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif`;
    g.font = yazT(0, p, 800); const eg = Math.max(...baslik.map((b) => g.measureText(b).width)); if (eg > w * 0.88) p *= w * 0.88 / eg; g.font = yazT(0, p, 800);
    const y0 = resim ? w * (tut === 'igne' ? 0.215 : 0.17) : h * 0.4; baslik.forEach((b, i) => g.fillText(b, w / 2, y0 + i * p * 1.02));
    const yB = y0 + (baslik.length - 0.4) * p * 1.02, yA = h - (alt ? w * 0.2 : w * 0.06), rb = Math.min(yA - yB, w * 0.62);
    if (resim && rb > 10 * k) g.drawImage(resimTuvali(resim, Math.ceil(rb), murekkep), w / 2 - rb / 2, yB + (yA - yB - rb) / 2);
    if (alt) { let q = w * 0.094; g.font = yazT(0, q, 600); const gen = g.measureText(alt).width; if (gen > w * 0.86) { q *= w * 0.86 / gen; g.font = yazT(0, q, 600); } g.fillText(alt, w / 2, h - w * 0.13); }
    if (tut === 'igne') { g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(w / 2 + 4 * k, w * 0.045 + 6 * k, 10 * k, 0, 7); g.fill(); g.fillStyle = r() > 0.5 ? '#b3261c' : '#1f5a8a'; g.beginPath(); g.arc(w / 2, w * 0.045, 10 * k, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(w / 2 - 4 * k, w * 0.045 - 4 * k, 3 * k, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(206,190,140,0.72)'; for (const q of [0.06, 0.94]) { g.save(); g.translate(w * q, 0); g.rotate(q < 0.5 ? -0.7 : 0.7); g.fillRect(-26 * k, -9 * k, 52 * k, 18 * k); g.restore(); } }
    g.restore();
  }
  { const q = g.createLinearGradient(0, 0, 0, H * 0.24); q.addColorStop(0, 'rgba(0,0,0,0.38)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H * 0.24); } // saçağın gölgesi
  // --- ahşap damarı (direk, çerçeve) ve taş şeridi ---
  damarCiz(g, 0, H, W / 2, H * 0.86, r, [150, 116, 80], 2 * k);
  g.fillStyle = '#8d8a84'; g.fillRect(0, H * 1.86, W / 2, H * 0.14); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(20,18,16,0.16)'; g.fillRect(r() * W / 2, H * 1.86 + r() * H * 0.14, 6 * k + r() * 14 * k, 5 * k + r() * 10 * k); }
  // --- oluklu sac (çatı): dikey oluklar, pas akıntısı, çiviler ---
  { const n = 16, w = W / 2 / n; for (let i = 0; i < n; i++) { const q = g.createLinearGradient(W / 2 + i * w, 0, W / 2 + (i + 1) * w, 0); q.addColorStop(0, '#5d6668'); q.addColorStop(0.35, '#a9b1b0'); q.addColorStop(0.6, '#8b9493'); q.addColorStop(1, '#4b5355'); g.fillStyle = q; g.fillRect(W / 2 + i * w, H, w + 1, H); }
    for (let i = 0; i < 70; i++) { const x = W / 2 + r() * W / 2, y = H + r() * H * 0.8, h = H * (0.06 + r() * 0.3), q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(122,62,26,${0.16 + r() * 0.3})`); q.addColorStop(1, 'rgba(122,62,26,0)'); g.fillStyle = q; const pw = (6 + r() * 26) * k; g.beginPath(); g.moveTo(x - pw / 2, y); g.quadraticCurveTo(x - pw * 0.42, y + h * 0.6, x, y + h); g.quadraticCurveTo(x + pw * 0.42, y + h * 0.6, x + pw / 2, y); g.quadraticCurveTo(x, y - pw * 0.7, x - pw / 2, y); g.fill(); }
    for (let i = 0; i < n; i += 2) for (const y of [0.08, 0.92]) { g.fillStyle = '#33383a'; g.beginPath(); g.arc(W / 2 + (i + 0.45) * w, H + H * y, 6 * k, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const tahtaMalzemesi = (map) => { const m = dokuEkle(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, metalness: 0 }), [[0.9, 0.05]], { havaTur: 'genel' }); m.userData.outlineParameters = { visible: false }; return m; };
function geometriler(mobil = false) {
  if (_geo.iskelet) return _geo;
  const P = [], N = [], U = [], C = [], r = rast(7), e = new THREE.Euler(), q = new THREE.Quaternion(), bir = new THREE.Vector3(1, 1, 1);
  // kutu: bolge 'ahsap' (damar en uzun kenar boyunca), 'tas', 'sac' (oluk z boyunca)
  const kutu = (w, h, d, x, y, z, { rx = 0, ry = 0, rz = 0, ton = 1, bolge = 'ahsap' } = {}) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, B = [w, h, d], du = r() * 0.3, dv = r() * 0.6, tt = ton * (0.9 + r() * 0.2);
    const uv = []; for (let i = 0; i < p.count; i++) {
      const q3 = [p.getX(i), p.getY(i), p.getZ(i)], nn = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], ne = nn.indexOf(Math.max(...nn)), eks = [0, 1, 2].filter((a) => a !== ne).sort((a, b) => B[b] - B[a]);
      const s = q3[eks[0]] / 1 + B[eks[0]] / 2, t = q3[eks[1]] + B[eks[1]] / 2;
      if (bolge === 'sac') uv.push(0.503 + 0.494 * (q3[0] / w + 0.5), 0.003 + 0.494 * (0.5 - q3[2] / d));
      else if (bolge === 'tas') uv.push(0.004 + Math.min(0.49, s * 0.3 + du * 0.3), 0.004 + Math.min(0.06, t * 0.15));
      else uv.push(0.004 + Math.min(0.492, (du * 0.4 + s / 3.3) * 0.5), 0.075 + Math.min(0.42, (dv + t * 0.8) * 0.4));
    }
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), bir));
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...uv); for (let i = 0; i < p.count; i++) C.push(tt, tt, tt); g.dispose();
  };
  const yuz = (w, y0, y1, z, on, uv, hedef = null) => { // iki üçgenli düz yüz; on: +z'ye bakar
    const s = on ? 1 : -1, x = w / 2, K = [[-x * s, y0], [x * s, y0], [x * s, y1], [-x * s, y1]], T = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], H = hedef ?? { P, N, U, C };
    for (const i of [0, 1, 2, 0, 2, 3]) { H.P.push(K[i][0], K[i][1], z * s); H.N.push(0, 0, s); H.U.push(...T[i]); H.C.push(1, 1, 1); }
  };
  const X = PANO.en / 2 + 0.1, orta = (PANO.y0 + PANO.y1) / 2, lo = (PANO.levhaY0 + PANO.levhaY1) / 2;
  for (const s of [1, -1]) {
    kutu(0.17, 4.12, 0.17, s * X, 0.76, 0, { ton: 0.72 }); // direk: yamaçta havada kalmasın diye 1,3 m gömülü
    kutu(0.36, 1.4, 0.36, s * X, -0.56, 0, { bolge: 'tas' });
    for (const z of [1, -1]) kutu(0.07, 0.52, 0.07, s * X, 2.62, z * 0.2, { rx: z * 0.72, ton: 0.66 }); // saçak payandası
  }
  kutu(PANO.en, PANO.y1 - PANO.y0, 0.07, 0, orta, 0, { ton: 0.6 });
  for (const on of [true, false]) {
    yuz(PANO.en, PANO.y0, PANO.y1, 0.0375, on, [0.0005, 0.501, 0.9995, 0.9995]);
    const z = on ? 0.062 : -0.062;
    for (const y of [PANO.y0 - 0.01, PANO.y1 + 0.005]) kutu(PANO.en + 0.06, 0.085, 0.055, 0, y, z, { ton: 0.78 });
    for (const s of [1, -1]) kutu(0.075, PANO.y1 - PANO.y0, 0.05, s * (PANO.en / 2 - 0.02), orta, z * 0.97, { ton: 0.82 });
  }
  kutu(PANO.levhaEn, PANO.levhaY1 - PANO.levhaY0, 0.05, 0, lo, 0.1, { ton: 0.7 }); // ad levhasının tahtası (önde ve arkada, direklerin yüzünde)
  kutu(PANO.levhaEn, PANO.levhaY1 - PANO.levhaY0, 0.05, 0, lo, -0.1, { ton: 0.7 });
  // çatı: iki eğim oluklu sac, altında mahya ve mertekler
  for (const s of [1, -1]) kutu(3.24, 0.026, 0.62, 0, 2.93, s * 0.262, { rx: s * 0.52, bolge: 'sac' });
  kutu(3.26, 0.03, 0.13, 0, 3.088, 0, { bolge: 'sac', ton: 0.8 });
  kutu(3.0, 0.09, 0.07, 0, 3.0, 0, { ton: 0.6 });
  for (const s of [1, -1]) kutu(3.0, 0.06, 0.05, 0, 2.775, s * 0.42, { ton: 0.68 });
  _geo.iskelet = new THREE.BufferGeometry();
  const L = { P: [], N: [], U: [], C: [] }; for (const on of [true, false]) yuz(PANO.levhaEn - 0.03, PANO.levhaY0 + 0.015, PANO.levhaY1 - 0.015, 0.1275, on, [0, 0, 1, 1], L);
  _geo.levha = new THREE.BufferGeometry();
  for (const [g, d] of [[_geo.iskelet, { P, N, U, C }], [_geo.levha, L]]) { g.setAttribute('position', new THREE.Float32BufferAttribute(d.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.C, 3)); }
  _geo.ahsap = tahtaMalzemesi(atlasDokusu(mobil));
  return _geo;
}
const _doku = new Map();
function levhaDokusu(ad) { // hardal boyalı iki tahta, elle yazılmış gibi koyu harfler, kenarda dökülmüş boya
  const anahtar = String(ad);
  let t = _doku.get(anahtar); if (t) return t;
  const W = 768, H = 156, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rast([...anahtar].reduce((a, h) => a * 31 + h.charCodeAt(0) | 0, 11));
  for (let i = 0; i < 2; i++) damarCiz(g, 0, i * H / 2, W, H / 2 + 1, r, i ? [214, 160, 40] : [222, 168, 46], 1.6);
  g.fillStyle = 'rgba(40,24,8,0.6)'; g.fillRect(0, H / 2 - 1.5, W, 3);
  const yaz = (yazi, y, punto, kal) => { g.font = `${kal} ${punto}px "Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif`; const gen = g.measureText(yazi).width; if (gen > W - 64) { punto = Math.max(20, punto * (W - 64) / gen); g.font = `${kal} ${punto}px "Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif`; } g.fillText(yazi, W / 2, y); };
  g.fillStyle = '#241a12'; g.textAlign = 'center'; g.textBaseline = 'middle';
  yaz(anahtar.toLocaleUpperCase('tr-TR'), H * 0.275, 72, 800); yaz('İŞ TAHTASI', H * 0.765, 56, 700);
  for (let i = 0; i < 70; i++) { const kenar = r() < 0.75, x = kenar ? (r() < 0.5 ? r() * 26 : W - r() * 26) : r() * W, y = kenar ? r() * H : (r() < 0.5 ? r() * 7 : H - r() * 7); g.fillStyle = `rgba(${96 + r() * 30 | 0},${68 + r() * 20 | 0},${42 + r() * 14 | 0},0.85)`; g.beginPath(); g.ellipse(x, y, 3 + r() * 13, 1.2 + r() * 3.2, 0, 0, 7); g.fill(); }
  for (const x of [0.03, 0.97]) for (const y of [0.25, 0.75]) { g.fillStyle = '#3a342e'; g.beginPath(); g.arc(W * x, H * y, 5, 0, 7); g.fill(); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  _doku.set(anahtar, t); return t;
}

// bina ve yol dışında boş bir nokta (kasaba noktaları için): (x,z) çevresinde halkalar. yolaYakin (m): araçla gelinen iş
// (kış deposu) için yol en çok bu kadar uzakta olmalı (araç tahtanın yanında durabilsin)
export function bosNokta(x, z, { dizin, zemin, uzak = 5, enCok = 40, yolaYakin = 0 } = {}) {
  const bos = (px, pz) => ![[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => dizin?.icinde?.(px + a, pz + b) || zemin?.yolUstunde?.(px + a, pz + b));
  const yolVar = (px, pz) => { for (let r = 3; r <= yolaYakin; r += 1.5) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (zemin?.yolUstunde?.(px + Math.cos(a) * r, pz + Math.sin(a) * r)) return true; } return false; };
  for (let r = uzak; r <= enCok; r += 2.5) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r * 0.41, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (bos(px, pz) && (!yolaYakin || yolVar(px, pz))) return { x: px, z: pz };
  }
  return { x, z };
}

export function isNoktalariKur(ctx, { sahne, zemin, mobil = false, bildir = () => {} } = {}) {
  const kayit = new Map(); // id → nokta { id, tur: 'koy'|'kasaba', ad, alt, x, z, yon, isler: [is…], koyId, nesne, etk }
  const dinleyiciler = new Set();
  const haber = () => { for (const f of dinleyiciler) { try { f(); } catch {} } };
  const E = () => ctx.ekonomi;

  // ---- satırlar: bir noktadaki işler, ücret ve kilit ----
  function satir(n, is) {
    const b = IS_BILGI[is]; if (!b) return null;
    const e = E(), t = IS_ARAC[is];
    const aracVar = !e || e.isAcikMi(is), mevsimDisi = !!b.mevsim && (ctx.hava?.durum?.()?.mevsim ?? b.mevsim) !== b.mevsim; // kış erzağı yalnız kışın
    const acik = !b.yakinda && aracVar && !mevsimDisi;
    return {
      is, ad: b.ad, ikon: b.ikon, ucret: b.ucret(n), nasil: typeof b.nasil === 'function' ? b.nasil(n) : b.nasil, yakinda: !!b.yakinda, acik,
      gerekli: b.gerekli ? b.gerekli() : t && e ? e.ad(t.oner) : null,
      fiyat: t && e ? e.fiyat(t.oner) : null,
      mesaj: acik || b.yakinda ? null : [mevsimDisi ? 'Yalnız kışın açılır (yollar karla kapanınca; başlangıçta mevsimi Kış seçebilirsin).' : null, aracVar ? null : e?.isMesaji?.(is) ?? null].filter(Boolean).join(' ') || null,
    };
  }
  const satirlar = (n) => n.isler.map((is) => satir(n, is)).filter(Boolean);

  // ---- işi başlatma: ilgili modülü çağırır ----
  const arabaTuru = () => ctx.d?.araba?.tur;
  const BASLAT = {
    taksi: () => {
      ctx.taksi?.vardiyaAc?.();
      bildir(['sedan', 'taksi'].includes(arabaTuru()) ? 'Vardiya açık: taksine bin (F), kaldırımda el kaldıran müşteriyi al' : 'Vardiya açık: Garaj’dan (K) taksini ya da eski taksini seç, müşteri bekle');
    },
    tasima: (n) => {
      ctx.tasima?.isAc?.(n.koyId);
      bildir(['kamyonet', 'panelvan', 'pikap', 'kamyon'].includes(arabaTuru()) ? 'Taşıma işleri açıldı: teklifler üst kartta (1/2/3)' : 'Taşıma işleri açıldı: kamyonete, pikaba ya da panelvana bin, teklifler üst kartta çıkar');
    },
    yolcu: (n) => {
      const d = ctx.sofor?.durak?.();
      if (d && ctx.nav?.hedefAyarla && Math.hypot(d.x - n.x, d.z - n.z) > 80) ctx.nav.hedefAyarla({ x: d.x, z: d.z, ad: 'Köy minibüs durağı' });
      bildir('Yolcu seferi: minibüs durağında köy minibüsüne bin (F); durakta dur, 1/2/3 ile sefer seç');
    },
    tarla: (n) => ctx.tarla?.koyIsiBaslat?.(n.koyId, 'tarla'),
    hasat: (n) => ctx.tarla?.koyIsiBaslat?.(n.koyId, 'hasat'),
    av: () => ctx.avaCik?.(),
    cay: () => ctx.gorevler?.baslat?.('cay'),
    kis: (n) => ctx.erzak?.isAc?.(n), // erzak.js: depo siparişleri açar; köy tahtası depoya yön verir
    cekme: () => ctx.kurtarma?.isAc?.(), // kurtarma.js: çağrılar üst kartta
  };
  function baslat(n, is) {
    const s = satir(n, is); if (!s) return false;
    if (s.yakinda) { bildir(`${s.ad}: yakında`); return false; }
    if (!s.acik) { bildir(s.mesaj ?? 'Bu iş şimdilik kilitli'); return false; }
    const f = BASLAT[is]; if (!f) return false;
    return f(n) !== false; // false: iş başlayamadı (nedeni bildirildi), tahta açık kalır
  }

  // ---- pano (DOM) ----
  let pano = null, acikNokta = null, izleyici = 0;
  function panoYap() {
    pano = document.createElement('div'); pano.id = 'isPano';
    Object.assign(pano.style, { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 9, display: 'none', width: 'min(440px, 92vw)', maxHeight: '80vh', overflowY: 'auto', padding: '12px 14px', background: 'rgba(30,24,19,0.94)', border: '2px solid #e2b74a', borderRadius: '10px', color: '#f4ead6', font: '14px/1.35 system-ui, sans-serif', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' });
    document.body.appendChild(pano);
    pano.addEventListener('click', (e) => {
      if (e.target.closest('[data-kapat]')) { kapat(); return; }
      const b = e.target.closest('[data-bas]'); if (!b || !acikNokta) return;
      if (b.dataset.bas === 'cay' && eldekiSorulsun(ctx.gorevler, b)) return; // çay servisi görevdir: eldeki görevin ya da kurye işinin yerine geçer
      if (baslat(acikNokta, b.dataset.bas)) kapat(); else ciz();
    });
  }
  function ciz() {
    if (!pano || !acikNokta) return;
    const n = acikNokta, e = E();
    const kart = (s) => {
      const durum = s.yakinda ? '<span style="color:#b9a98a">yakında</span>'
        : s.acik ? `<button type="button" data-bas="${s.is}" style="margin-top:6px;min-height:32px;padding:3px 16px;border-radius:6px;border:1px solid #e2b74a;background:#e2b74a;color:#2b211a;font-weight:700;cursor:pointer">Başla</button>`
        : `<div style="margin-top:4px;color:#ff9d8a">🔒 ${s.mesaj ?? ''}</div>`;
      return `<div style="padding:8px 0;border-top:1px solid rgba(226,183,74,0.25);${s.acik || s.yakinda ? '' : 'opacity:0.92'}">` +
        `<div style="display:flex;justify-content:space-between;gap:8px"><b>${s.ikon} ${s.ad}</b><span style="color:#ffe7a8;text-align:right">${s.ucret}</span></div>` +
        `<div style="color:#cdbf9f;font-size:12px">${s.nasil}${s.gerekli ? ` · gereken: ${s.gerekli}` : ''}</div>${durum}</div>`;
    };
    pano.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px;color:#ffe7a8">📋 ${n.ad}</b><button type="button" data-kapat style="border:0;background:none;color:#f4ead6;font-size:20px;cursor:pointer">✕</button></div>` +
      `<div style="color:#cdbf9f;font-size:12px;margin-bottom:2px">${n.alt ?? 'İş tahtası'}${e ? ` · bakiye ${TL(e.para())}` : ''}</div>` + satirlar(n).map(kart).join('');
  }
  function ac(id) {
    const n = kayit.get(id); if (!n) return;
    if (!pano) panoYap();
    ekoBagla();
    acikNokta = n; ciz(); pano.style.display = 'block';
    clearInterval(izleyici);
    izleyici = setInterval(() => { // uzaklaşınca ya da yürümeyi bırakınca kapanır
      const k = ctx.kip?.konum?.(); if (!k || Math.hypot(k.x - n.x, k.z - n.z) > GEREKEN_YAKINLIK || ctx.kip.aktifAd !== 'yaya') kapat();
    }, 400);
  }
  function kapat() { acikNokta = null; clearInterval(izleyici); if (pano) pano.style.display = 'none'; }
  // ekonomi sonradan kurulur (ctx.ekonomi): ilk kullanımda dinleyici bağlanır
  let ekoBagli = false;
  const ekoBagla = () => { if (!ekoBagli && ctx.ekonomi?.degisince) { ekoBagli = true; ctx.ekonomi.degisince(() => { if (acikNokta) ciz(); haber(); }); } };

  // ---- tahta ağı ve etkileşim ----
  function yapiKur(id) {
    const n = kayit.get(id); if (!n || n.nesne) return;
    ekoBagla();
    const G = geriBul(); const y = zemin.y(n.x, n.z);
    const grup = new THREE.Group(); grup.name = 'is_tahtasi_' + id;
    const iskelet = new THREE.Mesh(G.iskelet, G.ahsap);
    const lm = tahtaMalzemesi(levhaDokusu(n.ad)); lm.emissive.set('#e0a52a'); lm.emissiveIntensity = 0.05; // gece de seçilsin
    const levha = new THREE.Mesh(G.levha, lm);
    iskelet.castShadow = !mobil; iskelet.receiveShadow = levha.receiveShadow = !mobil;
    grup.add(iskelet, levha);
    grup.position.set(n.x, y - 0.05, n.z); grup.rotation.y = n.yon ?? 0;
    sahne.add(grup);
    n.nesne = { grup, lm };
    n.etk = ctx.etkilesim.ekle({
      id: 'is-' + id, x: () => n.x, z: () => n.z, r: 6.5,
      yazi: () => `F · İş tahtası · ${n.ad}`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: () => { if (acikNokta === n) kapat(); else ac(id); },
    });
  }
  const geriBul = () => geometriler(mobil);
  function yapiKaldir(id) {
    const n = kayit.get(id); if (!n?.nesne) return;
    if (acikNokta === n) kapat();
    n.nesne.grup.removeFromParent(); n.nesne.lm.dispose();
    if (n.etk) ctx.etkilesim.sil(n.etk);
    n.nesne = null; n.etk = null;
  }

  // ---- kayıt defteri ----
  const api = {
    IS_BILGI,
    ekle(n) { // { id, tur, ad, alt?, x, z, yon?, isler, koyId? }
      kayit.set(n.id, { yon: 0, ...n, nesne: null, etk: null }); haber(); return n.id;
    },
    isEkle(id, is) { const n = kayit.get(id); if (n && !n.isler.includes(is)) { n.isler.push(is); haber(); } },
    yerGuncelle(id, x, z, yon) { const n = kayit.get(id); if (!n) return; Object.assign(n, { x, z, yon: yon ?? n.yon }); haber(); },
    bul: (id) => kayit.get(id) ?? null,
    noktalar: () => [...kayit.values()], // harita: hafif liste (satır hesabı yok)
    acikMi: (n) => n.isler.some((is) => !IS_BILGI[is]?.yakinda && (!E() || E().isAcikMi(is))), // en az bir işi açık mı (haritada soluk/canlı)
    yapiKur, yapiKaldir, ac, kapat, satirlar, baslat,
    panoAcikMi: () => !!acikNokta, // (eskiden acikMi adıyla üstteki acikMi(n)'yi eziyordu: haritada bütün iş yerleri soluk görünüyordu)
    // uzaklığa göre sıralı liste (telefon, harita): { ...nokta, uzaklik, satirlar }
    liste(x, z) {
      return [...kayit.values()].map((n) => ({ id: n.id, tur: n.tur, ad: n.ad, alt: n.alt, x: n.x, z: n.z, koyId: n.koyId, uzaklik: Math.hypot(n.x - x, n.z - z), satirlar: satirlar(n) }))
        .sort((a, b) => (a.tur === b.tur ? a.uzaklik - b.uzaklik : a.tur === 'kasaba' ? -1 : 1));
    },
    sayi: () => kayit.size,
    degisince(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); },
  };
  return api;
}
