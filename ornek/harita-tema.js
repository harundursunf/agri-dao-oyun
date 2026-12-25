// Harita teması ve küçük harita. Büyük harita (harita.js) ile sağ üstteki küçük harita aynı renkleri, aynı yol ve bina çizimini kullanır.
//   TEMALAR: 'gunduz' (açık, canlı) ve 'gece' (koyu); seçim kayıtlı (agrida_harita_tema), haritadaki ☾/☀ düğmesi değiştirir.
//   mahalleBul(x, z): sınırlar veri/mahalle/sinirlar.json (sehir.mahalleSinirlari). İshakpaşa'nın iki farklı sınırı var; resmî adresteki
//     kullanılır (Google'ınki Yeni Mahalle ve Hürriyet'in üstüne biniyor).
//   miniHaritaKur: oyuncunun çevresindeki 720 m'lik kare saklanır; araç karenin kenarına yaklaşınca yenisi arka tuvalde dilim dilim çizilip
//     yer değiştirir (takılma yok). Hızla giderken uzaklaşır, dururken yaklaşır. Yol, simge ve yazı kalınlığı ekrandaki gerçek boyuta göre
//     (telefonda daire 164 yerine 104 piksel: çizgiler ona göre kalınlaşır). Yakındaki akaryakıt, galeri, taksi, minibüs ve iş yerleri simgeyle.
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
const YAKIN = [135, 116], UZAK = [265, 235], HIZ_UZAK = 25; // görünen yarıçap (m) [bilgisayar, telefon]: dururken, hızlıyken (m/sn)
const EN_AZ = { ana: 4.6, ara: 3.5, yaya: 1.7, sokak: 2.4, tas: 2.2, servis: 1.6, stabilize: 2.1, toprak: 1.8 }; // yolun ekrandaki en az kalınlığı (piksel)
const SIRA = { ana: 3, ara: 2, yaya: 2 };
const SIMGE_YEDEK = { benzin: '#e5484d', galeri: '#5b8def', taksi: '#f5b041', minibus: '#3fa7a0', is: '#8a63d2', kapi: '#4a7f3f' }; // harita-simge.js yüklenemezse nokta rengi
export function miniHaritaKur(ctx, { canvas, sehir, mobil = false, yerler = [] }) {
  const dpr = Math.min(mobil ? 1.5 : 2, Math.max(1, window.devicePixelRatio || 1)), Q = ORTA * 1.2 * dpr, mi = mobil ? 1 : 0; // Q: karede piksel/m
  canvas.width = canvas.height = Math.round(D * dpr);
  const m = canvas.getContext('2d'), tuval = () => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(KARE * Q); return c; };
  let on = tuval(), arka = null; // görünen kare, hazırlanan kare
  let kx = NaN, kz = NaN, surum = '', is = null, yaricap = YAKIN[mi], sonT = 0;
  // U: ekrandaki 1 pikselin birim karşılığı (telefonda 164 / 104). Tuvalin sayfadaki boyutu değişince yenilenir; her karede ölçülmez.
  let U = 1;
  const boyutla = (w) => { const v = w > 20 ? Math.min(2, Math.max(1, D / w)) : U; if (Math.abs(v - U) > 0.02) { U = v; surum = ''; simgeKasa.clear(); } };
  const simgeKasa = new Map();
  boyutla(canvas.clientWidth || (mobil ? 104 : D));
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver((L) => boyutla(L[0].contentRect.width)).observe(canvas);
  temaDinle(() => { surum = ''; simgeKasa.clear(); });
  const kova = new Map(), koyKova = new Map(); let koySay = 0;
  const kovala = (K, p, x, z) => { const a = Math.floor(x / BH) * 65536 + Math.floor(z / BH); let L = K.get(a); if (!L) K.set(a, (L = [])); L.push(p); };
  for (const b of sehir.binalar) if (b.p.length > 5) kovala(kova, b.p, b.p[0], b.p[1]);
  let yaya = null;
  // Bir kareyi g'ye çizer; her yield'de durabilir (dilimli çizim). U ve tema baştan alınır: ortasında değişirse kare zaten yeniden istenir.
  function* kareAdim(g, x, z, T) {
    const x0 = x - KARE / 2, z0 = z - KARE / 2, x1 = x0 + KARE, z1 = z0 + KARE, W = g.canvas.width, px1 = U * dpr * 1.2, cevir = (a, b) => [(a - x0) * Q, (b - z0) * Q]; // px1: orta uzaklıkta ekranın 1 pikseli
    g.fillStyle = T.bos; g.fillRect(0, 0, W, W);
    kentCiz(g, cevir, 1 / Q, sehir, T); mahalleCiz(g, cevir, sehir, T, { cizgi: mobil ? 0 : 1.4 * dpr });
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
      const tur = y.tur === 'yaya' ? 'yaya' : y.yuzey === 'toprak' || y.yuzey === 'stabilize' ? y.yuzey : y.tur, w = Math.round(Math.max((EN_AZ[tur] ?? 2.2) * px1, yolGen(y) * Q * 1.15) * 2) / 2, a = `${tur}|${w}`;
      let q = S.get(a); if (!q) S.set(a, (q = { w, renk: yolRenk(T, y), sira: SIRA[y.tur] ?? (tur === 'toprak' || tur === 'stabilize' ? 0 : 1), L: [] })); q.L.push(y);
    }
    const B = [...S.values()].sort((a, b) => a.sira - b.sira || a.w - b.w);
    for (const dolgu of [0, 1]) for (const q of B) {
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
  function kareCiz(x, z) { is = null; const a = kareAdim(on.getContext('2d'), x, z, tema()); while (!a.next().done); kx = x; kz = z; } // bütünü birden (ilk kare, ışınlanma, deneme)
  function kareIste(x, z) { arka ??= tuval(); is = { x, z, surum, a: kareAdim(arka.getContext('2d'), x, z, tema()) }; }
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

  // k: { x, z, yon, hiz }; isaretler: [{ x, z, renk, r, kenarda, tur }] (kenarda: daire dışındaysa çerçevede yön ucuyla gösterilir; tur: harita-simge.js simgesi)
  function ciz(k, { kuzey = false, rota = null, isaretler = [] } = {}) {
    const T = tema(), simdi = performance.now(), dt = Math.min(0.25, Math.max(0, (simdi - sonT) / 1000)); sonT = simdi;
    // uzaklık: hızlanınca ~2 sn'de açılır, yavaşlayınca daha ağır kapanır (kavşakta gidip gelmesin)
    const h = Math.min(1, Math.max(0, ((k.hiz ?? 0) - 2) / (HIZ_UZAK - 2))), ist = YAKIN[mi] + (UZAK[mi] - YAKIN[mi]) * h;
    yaricap += (ist - yaricap) * Math.min(1, dt * (ist > yaricap ? 0.9 : 0.45));
    const O = R / yaricap; // birim/m
    // saklanan kare: gerekirse yenisini hazırla (gidilen yöne kaydırılmış), kenara varmadan bitir
    const s = `${temaAdi()}|${ctx.yolAgi?.surum ?? 0}|${ctx.koyler?.koyler?.length ?? 0}|${U.toFixed(2)}`, pay = KARE / 2 - yaricap - Math.max(Math.abs(k.x - kx), Math.abs(k.z - kz)); // pay: görüntünün karenin kenarına uzaklığı (m)
    if (!(pay > -KARE / 3)) { surum = s; kareCiz(k.x, k.z); } // ilk kare ya da ışınlanma
    else {
      const eski = s !== surum || (is && is.surum !== s); if (eski) surum = s;
      if (eski || (!is && pay < Math.max(14, (k.hiz ?? 0) * 1.1))) { const on2 = Math.min(KARE / 2 - yaricap - 15, (k.hiz ?? 0) * 5, 110); kareIste(k.x + Math.sin(k.yon) * on2, k.z + Math.cos(k.yon) * on2); }
      if (is) kareIlerle(pay < 0 ? 12 : mobil ? 2.5 : 3);
    }
    yakinTara(k, simdi);
    const a = kuzey ? 0 : k.yon - Math.PI, c = Math.cos(a), n = Math.sin(a);
    m.setTransform(dpr, 0, 0, dpr, 0, 0); m.fillStyle = T.bos; m.fillRect(0, 0, D, D); // köşeleri sayfa biçimi (border-radius) keser
    m.save(); m.translate(R, R); m.rotate(a);
    m.imageSmoothingEnabled = true; m.drawImage(on, (kx - KARE / 2 - k.x) * O, (kz - KARE / 2 - k.z) * O, KARE * O, KARE * O);
    if (rota?.length > 1) { // etkin işin rotası; görünmeyen parçaları atlanır
      const G = yaricap * 1.5; let cizili = false; m.lineCap = m.lineJoin = 'round'; m.beginPath();
      for (let i = 1; i < rota.length; i++) {
        const ax = rota[i - 1][0] - k.x, az = rota[i - 1][1] - k.z, bx = rota[i][0] - k.x, bz = rota[i][1] - k.z;
        if ((ax < -G && bx < -G) || (ax > G && bx > G) || (az < -G && bz < -G) || (az > G && bz > G)) { cizili = false; continue; }
        if (!cizili) m.moveTo(ax * O, az * O); m.lineTo(bx * O, bz * O); cizili = true;
      }
      m.strokeStyle = temaRenk('--rotaKenar', 'rgba(8,30,44,0.85)'); m.lineWidth = 6.6 * U; m.stroke(); m.strokeStyle = temaRenk('--isRota', '#ff8a1f'); m.lineWidth = 4 * U; m.stroke();
    }
    ctx.nav?.miniCiz(m, { x0: k.x, z0: k.z, menzil: yaricap * 4 }, O, 1 / U);
    m.restore();
    // çevredeki yerler: yazısız simge; üst üste binen ikincisi çizilmez
    const boy = 16 * U; let konan = 0;
    for (const q of yakin) {
      const dx = (q.x - k.x) * O, dz = (q.z - k.z) * O, px = dx * c - dz * n, py = dx * n + dz * c; q.px = NaN;
      if (px * px + py * py > (R - boy * 0.6) ** 2) continue;
      let dolu = false; for (const e of yakin) { if (e === q) break; if (Math.abs(e.px - px) < boy * 0.8 && Math.abs(e.py - py) < boy * 0.8) { dolu = true; break; } } if (dolu) continue;
      q.px = px; q.py = py; const t = simge(q.tur, boy); m.drawImage(t, R + px - t.birim / 2, R + py - t.birim / 2, t.birim, t.birim); if (++konan >= 8) break;
    }
    const KR = R - 9 * U; // kenardaki işaretlerin durduğu halka
    for (const i of isaretler) {
      const dx = (i.x - k.x) * O, dz = (i.z - k.z) * O; let px = dx * c - dz * n, py = dx * n + dz * c; const L = Math.hypot(px, py), dis = L > KR, r = (i.r ?? 5.5) * U * (i.kenarda ? 1.05 : 0.9);
      if (dis && !i.kenarda) continue;
      m.fillStyle = i.renk; m.strokeStyle = '#fff'; m.lineWidth = 1.6 * U;
      if (dis) { px *= KR / L; py *= KR / L; // daire dışı: çerçevede, ucu hedefe bakan damla
        const ux = px / KR, uy = py / KR, X = R + px, Y = R + py, u = r * 0.92;
        m.beginPath(); m.moveTo(X + ux * r * 1.75, Y + uy * r * 1.75); m.arc(X, Y, u, Math.atan2(uy, ux) + 0.95, Math.atan2(uy, ux) - 0.95 + 6.2832); m.closePath(); m.stroke(); m.fill();
      } else { m.beginPath(); m.arc(R + px, R + py, r, 0, 6.2832); m.fill(); m.stroke(); if (i.kenarda) { m.fillStyle = '#fff'; m.beginPath(); m.arc(R + px, R + py, r * 0.36, 0, 6.2832); m.fill(); } }
    }
    const B = Math.min(1.35, U); // oyuncu oku ve kuzey işareti
    m.save(); m.translate(R, R); if (kuzey) m.rotate(Math.PI - k.yon); m.scale(B, B);
    m.fillStyle = T.vurgu; m.strokeStyle = '#fff'; m.lineWidth = 2.2; m.lineJoin = 'round'; m.beginPath(); m.moveTo(0, -11); m.lineTo(7.5, 8); m.lineTo(0, 4); m.lineTo(-7.5, 8); m.closePath(); m.fill(); m.stroke(); m.restore();
    const N = 7.4 * B, X = R + n * (R - N - 1), Z = R - c * (R - N - 1);
    m.fillStyle = temaRenk('--kotu', '#e5383b'); m.beginPath(); m.arc(X, Z, N, 0, 6.2832); m.fill(); m.fillStyle = '#fff'; m.font = `700 ${10.5 * B}px "Barlow SC", system-ui, sans-serif`; m.textAlign = 'center'; m.fillText('K', X, Z + 3.8 * B); m.textAlign = 'left';
  }
  return (window.__miniHarita = { ciz, kareCiz, get yaricap() { return yaricap; }, get hazirlaniyor() { return !!is; } }); // deneme: kareCiz süresi, uzaklık
}

// Küçük haritaya dokunma: kısa dokunuş → dokun() (büyük harita), 0,5 sn basılı tutma → tut() (kuzey / araç yönü). Parmak kayarsa ikisi de olmaz.
export function miniDokunKur(canvas, { dokun, tut }) {
  let zaman = 0, x = 0, y = 0, basili = false; const birak = () => { clearTimeout(zaman); basili = false; };
  Object.assign(canvas.style, { cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; basili = true; x = e.clientX; y = e.clientY; clearTimeout(zaman); zaman = setTimeout(() => { if (basili) { basili = false; tut(); } }, 500); });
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
  html.dok-acik #yerAdi>span{max-width:116px;padding:0 7px;font-size:12px;line-height:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} html.dok-acik #yerAdi small{display:none}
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
