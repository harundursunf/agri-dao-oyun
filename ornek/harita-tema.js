// Harita teması ve küçük harita. Büyük harita (harita.js) ile sağ üstteki küçük harita aynı renkleri, aynı yol ve bina çizimini kullanır.
//   TEMALAR: 'gunduz' (açık, canlı) ve 'gece' (koyu); seçim kayıtlı (agrida_harita_tema), haritadaki ☾/☀ düğmesi değiştirir.
//   mahalleBul(x, z): sınırlar veri/mahalle/sinirlar.json (sehir.mahalleSinirlari). İshakpaşa'nın iki farklı sınırı var; resmî adresteki
//     kullanılır (Google'ınki Yeni Mahalle ve Hürriyet'in üstüne biniyor).
//   miniHaritaKur: oyuncunun çevresindeki 720 m'lik kare saklanır; araç karenin kenarına yaklaşınca yenisi arka tuvalde dilim dilim çizilip
//     yer değiştirir (takılma yok). Hızla giderken uzaklaşır, dururken yaklaşır. Yol, simge ve yazı kalınlığı ekrandaki gerçek boyuta göre
//     (telefonda daire 164 yerine 104 piksel: çizgiler ona göre kalınlaşır). Yakındaki akaryakıt, galeri, taksi, minibüs ve iş yerleri simgeyle.
//     Telefonda renkler NAVI (koyu, sade); biçimi seçilen sürüş ekranına göre değişir (BICIM): öne yatık yol, kenarı eriyen daire ya da hiç.
//   miniDokunKur: küçük haritaya dokununca / basılı tutunca ne olacağı.
//   yerAdiKur: küçük haritanın altında bulunulan mahalle (ve adı varsa cadde); yeni mahalleye girince ekranda kısa süre büyük yazı.
// nokta çokgenin içinde mi (p: [x, z, x, z, …])
import { ILCE_AD, ILCE_KAPI_DURAK } from './ilce.js';
import { temaRenk } from './tema-renk.js';
const icindeMi = (x, z, p) => {
  let ic = false;
  for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) {
    const zi = p[i * 2 + 1], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((p[j * 2] - p[i * 2]) * (z - zi)) / (zj - zi) + p[i * 2]) ic = !ic;
  }
  return ic;
};

export const TEMALAR = {
  gunduz: {
    ad: 'Gündüz', koyu: false,
    bos: '#dbe7c4', kent: '#f4efe6', su: '#6fc3ee', bina: '#dccfbd', binaKenar: '#b8a78f',
    yol: { ana: ['#ffc23d', '#cf8a12'], ara: ['#ffe08a', '#c9a544'], sokak: ['#ffffff', '#bdb3a3'], servis: ['#ffffff', '#cbc2b3'], tas: ['#f3e3c8', '#bfa98a'], yaya: ['#ffb9a6', '#e0705a'], toprak: ['#ead6ab', '#b89b68'], stabilize: ['#f3e6c6', '#bfa878'] },
    yazi: '#26303c', hale: 'rgba(255,255,255,0.95)', soluk: '#5d6773', mahalle: '#7a3d8f', cadde: '#5b4a1e', vurgu: '#0a7cff',
    yuk: [[1500, 214, 229, 184], [1650, 205, 224, 170], [2100, 226, 217, 172], [2800, 214, 191, 150], [3500, 190, 174, 160], [3950, 206, 206, 208], [4400, 247, 250, 253]],
    tonAlfa: 0.13,
  },
  gece: {
    ad: 'Gece', koyu: true,
    bos: '#18242c', kent: '#212f3d', su: '#1f6f9f', bina: '#34485c', binaKenar: '#4c657d',
    yol: { ana: ['#ffb52e', '#6b4300'], ara: ['#d9a44a', '#4f3a10'], sokak: ['#8aa5bd', '#121b24'], servis: ['#6c869d', '#121b24'], tas: ['#a59a84', '#2a261d'], yaya: ['#ff8d74', '#5e2216'], toprak: ['#8d7a57', '#2b2416'], stabilize: ['#a08d68', '#2b2416'] },
    yazi: '#eef6ff', hale: 'rgba(9,15,21,0.92)', soluk: '#a9bccd', mahalle: '#d9b3ff', cadde: '#ffe3a6', vurgu: '#39c6ff',
    yuk: [[1500, 25, 38, 44], [1650, 28, 43, 46], [2100, 44, 52, 51], [2800, 60, 60, 58], [3500, 78, 78, 82], [3950, 104, 110, 120], [4400, 176, 192, 208]],
    tonAlfa: 0.16,
  },
};
// Telefondaki küçük harita: arabanın navigasyonu gibi koyu, üç gri; mahalle rengi ve bina çizgisi yok
const gri = (c) => [c, '#20252b'];
const NAVI = { koyu: true, bos: '#20252b', kent: '#262c33', su: '#2c5870', bina: '#353c45', binaKenar: '#353c45', vurgu: '#ffffff', tonAlfa: 0,
  yol: { ana: gri('#98a2ac'), ara: gri('#7a8590'), sokak: gri('#5b656f'), servis: gri('#4c555e'), tas: gri('#5b656f'), yaya: gri('#6d6353'), toprak: gri('#625b4e'), stabilize: gri('#6c6557') } };
const ANAHTAR = 'agrida_harita_tema', dinleyen = new Set();
let secili = 'gunduz';
try { const k = new URLSearchParams(location.search).get('haritatema') ?? localStorage.getItem(ANAHTAR); if (TEMALAR[k]) secili = k; } catch {}
export const tema = () => TEMALAR[secili];
export const temaAdi = () => secili;
export const temaDinle = (f) => { dinleyen.add(f); };
export function temaSec(ad) { if (!TEMALAR[ad] || ad === secili) return; secili = ad; try { localStorage.setItem(ANAHTAR, ad); } catch {} for (const f of dinleyen) f(); }

