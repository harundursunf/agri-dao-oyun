// Harita teması ve küçük harita. Büyük harita (harita.js) ile sağ üstteki küçük harita aynı renkleri, aynı yol ve bina çizimini kullanır.
//   TEMALAR: 'gunduz' (açık, canlı) ve 'gece' (koyu); seçim kayıtlı (agrida_harita_tema), haritadaki ☾/☀ düğmesi değiştirir.
//   mahalleBul(x, z): sınırlar veri/mahalle/sinirlar.json (sehir.mahalleSinirlari). İshakpaşa'nın iki farklı sınırı var; resmî adresteki
//     kullanılır (Google'ınki Yeni Mahalle ve Hürriyet'in üstüne biniyor).
//   miniHaritaKur: oyuncunun çevresindeki 720 m, ekran çözünürlüğünde keskin çizilip saklanır; yalnız uzaklaşınca yeniden çizilir.
//   yerAdiKur: küçük haritanın altında bulunulan mahalle (ve adı varsa cadde); yeni mahalleye girince ekranda kısa süre büyük yazı.
// nokta çokgenin içinde mi (p: [x, z, x, z, …])
import { ILCE_AD } from './ilce.js';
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
  return (leke = { c, x0, z0, renkli: new Map() });
}
export function kentCiz(g, cevir, mpp, sehir, T) {
  if (!sehir?.binalar?.length) return;
  const L = kentLekesi(sehir); let c = L.renkli.get(T.kent);
  if (!c) { c = document.createElement('canvas'); c.width = L.c.width; c.height = L.c.height; const h = c.getContext('2d'); h.drawImage(L.c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = T.kent; h.fillRect(0, 0, c.width, c.height); L.renkli.set(T.kent, c); }
  const [px, py] = cevir(L.x0, L.z0), s = 10 / mpp;
  g.globalAlpha = 0.92; g.drawImage(c, px, py, c.width * s, c.height * s); g.globalAlpha = 1;
}
export function mahalleCiz(g, cevir, sehir, T, { cizgi = 1.4 } = {}) {
  for (const m of mahalleListesi(sehir)) {
    g.beginPath(); for (let i = 0; i < m.p.length; i += 2) { const [px, py] = cevir(m.p[i], m.p[i + 1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath();
    g.fillStyle = `hsla(${m.ton}, 75%, 55%, ${T.tonAlfa})`; g.fill();
    g.strokeStyle = `hsla(${m.ton}, 60%, ${T.koyu ? 70 : 42}%, 0.55)`; g.lineWidth = cizgi; g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
  }
}

// ---- küçük harita ----
const OLCEK = 0.46, KARE = 720, BH = 200; // piksel/m (164 birimlik daire: ±178 m); saklanan karenin kenarı (m); bina kovası (m)
export function miniHaritaKur(ctx, { canvas, sehir, mobil = false }) {
  const D = 164, R = D / 2, dpr = Math.min(mobil ? 1.5 : 2, Math.max(1, window.devicePixelRatio || 1)), Q = OLCEK * dpr;
  canvas.width = canvas.height = Math.round(D * dpr);
  const m = canvas.getContext('2d'), kare = document.createElement('canvas'); kare.width = kare.height = Math.ceil(KARE * Q);
  const g = kare.getContext('2d'); let kx = NaN, kz = NaN, surum = '';
  temaDinle(() => { surum = ''; });
  const kova = new Map(), koyKova = new Map(); let koySay = 0;
  const kovala = (K, p, x, z) => { const a = Math.floor(x / BH) + ',' + Math.floor(z / BH); let L = K.get(a); if (!L) K.set(a, (L = [])); L.push(p); };
  for (const b of sehir.binalar) if (b.p.length > 5) kovala(kova, b.p, b.p[0], b.p[1]);
  function kareCiz(x, z) {
    kx = x; kz = z;
    const T = tema(), x0 = x - KARE / 2, z0 = z - KARE / 2, cevir = (a, b) => [(a - x0) * Q, (b - z0) * Q];
    g.fillStyle = T.bos; g.fillRect(0, 0, kare.width, kare.height);
    kentCiz(g, cevir, 1 / Q, sehir, T); mahalleCiz(g, cevir, sehir, T, { cizgi: 1.6 * dpr });
    g.lineCap = g.lineJoin = 'round';
    const gor = (p) => { let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const [a, b] of p) { if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; } return a1 > x0 - 20 && a0 < x0 + KARE + 20 && b1 > z0 - 20 && b0 < z0 + KARE + 20; };
    g.strokeStyle = T.su;
    for (const d of sehir.dereler) { g.lineWidth = Math.max(2 * dpr, d.g * Q); g.beginPath(); for (let i = 0; i < d.p.length; i += 2) { const [px, py] = cevir(d.p[i], d.p[i + 1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    // binalar: kasaba ve (yüklendiyse) köyler
    if ((ctx.koyler?.koyler?.length ?? 0) !== koySay) { koySay = ctx.koyler.koyler.length; koyKova.clear(); for (const k of ctx.koyler.koyler) for (const b of k.binalar) kovala(koyKova, b.p.flat(), b.p[0][0], b.p[0][1]); }
    g.fillStyle = T.bina; g.strokeStyle = T.binaKenar; g.lineWidth = 0.8 * dpr;
    for (let a = Math.floor(x0 / BH) - 1; a <= Math.floor((x0 + KARE) / BH); a++) for (let b = Math.floor(z0 / BH) - 1; b <= Math.floor((z0 + KARE) / BH); b++) for (const K of [kova, koyKova]) for (const p of K.get(a + ',' + b) ?? []) {
      g.beginPath(); for (let i = 0; i < p.length; i += 2) { const [px, py] = cevir(p[i], p[i + 1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); g.stroke();
    }
    // yollar: önce kenar, sonra dolgu; önemliler üstte (yol ağı yaya caddesini içermez, o sehir.yollar'dan)
    const yaya = sehir.yollar.filter((y) => y.s === 'yaya').map((y) => { const n = []; for (let i = 0; i < y.p.length; i += 2) n.push([y.p[i], y.p[i + 1]]); return { n, tur: 'yaya', g: y.g }; });
    const onem = { ana: 3, ara: 2, yaya: 2 }, L = [...(ctx.yolAgi?.yollar ?? []), ...yaya].filter((y) => gor(y.n)).sort((a, b) => (onem[a.tur] ?? 1) - (onem[b.tur] ?? 1));
    for (const dolgu of [0, 1]) for (const y of L) {
      const w = Math.max(3 * dpr, yolGen(y) * Q * 1.25); g.strokeStyle = yolRenk(T, y)[dolgu ? 0 : 1]; g.lineWidth = dolgu ? w : w + 1.8 * dpr;
      g.beginPath(); y.n.forEach(([a, b], i) => { const [px, py] = cevir(a, b); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke();
    }
  }
  // k: { x, z, yon }; isaretler: [{ x, z, renk, r, kenarda }] (kenarda: daire dışındaysa çerçevede gösterilir)
  function ciz(k, { kuzey = false, rota = null, isaretler = [] } = {}) {
    const T = tema(), s = `${temaAdi()}|${ctx.yolAgi?.surum ?? 0}|${ctx.koyler?.koyler?.length ?? 0}`;
    if (s !== surum || !(Math.max(Math.abs(k.x - kx), Math.abs(k.z - kz)) < KARE / 2 - 256)) { surum = s; kareCiz(k.x, k.z); }
    const a = kuzey ? 0 : k.yon - Math.PI, c = Math.cos(a), n = Math.sin(a);
    m.setTransform(dpr, 0, 0, dpr, 0, 0); m.clearRect(0, 0, D, D);
    m.save(); m.beginPath(); m.arc(R, R, R, 0, 6.2832); m.clip(); m.fillStyle = T.bos; m.fillRect(0, 0, D, D);
    m.translate(R, R); m.rotate(a);
    m.imageSmoothingEnabled = true; m.drawImage(kare, (kx - KARE / 2 - k.x) * OLCEK, (kz - KARE / 2 - k.z) * OLCEK, KARE * OLCEK, KARE * OLCEK);
    if (rota?.length > 1) { m.strokeStyle = '#ff8a1f'; m.lineWidth = 4; m.lineCap = m.lineJoin = 'round'; m.beginPath(); rota.forEach(([x, z], i) => { const px = (x - k.x) * OLCEK, py = (z - k.z) * OLCEK; if (i) m.lineTo(px, py); else m.moveTo(px, py); }); m.stroke(); }
    ctx.nav?.miniCiz(m, { x0: k.x, z0: k.z }, OLCEK, 1);
    m.restore();
    for (const i of isaretler) {
      const dx = (i.x - k.x) * OLCEK, dz = (i.z - k.z) * OLCEK; let px = dx * c - dz * n, py = dx * n + dz * c; const L = Math.hypot(px, py);
      if (L > R - 10) { if (!i.kenarda) continue; px *= (R - 10) / L; py *= (R - 10) / L; }
      m.fillStyle = i.renk; m.strokeStyle = '#fff'; m.lineWidth = 2; m.beginPath(); m.arc(R + px, R + py, i.r ?? 5.5, 0, 6.2832); m.fill(); m.stroke();
    }
    m.save(); m.translate(R, R); if (kuzey) m.rotate(Math.PI - k.yon); // oyuncu oku
    m.fillStyle = T.vurgu; m.strokeStyle = '#fff'; m.lineWidth = 2.2; m.lineJoin = 'round'; m.beginPath(); m.moveTo(0, -11); m.lineTo(7.5, 8); m.lineTo(0, 4); m.lineTo(-7.5, 8); m.closePath(); m.fill(); m.stroke(); m.restore();
    const X = R + n * (R - 11), Z = R - c * (R - 11); // kuzey
    m.fillStyle = '#e5383b'; m.beginPath(); m.arc(X, Z, 8, 0, 6.2832); m.fill(); m.fillStyle = '#fff'; m.font = '700 11px "Barlow SC", system-ui, sans-serif'; m.textAlign = 'center'; m.fillText('K', X, Z + 4); m.textAlign = 'left';
  }
  return (window.__miniHarita = { ciz, kareCiz }); // deneme: kareCiz süresi
}

// ---- ekrandaki yer adı ----
export function yerAdiKur(ctx, { sehir }) {
  const stil = document.createElement('style');
  stil.textContent = `
  #yerAdi{position:fixed;top:143px;right:10px;width:164px;z-index:5;pointer-events:none;display:flex;justify-content:center}
  #yerAdi>span{max-width:164px;box-sizing:border-box;padding:3px 10px 4px;border-radius:12px;background:rgba(12,18,26,0.86);color:#fff;border:1.5px solid rgba(255,255,255,0.85);font:700 12px/1.15 var(--yazi);text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.35)}
  #yerAdi>span:empty{display:none}
  #yerAdi small{display:block;font:600 10.5px/1.15 var(--yazi);color:#ffd36b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #yerGiris{position:fixed;left:50%;top:17%;transform:translate(-50%,-8px);z-index:5;pointer-events:none;text-align:center;opacity:0;transition:opacity .5s,transform .5s;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,0.75),0 0 3px rgba(0,0,0,0.6);white-space:nowrap}
  #yerGiris.acik{opacity:1;transform:translate(-50%,0)}
  #yerGiris b{display:block;font:700 clamp(24px,4.2vw,42px)/1.05 var(--yaziDar);letter-spacing:.03em}
  #yerGiris small{font:600 clamp(11px,1.5vw,15px)/1.4 var(--yazi);letter-spacing:.22em;color:#ffd36b}
  html.dok-acik #yerAdi{top:calc(92px + env(safe-area-inset-top,0px));right:calc(8px + env(safe-area-inset-right,0px));width:104px}
  html.dok-acik #yerAdi>span{max-width:112px;padding:2px 7px 3px;font-size:10px;border-width:1px} html.dok-acik #yerAdi small{display:none}
  html.menu-acik #yerAdi,html.menu-acik #yerGiris,html.foto-mod #yerAdi,html.foto-mod #yerGiris,html.foto #yerAdi,html.foto #yerGiris,.konusma-acik #yerAdi,.konusma-acik #yerGiris{display:none!important}`;
  document.head.appendChild(stil);
  const kutu = document.createElement('div'); kutu.id = 'yerAdi'; const ic = document.createElement('span'); kutu.appendChild(ic);
  const giris = document.createElement('div'); giris.id = 'yerGiris'; const bas = document.createElement('b'), alt = document.createElement('small'); giris.append(alt, bas);
  document.body.append(kutu, giris);
  let sonAd = null, sonCadde = null, aday = null, adaySay = 0, zaman = 0, kapa = 0;
  let mahalle = null;
  function yer(x, z) {
    const m = mahalle = mahalleSurdur(sehir, x, z, mahalle); if (m) return { ad: m.tam, ust: ILCE_AD.toLocaleUpperCase('tr') };
    let en = null, d = 700; for (const k of ctx.koyler?.liste ?? []) { const q = Math.hypot(k.x - x, k.z - z); if (q < d) { d = q; en = k; } }
    return en ? { ad: en.ad, ust: en.tur === 'village' ? 'KÖY' : 'MEZRA' } : { ad: '', ust: '' };
  }
  function cadde(x, z) { // adı olan en yakın yol (18 m)
    let ad = '', d = 18;
    for (const y of ctx.yolAgi?.yollar ?? []) { if (!y.ad) continue; for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], ex = y.n[i][0] - ax, ez = y.n[i][1] - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)), q = Math.hypot(ax + ex * t - x, az + ez * t - z); if (q < d) { d = q; ad = y.ad; } } }
    return ad;
  }
  function guncelle(k, simdi = performance.now()) { // saniyede iki kez yeter
    if (simdi - zaman < 500) return; zaman = simdi;
    const y = yer(k.x, k.z), c = cadde(k.x, k.z);
    if (y.ad !== aday) { aday = y.ad; adaySay = 0; } else adaySay++;
    if (y.ad !== sonAd && adaySay >= 1) { // sınırda ileri geri titremesin: iki ölçüm üst üste
      sonAd = y.ad; sonCadde = null;
      if (y.ad) { alt.textContent = y.ust; bas.textContent = y.ad; giris.classList.add('acik'); clearTimeout(kapa); kapa = setTimeout(() => giris.classList.remove('acik'), 3600); }
    }
    if (c !== sonCadde) { sonCadde = c; ic.textContent = sonAd ?? ''; if (c && sonAd) { const s = document.createElement('small'); s.textContent = c; ic.appendChild(s); } }
  }
  return { guncelle, ad: () => sonAd, cadde: () => sonCadde };
}