// yükseltiye göre zemin rengi: duraklar arası yumuşak geçiş
export function yukRenk(h, T, o) {
  const L = T.yuk; let i = 1; while (i < L.length - 1 && h > L[i][0]) i++;
  const a = L[i - 1], b = L[i], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  o[0] = a[1] + (b[1] - a[1]) * t; o[1] = a[2] + (b[2] - a[2]) * t; o[2] = a[3] + (b[3] - a[3]) * t; return o;
}
export const yolRenk = (T, y) => (y.tur === 'yaya' ? T.yol.yaya : y.yuzey === 'toprak' ? T.yol.toprak : y.yuzey === 'stabilize' ? T.yol.stabilize : T.yol[y.tur] ?? T.yol.sokak);
export const yolGen = (y) => y.g ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.yuzey === 'toprak' ? 3.6 : 5);

// ---- mahalleler ----
const TON = [12, 205, 130, 285, 45, 340, 170, 240, 85, 310, 25, 190, 265, 150];
export function mahalleListesi(sehir) {
  return sehir._mahalleler ??= (sehir.mahalleSinirlari ?? []).filter((m) => m.p?.length >= 6 && !/G\. Haritalar/.test(m.ad)).map((m, i) => {
    const ad = m.ad.replace(/\s*\(.*\)/, ''), p = m.p; let A = 0, x = 0, z = 0, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) { const c = p[b] * p[a + 1] - p[a] * p[b + 1]; A += c; x += (p[b] + p[a]) * c; z += (p[b + 1] + p[a + 1]) * c; x0 = Math.min(x0, p[a]); x1 = Math.max(x1, p[a]); z0 = Math.min(z0, p[a + 1]); z1 = Math.max(z1, p[a + 1]); }
    return { ad, tam: /mahalle/i.test(ad) ? ad : ad + ' Mahallesi', p, x: x / (3 * A), z: z / (3 * A), x0, z0, x1, z1, ton: TON[i % TON.length] };
  });
}
export function mahalleBul(sehir, x, z) { for (const m of mahalleListesi(sehir)) if (x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1 && icindeMi(x, z, m.p)) return m; return null; }
// Sınır caddeleri (Ağrı Cd. = İshakpaşa | Uluyol) boyunca ad gidip gelmesin: eski mahallenin kenarına 35 m'den yakınken eskisi kalır.
export function mahalleSurdur(sehir, x, z, eski) {
  const m = mahalleBul(sehir, x, z); if (!eski || m === eski) return m;
  const p = eski.p;
  for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) { const ex = p[a] - p[b], ez = p[a + 1] - p[b + 1], L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - p[b]) * ex + (z - p[b + 1]) * ez) / L2)); if (Math.hypot(p[b] + ex * t - x, p[b + 1] + ez * t - z) < 35) return eski; }
  return m;
}

// ---- yerleşim lekesi: binaların çevresi (10 m/piksel, bir kez); harita uzaktan da "şehir" gibi görünür ----
let leke = null;
function kentLekesi(sehir) {
  if (leke) return leke;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const b of sehir.binalar) { x0 = Math.min(x0, b.p[0]); x1 = Math.max(x1, b.p[0]); z0 = Math.min(z0, b.p[1]); z1 = Math.max(z1, b.p[1]); }
  x0 -= 100; z0 -= 100; x1 += 100; z1 += 100;
  const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) / 10); c.height = Math.ceil((z1 - z0) / 10);
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.beginPath();
  for (const b of sehir.binalar) { const X = (b.p[0] - x0) / 10, Z = (b.p[1] - z0) / 10; g.moveTo(X + 3.6, Z); g.arc(X, Z, 3.6, 0, 6.2832); }
  g.fill();
  return (leke = { c, x0, z0, renk: '' });
}
export function kentCiz(g, cevir, mpp, sehir, T) {
  if (!sehir?.binalar?.length) return;
  const L = kentLekesi(sehir), c = L.c;
  if (L.renk !== T.kent) { const h = c.getContext('2d'); h.globalCompositeOperation = 'source-in'; h.fillStyle = L.renk = T.kent; h.fillRect(0, 0, c.width, c.height); } // tek tuval yerinde boyanır (kent rengi opak: maske bozulmaz; kopyası 4,7 MB'tı)
  const [px, py] = cevir(L.x0, L.z0), s = 10 / mpp;
  g.globalAlpha = 0.92; g.drawImage(c, px, py, c.width * s, c.height * s); g.globalAlpha = 1;
}
export function mahalleCiz(g, cevir, sehir, T, { cizgi = 1.4 } = {}) {
  for (const m of mahalleListesi(sehir)) {
    g.beginPath(); for (let i = 0; i < m.p.length; i += 2) { const [px, py] = cevir(m.p[i], m.p[i + 1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath();
    g.fillStyle = `hsla(${m.ton}, 75%, 55%, ${T.tonAlfa})`; g.fill();
    if (!cizgi) continue; // yalnız renk (telefondaki küçük harita: kesikli sınır yollarla karışıyordu)
    g.strokeStyle = `hsla(${m.ton}, 60%, ${T.koyu ? 70 : 42}%, 0.55)`; g.lineWidth = cizgi; g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
  }
}

// yolların kutuları (bir kez): uzaktaki yolun bütün köşeleri her sorguda gezilmesin
const yolKutulari = new WeakMap();
export function yolKutusu(y) {
  let k = yolKutulari.get(y); if (k) return k;
  k = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of y.n) { if (x < k[0]) k[0] = x; if (z < k[1]) k[1] = z; if (x > k[2]) k[2] = x; if (z > k[3]) k[3] = z; }
  yolKutulari.set(y, k); return k;
}

// ---- küçük harita ----
const D = 164, R = D / 2, KARE = 720, BH = 200; // daire (birim); saklanan karenin kenarı (m); bina kovası (m)
const ORTA = 0.46;                  // birim/m: çizgi kalınlıklarının hesaplandığı orta uzaklık (±178 m)
const HIZ_UZAK = 25;                // en uzak görünüşe varılan hız (m/sn)
// kare: saklanan karenin kenarı (m) · yakin, uzak: görünen yarıçap, dururken ve hızlıyken (m; yol biçiminde oyuncunun önünde görünen uzaklık)
// orta: orta uzaklıkta 1 m'nin boyu (birim) · kalin: yolların en az kalınlığının çarpanı
const BICIM = {
  daire: { kare: KARE, orta: ORTA, yakin: 135, uzak: 265, kalin: 1 },      // bilgisayar
  yuvarlak: { kare: KARE, orta: ORTA, yakin: 116, uzak: 235, kalin: 1.2 }, // telefon: yürüyüş, hayvan, iş makinesi…
  sade: { kare: KARE, orta: ORTA, yakin: 140, uzak: 265, kalin: 1.4 },     // "Boş ekran": kenarı eriyen daire
  yol: { kare: 960, orta: 0.62, yakin: 190, uzak: 320, kalin: 2.2 },       // "Arabanın direksiyonu": öne yatık yol
  yok: null,                                                               // "Büyük direksiyon": yerine yol şeridi (surus-ekran.js)
};
const EKRAN_BICIM = { araba: 'yol', sade: 'sade', buyuk: 'yok' }; // html[data-ekran] → biçim (telefon-ekran.js)
// Öne yatık harita (CSS pikseli): EN × BOY kutu; altta SERIT boyunda cadde adı ve saat. Yer düzlemi 46° yatık, bakış uzaklığı PP; oyuncu kutunun (OX, OY) noktasında.
//   Düzlemde d (aşağı +), ekranda ortadan u uzaklık: u = (QQ + d·cos) · s,  s = PP / (PP − d·sin)
const EN = 204, BOY = 118, SERIT = 22, ACIK = BOY - SERIT, PP = 230, QQ = 47.6, KC = Math.cos(0.803), KS = Math.sin(0.803), OX = EN / 2, OY = 77, DW = 324, DH = 186, DUST = 178; // DW × DH: düzlem tuvali, DUST: üst kenarının d'si (−)
const duzlemD = (y) => { const u = y - ACIK / 2; return (PP * (u - QQ)) / (KC * PP + u * KS); }, duzlemS = (d) => PP / (PP - d * KS), OD = duzlemD(OY); // OD: oyuncunun d'si (−23,7)
const EN_AZ = { ana: 4.6, ara: 3.5, yaya: 1.7, sokak: 2.4, tas: 2.2, servis: 1.6, stabilize: 2.1, toprak: 1.8 }; // yolun ekrandaki en az kalınlığı (piksel)
const SIRA = { ana: 3, ara: 2, yaya: 2 };
const SIMGE_YEDEK = { benzin: '#e5484d', galeri: '#5b8def', taksi: '#f5b041', minibus: '#3fa7a0', is: '#8a63d2', kapi: '#4a7f3f' }; // harita-simge.js yüklenemezse nokta rengi
export function miniHaritaKur(ctx, { canvas, sehir, mobil = false, yerler = [] }) {
  mobil ||= document.documentElement.classList.contains('dok-acik'); // dokunmatik ekranlı bilgisayar da telefon düzenini görür
  const dpr = Math.min(mobil ? 1.5 : 2, Math.max(1, window.devicePixelRatio || 1)), YDP = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); // YDP: öne yatık haritanın sıklığı (altında yazı var)
  const m = canvas.getContext('2d'), kokEl = document.documentElement;
  let bicim = '', B = BICIM.daire, Q = 1; // Q: karede piksel/m
  const tuval = () => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(B.kare * Q); return c; };
  let on = null, arka = null; // görünen kare, hazırlanan kare
  let kx = NaN, kz = NaN, surum = '', is = null, yaricap = 0, sonT = 0;
  // U: ekrandaki 1 pikselin birim karşılığı (telefonda 164 / 104). Tuvalin sayfadaki boyutu değişince yenilenir; her karede ölçülmez.
  let U = 1;
  const boyutla = (w) => { const v = bicim === 'yol' ? 1 : w > 20 ? Math.min(2, Math.max(1, D / w)) : U; if (Math.abs(v - U) > 0.02) { U = v; surum = ''; simgeKasa.clear(); } };
  const simgeKasa = new Map();
  let duzlem = null, dilimler = null, seritYazi = '', erime = null; // yol biçimi: yer düzlemi tuvali, satır satır aktarma çizelgesi, alttaki yazının son hâli · sade: kenar geçişi
  function bicimKur(ad) { // telefonda arabaya binince, inince ya da Ayarlar'dan ekran değişince
    bicim = ad; B = BICIM[ad]; is = null; kx = kz = NaN; surum = ''; seritYazi = '';
    for (const c of [on, arka, ad === 'yol' ? null : duzlem]) if (c) c.width = c.height = 0; // bellek hemen boşalsın (iPhone)
    on = arka = null; if (ad !== 'yol') duzlem = null; if (!B) return;
    Q = ad === 'yol' ? B.orta * dpr : B.orta * 1.2 * dpr; yaricap = B.yakin; simgeKasa.clear();
    if (ad === 'yol') { canvas.width = Math.round(EN * YDP); canvas.height = Math.round(BOY * YDP); } else canvas.width = canvas.height = Math.round(D * dpr);
    boyutla(canvas.clientWidth || (mobil ? 104 : D)); on = tuval();
    if (ad === 'yol') {
      duzlem ??= document.createElement('canvas'); duzlem.width = Math.round(DW * YDP); duzlem.height = Math.round(DH * YDP);
      dilimler = []; const N = Math.round(ACIK * YDP), k = duzlem.width / DW; // iki ekran pikseli = bir dilim: [kaynak x, y, en, boy, ekrandaki y]
      for (let y = 0; y < N; y += 2) { const d0 = duzlemD(y / YDP), d1 = duzlemD((y + 2) / YDP), en = EN / duzlemS((d0 + d1) / 2); dilimler.push([(DW / 2 - en / 2) * k, (d0 + DUST) * k, en * k, (d1 - d0) * k, y]); }
    }
    if (ad === 'sade') { erime = m.createRadialGradient(R, R, R * 0.6, R, R, R); erime.addColorStop(0, '#000'); erime.addColorStop(1, 'rgba(0,0,0,0)'); }
  }
  bicimKur(mobil ? 'yuvarlak' : 'daire');
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver((L) => boyutla(L[0].contentRect.width)).observe(canvas);
  temaDinle(() => { surum = ''; simgeKasa.clear(); });
  const kova = new Map(), koyKova = new Map(); let koySay = 0;
  const kovala = (K, p, x, z) => { const a = Math.floor(x / BH) * 65536 + Math.floor(z / BH); let L = K.get(a); if (!L) K.set(a, (L = [])); L.push(p); };
  for (const b of sehir.binalar) if (b.p.length > 5) kovala(kova, b.p, b.p[0], b.p[1]);
  let yaya = null;
  // Bir kareyi g'ye çizer; her yield'de durabilir (dilimli çizim). U ve tema baştan alınır: ortasında değişirse kare zaten yeniden istenir.
  function* kareAdim(g, x, z, T) {
    const x0 = x - B.kare / 2, z0 = z - B.kare / 2, x1 = x0 + B.kare, z1 = z0 + B.kare, W = g.canvas.width, px1 = (U * Q) / B.orta, cevir = (a, b) => [(a - x0) * Q, (b - z0) * Q]; // px1: orta uzaklıkta ekranın 1 pikseli
    g.fillStyle = T.bos; g.fillRect(0, 0, W, W);
    kentCiz(g, cevir, 1 / Q, sehir, T); if (T.tonAlfa) mahalleCiz(g, cevir, sehir, T, { cizgi: 1.4 * dpr });
    yield;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = T.su;
    for (const d of sehir.dereler) { g.lineWidth = Math.max(2.2 * px1, d.g * Q); g.beginPath(); const p = d.p; let cizili = false; for (let i = 2; i < p.length; i += 2) { if (Math.max(p[i], p[i - 2]) < x0 || Math.min(p[i], p[i - 2]) > x1 || Math.max(p[i + 1], p[i - 1]) < z0 || Math.min(p[i + 1], p[i - 1]) > z1) { cizili = false; continue; } if (!cizili) g.moveTo((p[i - 2] - x0) * Q, (p[i - 1] - z0) * Q); g.lineTo((p[i] - x0) * Q, (p[i + 1] - z0) * Q); cizili = true; } g.stroke(); }
    yield;
    // binalar: kasaba ve (yüklendiyse) köyler; kova başına tek yol (path). Köy binası [[x, z], …] biçiminde, kopyası tutulmaz
    if ((ctx.koyler?.koyler?.length ?? 0) !== koySay) { koySay = ctx.koyler.koyler.length; koyKova.clear(); for (const k of ctx.koyler.koyler) for (const b of k.binalar) kovala(koyKova, b.p, b.p[0][0], b.p[0][1]); yield; }
    g.fillStyle = T.bina; g.strokeStyle = T.binaKenar; g.lineWidth = 0.8 * dpr;
    for (let a = Math.floor(x0 / BH) - 1; a <= Math.floor(x1 / BH); a++) for (let b = Math.floor(z0 / BH) - 1; b <= Math.floor(z1 / BH); b++) for (const K of [kova, koyKova]) {
      const L = K.get(a * 65536 + b); if (!L) continue;
      g.beginPath();
      for (const p of L) {
        if (typeof p[0] === 'number') for (let i = 0; i < p.length; i += 2) { const px = (p[i] - x0) * Q, py = (p[i + 1] - z0) * Q; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
        else for (let i = 0; i < p.length; i++) { const px = (p[i][0] - x0) * Q, py = (p[i][1] - z0) * Q; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
        g.closePath();
      }
      g.fill(); if (!mobil) g.stroke(); // telefonda bina çizgisi yolla karışır, yalnız dolgu
      yield;
    }
    // yollar: önce kenar, sonra dolgu; önemliler üstte (yol ağı yaya caddesini içermez, o sehir.yollar'dan)
    yaya ??= sehir.yollar.filter((y) => y.s === 'yaya').map((y) => { const n = []; for (let i = 0; i < y.p.length; i += 2) n.push([y.p[i], y.p[i + 1]]); return { n, tur: 'yaya', g: y.g }; });
    const S = new Map(); let say = 0; // çizgi biçimi (renk, kalınlık) → yollar: aynı biçim tek çizimde
    for (const L of [yaya, ctx.yolAgi?.yollar ?? []]) for (const y of L) {
      if (++say % 500 === 0) yield;
      const k = yolKutusu(y); if (k[2] < x0 - 20 || k[0] > x1 + 20 || k[3] < z0 - 20 || k[1] > z1 + 20) continue;
      const tur = y.tur === 'yaya' ? 'yaya' : y.yuzey === 'toprak' || y.yuzey === 'stabilize' ? y.yuzey : y.tur, w = Math.round(Math.max((EN_AZ[tur] ?? 2.2) * B.kalin * px1, yolGen(y) * Q * 1.15) * 2) / 2, a = `${tur}|${w}`;
      let q = S.get(a); if (!q) S.set(a, (q = { w, renk: yolRenk(T, y), sira: SIRA[y.tur] ?? (tur === 'toprak' || tur === 'stabilize' ? 0 : 1), L: [] })); q.L.push(y);
    }
    const cizilecek = [...S.values()].sort((a, b) => a.sira - b.sira || a.w - b.w);
    for (const dolgu of [0, 1]) for (const q of cizilecek) {
      g.strokeStyle = q.renk[dolgu ? 0 : 1]; g.lineWidth = dolgu ? q.w : q.w + 1.5 * px1;
      for (let i = 0; i < q.L.length; i += 40) {
        g.beginPath();
        for (const { n } of q.L.slice(i, i + 40)) { let cizili = false; for (let j = 1; j < n.length; j++) { // karenin dışındaki parçalar atlanır (km'lerce köy yolu)
          const [ax, az] = n[j - 1], [bx, bz] = n[j]; if ((ax < x0 - 20 && bx < x0 - 20) || (ax > x1 + 20 && bx > x1 + 20) || (az < z0 - 20 && bz < z0 - 20) || (az > z1 + 20 && bz > z1 + 20)) { cizili = false; continue; }
          if (!cizili) g.moveTo((ax - x0) * Q, (az - z0) * Q); g.lineTo((bx - x0) * Q, (bz - z0) * Q); cizili = true;
        } }
        g.stroke(); yield;
      }
    }
  }
  const renkler = () => (mobil ? NAVI : tema());
  function kareCiz(x, z) { is = null; const a = kareAdim(on.getContext('2d'), x, z, renkler()); while (!a.next().done); kx = x; kz = z; } // bütünü birden (bilgisayarda ilk kare, ışınlanma; deneme)
  function kareIste(x, z) { arka ??= tuval(); is = { x, z, surum, a: kareAdim(arka.getContext('2d'), x, z, renkler()) }; }
  function kareIlerle(butce) { // hazırlanan kareyi sürdür; bitince görünen kareyle yer değiştirir
    const t = performance.now(); let bitti = false;
    do bitti = is.a.next().done; while (!bitti && performance.now() - t < butce);
    if (bitti) { [on, arka] = [arka, on]; kx = is.x; kz = is.z; is = null; }
  }

  // ---- simgeler: çevredeki yerler (4 sn'de bir ya da 80 m gidince yenilenir); çizimleri saklanan küçük tuvalden ----
  let simgeCiz = null, sabit = null, yakin = [], yakinX = NaN, yakinZ = NaN, yakinT = 0;
  import('./harita-simge.js').then((q) => { simgeCiz = q.simgeCiz; simgeKasa.clear(); }).catch(() => {}); // dosya yoksa renkli nokta
  const sabitler = () => { // oyunun kendi yerleri ve haritadaki benzinlikler
    sabit = [...yerler.filter((y) => y.tur === 'hizmet:fuel').map((y) => ({ x: y.x, z: y.z, tur: 'benzin' })), ...ILCE_KAPI_DURAK.map((k) => ({ x: k.x, z: k.z, tur: 'kapi' }))];
    const ekle = (tur, p) => { if (p && Math.abs(p.x) < 5e5 && !sabit.some((q) => q.tur === tur && Math.hypot(q.x - p.x, q.z - p.z) < 60)) { sabit.push({ x: p.x, z: p.z, tur }); yakinT = 0; } };
    import('./galeri.js').then((q) => { ekle('galeri', q.GALERI); ekle('taksi', q.TAKSI_DURAGI); }).catch(() => {});
    import('./hayat.js').then((q) => ekle('benzin', q.AKARYAKIT_YER)).catch(() => {});
  };
  function yakinTara(k, simdi) {
    if (simdi - yakinT < 4000 && Math.hypot(k.x - yakinX, k.z - yakinZ) < 80) return;
    if (!sabit) sabitler();
    yakinT = simdi; yakinX = k.x; yakinZ = k.z; yakin = [];
    const ekle = (x, z, tur) => { if (Math.abs(x - k.x) < 380 && Math.abs(z - k.z) < 380 && !yakin.some((q) => q.tur === tur && Math.hypot(q.x - x, q.z - z) < 40)) yakin.push({ x, z, tur }); };
    const md = ctx.sofor?.durak?.(); if (md) ekle(md.x, md.z, 'minibus');
    for (const q of sabit) ekle(q.x, q.z, q.tur);
    for (const n of ctx.isNoktalari?.noktalar?.() ?? []) ekle(n.x, n.z, n.id === 'kasaba:taksi' ? 'taksi' : n.id === 'kasaba:minibus' ? 'minibus' : 'is');
  }
  function simge(tur, boy) {
    let c = simgeKasa.get(tur); if (c) return c;
    const s = Math.ceil(boy * 1.7 * dpr); c = document.createElement('canvas'); c.width = c.height = s; c.birim = s / dpr;
    const h = c.getContext('2d'); h.scale(dpr, dpr);
    if (simgeCiz) simgeCiz(h, tur, c.birim / 2, c.birim / 2, { boy });
    else { h.fillStyle = SIMGE_YEDEK[tur] ?? '#8a95a2'; h.strokeStyle = '#fff'; h.lineWidth = boy * 0.12; h.beginPath(); h.arc(c.birim / 2, c.birim / 2, boy * 0.32, 0, 6.2832); h.fill(); h.stroke(); }
    simgeKasa.set(tur, c); return c;
  }

  // etkin işin rotası (turuncu) ve yol tarifi: g'nin orijini oyuncu, birim O (birim/m); görünmeyen parçalar atlanır. e: çizginin eni (4 → bilgisayardaki kalınlık)
  function rotaCiz(g, k, rota, O, G, e) {
    if (rota?.length > 1) {
      let cizili = false; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      for (let i = 1; i < rota.length; i++) {
        const ax = rota[i - 1][0] - k.x, az = rota[i - 1][1] - k.z, bx = rota[i][0] - k.x, bz = rota[i][1] - k.z;
        if ((ax < -G && bx < -G) || (ax > G && bx > G) || (az < -G && bz < -G) || (az > G && bz > G)) { cizili = false; continue; }
        if (!cizili) g.moveTo(ax * O, az * O); g.lineTo(bx * O, bz * O); cizili = true;
      }
      g.strokeStyle = temaRenk('--rotaKenar', 'rgba(8,30,44,0.85)'); g.lineWidth = 1.65 * e; g.stroke(); g.strokeStyle = temaRenk('--isRota', '#ff8a1f'); g.lineWidth = e; g.stroke();
    }
    ctx.nav?.miniCiz(g, { x0: k.x, z0: k.z, menzil: G * 2.7 }, O, 4 / e);
  }
  // hedef işareti: içerideyse nokta, dışarıdaysa kenarda, ucu hedefe (ux, uy) bakan damla
  function isaretCiz(i, X, Y, dis, ux, uy) {
    const r = (i.r ?? 5.5) * U * (i.kenarda ? 1.05 : 0.9); m.fillStyle = i.renk; m.strokeStyle = '#fff'; m.lineWidth = 1.6 * U; m.beginPath();
    if (dis) { m.moveTo(X + ux * r * 1.75, Y + uy * r * 1.75); m.arc(X, Y, r * 0.92, Math.atan2(uy, ux) + 0.95, Math.atan2(uy, ux) - 0.95 + 6.2832); m.closePath(); m.stroke(); m.fill(); }
    else { m.arc(X, Y, r, 0, 6.2832); m.fill(); m.stroke(); if (i.kenarda) { m.fillStyle = '#fff'; m.beginPath(); m.arc(X, Y, r * 0.36, 0, 6.2832); m.fill(); } }
  }
  function oyuncuOku(X, Y, b, aci, T) {
    m.save(); m.translate(X, Y); if (aci) m.rotate(aci); m.scale(b, b); m.lineJoin = 'round'; m.beginPath(); m.moveTo(0, -11); m.lineTo(7.5, 8); m.lineTo(0, 4); m.lineTo(-7.5, 8); m.closePath();
    m.fillStyle = T.vurgu; if (mobil) { m.strokeStyle = 'rgba(0,0,0,0.6)'; m.lineWidth = 3.4; m.stroke(); m.fill(); } else { m.strokeStyle = '#fff'; m.lineWidth = 2.2; m.fill(); m.stroke(); }
    m.restore();
  }
  // çevredeki yerler: yazısız simge; üst üste binen ikincisi çizilmez. yer(dx, dz) → ekrandaki [x, y] ya da null (görünmüyor)
  function yakinCiz(k, boy, yer) {
    let konan = 0;
    for (const q of yakin) {
      q.px = NaN; const p = yer(q.x - k.x, q.z - k.z); if (!p) continue;
      let dolu = false; for (const e of yakin) { if (e === q) break; if (Math.abs(e.px - p[0]) < boy * 0.8 && Math.abs(e.py - p[1]) < boy * 0.8) { dolu = true; break; } } if (dolu) continue;
      q.px = p[0]; q.py = p[1]; const t = simge(q.tur, boy); m.drawImage(t, p[0] - t.birim / 2, p[1] - t.birim / 2, t.birim, t.birim); if (++konan >= 8) break;
    }
  }

  // k: { x, z, yon, hiz }; isaretler: [{ x, z, renk, r, kenarda, tur }] (kenarda: görünmüyorsa çerçevede yön ucuyla gösterilir; tur: harita-simge.js simgesi)
  function ciz(k, { kuzey = false, rota = null, isaretler = [] } = {}) {
    if (mobil) { const b = EKRAN_BICIM[kokEl.dataset.ekran] ?? 'yuvarlak'; if (b !== bicim) bicimKur(b); if (!B) return; }
    const T = renkler(), simdi = performance.now(), dt = Math.min(0.25, Math.max(0, (simdi - sonT) / 1000)), yolMu = bicim === 'yol', hiz = k.hiz ?? 0; sonT = simdi;
    // uzaklık: hızlanınca ~2 sn'de açılır, yavaşlayınca daha ağır kapanır (kavşakta gidip gelmesin)
    const h = Math.min(1, Math.max(0, (hiz - 2) / (HIZ_UZAK - 2))), ist = B.yakin + (B.uzak - B.yakin) * h;
    yaricap += (ist - yaricap) * Math.min(1, dt * (ist > yaricap ? 0.9 : 0.45));
    // karenin örtmesi gereken yer: oyuncunun çevresi; öne yatık haritada merkezi onun önünde
    const sn = Math.sin(k.yon), cs = Math.cos(k.yon), ileri = yolMu ? yaricap * 0.47 : 0, gerek = yolMu ? yaricap * 1.17 : yaricap, gx = k.x + sn * ileri, gz = k.z + cs * ileri;
    // saklanan kare: gerekirse yenisini hazırla (gidilen yöne kaydırılmış), kenara varmadan bitir
    const s = `${mobil ? 'navi' : temaAdi()}|${ctx.yolAgi?.surum ?? 0}|${ctx.koyler?.koyler?.length ?? 0}|${U.toFixed(2)}`, pay = B.kare / 2 - gerek - Math.max(Math.abs(gx - kx), Math.abs(gz - kz)); // pay: görüntünün karenin kenarına uzaklığı (m)
    if (!(pay > -B.kare / 3)) { // ilk kare, ışınlanma, telefonda biçim değişimi
      if (!mobil) { surum = s; kareCiz(gx, gz); }
      else { if (!is || is.surum !== s || Math.hypot(is.x - gx, is.z - gz) > 150) { surum = s; kareIste(gx, gz); } kareIlerle(12); } // telefonda bir kareyi bekletmez: yarım saniyede dolar
    } else {
      const eski = s !== surum || (is && is.surum !== s); if (eski) surum = s;
      if (eski || (!is && pay < Math.max(14, hiz * 1.1))) { const on2 = Math.max(0, Math.min(B.kare / 2 - gerek - 15, hiz * 5, 110)); kareIste(gx + sn * on2, gz + cs * on2); }
      if (is) kareIlerle(pay < 0 ? 12 : mobil ? 2.5 : 3);
    }
    yakinTara(k, simdi);
    const a = kuzey && !yolMu ? 0 : k.yon - Math.PI, c = Math.cos(a), n = Math.sin(a);
    if (yolMu) { yolCiz(k, T, a, c, n, rota, isaretler); return; }
    const O = R / yaricap; // birim/m
    m.setTransform(dpr, 0, 0, dpr, 0, 0); m.fillStyle = T.bos; m.fillRect(0, 0, D, D); // köşeleri sayfa biçimi (border-radius) keser
    m.save(); m.translate(R, R); m.rotate(a);
    m.imageSmoothingEnabled = true; if (kx === kx) m.drawImage(on, (kx - B.kare / 2 - k.x) * O, (kz - B.kare / 2 - k.z) * O, B.kare * O, B.kare * O);
    rotaCiz(m, k, rota, O, yaricap * 1.5, (mobil ? 5 : 4) * U);
    m.restore();
    if (bicim === 'sade') { m.globalCompositeOperation = 'destination-in'; m.fillStyle = erime; m.fillRect(0, 0, D, D); m.globalCompositeOperation = 'source-over'; }
    const boy = 16 * U, KR = R - 9 * U; // KR: kenardaki işaretlerin durduğu halka
    yakinCiz(k, boy, (x, z) => { const px = (x * c - z * n) * O, py = (x * n + z * c) * O; return px * px + py * py > (R - boy * 0.6) ** 2 ? null : [R + px, R + py]; });
    for (const i of isaretler) {
      const dx = (i.x - k.x) * O, dz = (i.z - k.z) * O, px = dx * c - dz * n, py = dx * n + dz * c, L = Math.hypot(px, py), dis = L > KR; if (dis && !i.kenarda) continue;
      if (dis) isaretCiz(i, R + (px * KR) / L, R + (py * KR) / L, true, px / L, py / L); else isaretCiz(i, R + px, R + py, false);
    }
    const N0 = Math.min(1.35, U); oyuncuOku(R, R, N0, kuzey ? Math.PI - k.yon : 0, T);
    if (mobil) return;
    const N = 7.4 * N0, X = R + n * (R - N - 1), Z = R - c * (R - N - 1); // kuzey işareti
    m.fillStyle = temaRenk('--kotu', '#e5383b'); m.beginPath(); m.arc(X, Z, N, 0, 6.2832); m.fill(); m.fillStyle = '#fff'; m.font = `700 ${10.5 * N0}px "Barlow SC", system-ui, sans-serif`; m.textAlign = 'center'; m.fillText('K', X, Z + 3.8 * N0); m.textAlign = 'left';
  }

  // ---- öne yatık harita: kare ve rota yer düzlemine çizilir, oradan satır satır yatırılarak ekrana aktarılır; simgeler dik durur ----
  function yolCiz(k, T, a, c, n, rota, isaretler) {
    const O = (DUST + OD) / yaricap, g = duzlem.getContext('2d'), dk = duzlem.width / DW; // O: düzlemde CSS pikseli / m
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = T.bos; g.fillRect(0, 0, duzlem.width, duzlem.height);
    g.setTransform(dk, 0, 0, dk, (DW / 2) * dk, (DUST + OD) * dk); g.rotate(a); g.imageSmoothingEnabled = true;
    if (kx === kx) g.drawImage(on, (kx - B.kare / 2 - k.x) * O, (kz - B.kare / 2 - k.z) * O, B.kare * O, B.kare * O);
    rotaCiz(g, k, rota, O, yaricap * 1.7, 7.5);
    m.setTransform(1, 0, 0, 1, 0, 0); m.imageSmoothingEnabled = true;
    for (const d of dilimler) m.drawImage(duzlem, d[0], d[1], d[2], d[3], 0, d[4], canvas.width, 2);
    m.setTransform(YDP, 0, 0, YDP, 0, 0); m.save(); m.beginPath(); m.rect(0, 0, EN, ACIK); m.clip();
    const yer = (x, z) => { // dünyada oyuncuya göre (m) → kutuda [x, y]. Arkadaki uzak nokta aynı doğrultuda yaklaştırılır (bakış noktasının arkasına düşmesin)
      let px = (x * c - z * n) * O, d = OD + (x * n + z * c) * O; if (d > 90) { px *= (90 - OD) / (d - OD); d = 90; }
      const s = duzlemS(d); return [OX + px * s, ACIK / 2 + (QQ + d * KC) * s];
    };
    yakinCiz(k, 16, (x, z) => { const p = yer(x, z); return p[0] < 6 || p[0] > EN - 6 || p[1] < 6 || p[1] > ACIK - 6 || Math.hypot(p[0] - OX, p[1] - OY) < 15 ? null : p; });
    for (const i of isaretler) {
      const p = yer(i.x - k.x, i.z - k.z), KK = 10, dis = p[0] < KK || p[0] > EN - KK || p[1] < KK || p[1] > ACIK - KK; if (dis && !i.kenarda) continue;
      if (!dis) { isaretCiz(i, p[0], p[1], false); continue; }
      const ux = p[0] - OX, uy = p[1] - OY, t = Math.min(ux ? ((ux > 0 ? EN - KK : KK) - OX) / ux : Infinity, uy ? ((uy > 0 ? ACIK - KK : KK) - OY) / uy : Infinity), L = Math.hypot(ux, uy) || 1; // oyuncudan hedefe giden doğrunun kutunun kenarını kestiği yer
      isaretCiz(i, OX + ux * t, OY + uy * t, true, ux / L, uy / L);
    }
    oyuncuOku(OX, OY, 1, 0, T); m.restore();
    // altta cadde (yoksa mahalle) adı ve saat: yalnız değişince
    const ad = ctx.yerAdi?.cadde?.() || ctx.yerAdi?.ad?.() || '', saat = document.getElementById('saatGosterge')?.textContent ?? '', yazi = `${ad}|${saat}`;
    if (yazi === seritYazi) return; seritYazi = yazi;
    m.fillStyle = '#12151a'; m.fillRect(0, ACIK, EN, SERIT); m.font = '600 13px "Barlow SC", system-ui, sans-serif'; m.textBaseline = 'middle';
    m.fillStyle = '#a9b0b8'; m.textAlign = 'right'; m.fillText(saat, EN - 9, ACIK + SERIT / 2 + 1);
    let y = ad; while (y.length > 3 && m.measureText(y).width > 144) y = y.slice(0, y.length - (y === ad ? 1 : 2)).trimEnd() + '…';
    m.fillStyle = '#fff'; m.textAlign = 'left'; m.fillText(y, 9, ACIK + SERIT / 2 + 1); m.textBaseline = 'alphabetic';
  }
  return (window.__miniHarita = { ciz, kareCiz, get yaricap() { return yaricap; }, get hazirlaniyor() { return !!is; }, get bicim() { return bicim; } }); // deneme: kareCiz süresi, uzaklık
}

// Küçük haritaya dokunma: kısa dokunuş → dokun() (büyük harita), 0,5 sn basılı tutma → tut() (kuzey / araç yönü; öne yatık haritada yok). Parmak kayarsa ikisi de olmaz.
export function miniDokunKur(canvas, { dokun, tut }) {
  let zaman = 0, x = 0, y = 0, basili = false; const birak = () => { clearTimeout(zaman); basili = false; };
  Object.assign(canvas.style, { cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; basili = true; x = e.clientX; y = e.clientY; clearTimeout(zaman); zaman = setTimeout(() => { if (basili && document.documentElement.dataset.ekran !== 'araba') { basili = false; tut(); } }, 500); });
  canvas.addEventListener('pointermove', (e) => { if (basili && Math.hypot(e.clientX - x, e.clientY - y) > 14) birak(); });
  canvas.addEventListener('pointerup', () => { const kisa = basili; birak(); if (kisa) dokun(); });
  canvas.addEventListener('pointercancel', birak); canvas.addEventListener('pointerleave', birak);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---- ekrandaki yer adı ----
export function yerAdiKur(ctx, { sehir }) {
  const stil = document.createElement('style');
  // Yazı haritanın üstüne binmez: bilgisayarda sağ üstteki düğmelerin (#sagDugmeler; sonradan eklenenlerin de) altında, telefonda dairenin hemen altında tek satır.
  stil.textContent = `
  #yerAdi{flex:1 0 100%;order:99;margin-top:2px;pointer-events:none;display:flex;justify-content:center}
  #yerAdi>span{max-width:164px;box-sizing:border-box;padding:3px 10px 4px;border-radius:var(--kose);background:var(--cam);color:var(--fg);font:700 13px/1.2 var(--yazi);text-align:center;text-shadow:var(--golge)}
  #yerAdi>span:empty{display:none}
  #yerAdi small{display:block;font:600 11.5px/1.25 var(--yazi);color:var(--alt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #yerGiris{position:fixed;left:50%;top:22%;transform:translate(-50%,-8px);z-index:5;pointer-events:none;text-align:center;opacity:0;transition:opacity .5s,transform .5s;color:var(--fg);text-shadow:var(--golge);white-space:nowrap}
  #yerGiris.acik{opacity:1;transform:translate(-50%,0)}
  #yerGiris b{display:block;font:700 clamp(24px,4.2vw,42px)/1.05 var(--yaziDar);letter-spacing:.03em}
  #yerGiris small{font:600 clamp(12px,1.5vw,15px)/1.4 var(--yazi);letter-spacing:.22em;color:var(--alt)}
  html.dok-acik #yerAdi{position:fixed;margin:0;top:calc(113px + env(safe-area-inset-top,0px));right:calc(2px + env(safe-area-inset-right,0px));width:116px}
  html.dok-acik #yerAdi>span{max-width:116px;padding:0;background:none;font:600 13px/14px var(--yazi);white-space:nowrap;overflow:hidden;text-overflow:ellipsis} html.dok-acik #yerAdi small{display:none}
  html.dok-surus #yerAdi{display:none}
  html.dok-acik #yerGiris{top:27%}
  html.menu-acik #yerAdi,html.menu-acik #yerGiris,html[data-kip="santiye"] #yerGiris,html.foto-mod #yerAdi,html.foto-mod #yerGiris,html.foto #yerAdi,html.foto #yerGiris,.konusma-acik #yerAdi,.konusma-acik #yerGiris{display:none!important}`;
  document.head.appendChild(stil);
  const kutu = document.createElement('div'); kutu.id = 'yerAdi'; const ic = document.createElement('span'); kutu.appendChild(ic);
  const giris = document.createElement('div'); giris.id = 'yerGiris'; const bas = document.createElement('b'), alt = document.createElement('small'); giris.append(alt, bas);
  (document.getElementById('sagDugmeler') ?? document.body).append(kutu); document.body.append(giris);
  let sonAd = null, sonCadde = null, aday = null, adaySay = 0, zaman = 0, kapa = 0;
  let mahalle = null;
  function yer(x, z) {
    const m = mahalle = mahalleSurdur(sehir, x, z, mahalle); if (m) return { ad: m.tam, ust: ILCE_AD.toLocaleUpperCase('tr') };
    let en = null, d = 1; for (const k of ctx.koyler?.liste ?? []) { const n = k.binalar?.length ?? +k.binalar ?? 0, q = Math.hypot(k.x - x, k.z - z) / (700 + Math.min(500, (n || 0) * 0.6)); if (q < d) { d = q; en = k; } } // büyük köyün (800 ev) kenarı ortasından 1 km uzakta
    return en ? { ad: en.ad, ust: en.tur === 'village' ? 'KÖY' : 'MEZRA' } : { ad: '', ust: '' };
  }
  function cadde(x, z) { // adı olan en yakın yol (18 m)
    let ad = '', d = 18;
    for (const y of ctx.yolAgi?.yollar ?? []) { if (!y.ad) continue; const k = yolKutusu(y); if (x < k[0] - d || x > k[2] + d || z < k[1] - d || z > k[3] + d) continue; for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], ex = y.n[i][0] - ax, ez = y.n[i][1] - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)), q = Math.hypot(ax + ex * t - x, az + ez * t - z); if (q < d) { d = q; ad = y.ad; } } }
    return ad;
  }
  function guncelle(k, simdi = performance.now()) { // saniyede iki kez yeter
    if (simdi - zaman < 500) return; zaman = simdi;
    const y = yer(k.x, k.z), c = cadde(k.x, k.z);
    if (y.ad !== aday) { aday = y.ad; adaySay = 0; } else adaySay++;
    if (y.ad !== sonAd && adaySay >= 1) { // sınırda ileri geri titremesin: iki ölçüm üst üste
      sonAd = y.ad; sonCadde = null;
      if (y.ad) { alt.textContent = y.ust; bas.textContent = y.ad; const u = document.getElementById('ustOrta')?.getBoundingClientRect().bottom ?? 0; giris.style.top = u > innerHeight * 0.2 ? `${Math.round(u + 14)}px` : ''; /* üstteki iş kartının ve bildirimin altında */ giris.classList.add('acik'); clearTimeout(kapa); kapa = setTimeout(() => giris.classList.remove('acik'), 3600); }
    }
    if (c !== sonCadde) { sonCadde = c; ic.textContent = (sonAd ?? '').replace(/ Mahallesi$/, ' Mah.'); if (c && sonAd) { const s = document.createElement('small'); s.textContent = c; ic.appendChild(s); } }
  }
  return { guncelle, ad: () => sonAd, cadde: () => sonCadde };
}
