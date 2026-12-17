// İshak Paşa Sarayı v3: kodla kurulan saray. Kullanıcının fotoğrafları (2026-12-17) ve uydu görüntüsüyle:
//   - krem/bal rengi kesme taş (kabartmalı doku + normal haritası), alt kaide ve dış surda kırmızımsı moloz taş,
//   - 2009 sonrası koruma çatıları: harem ve kanatların üstünde çelik çerçeveli cam tonozlar,
//   - sivri kemerli, taş çerçeveli ve derinliği olan pencere dizileri, avlularda kör kemerler,
//   - mukarnas kavsaralı, oyma kuşaklı doğu taçkapısı; ikinci avlu ve harem kapıları,
//   - somon renkli taş kubbe (pencereli kasnak), kırmızı-krem kuşaklı minare, türbe, külahlı küçük kuleler,
//   - batı ucunda çimenli teras ve kuzey yarın kenarında dış sur, sur dibinde kayalık.
// Bağlayıcı doğrulanmış ölçüler (saray-olculer.json, durum: dogrulandi):
//   - Taban 115 × 50 m, uzun eksen doğu–batı (OSM dış halka azimutu 115,2°), giriş doğu cephede (node 14122206741),
//   - Harem +0,8 m kot farkı, cami kubbe iç çapı > 8 m (pandantifli dört paye), minare kubbenin kuzeybatı köşesinde,
//   - Mutfak ≈ 100 m² (OSM way 1552243795).
// Yükseklikler, kapı/kubbe/minare profilleri, cam çatılar, sur ve türbe yeri görsel tahmindir; hiçbir yazıda gösterilmez.
// Çizim: taş, moloz, oyma, döşeme, cam, kaya = 6 ağ (telefonda dokular yarı boy).
import * as THREE from './lib/three.module.js';

const AZIMUT = (115.2 * Math.PI) / 180; // doğu giriş cephesine doğru uzun eksen azimutu
const UZUN = 115, KISA = 50;
const Z0 = -UZUN / 2, Z1 = UZUN / 2, X0 = -KISA / 2, X1 = KISA / 2;

// Kodla kesme taş duvar dokusu (saray ve kale/cami duvarları için; Node'da null)
let _kesmeTasTex = null;
export function kesmeTasDokusu() {
  if (typeof document === 'undefined') return null;
  if (_kesmeTasTex) return _kesmeTasTex;
  const W = 256, H = 256;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#e6d8c2'; // sıcak bal/aşı rengi kesme taş (gölgede de sıcak kalsın)
  g.fillRect(0, 0, W, H);
  const satir = 8, sutun = 4, sH = H / satir, sW = W / sutun;
  let tohum = 1337;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = -1; c <= sutun; c++) {
      const bx = c * sW + kay, by = r * sH;
      const ton = Math.round(222 + (rnd() - 0.5) * 22);
      const sic = Math.round((rnd() - 0.5) * 12), tur = rnd();
      let rr = ton + 10 + sic, gg = ton - 2, bb = ton - 20 - sic;            // bal rengi
      if (tur < 0.05) { rr += 4; gg -= 5; bb -= 4; }                        // hafif pembemsi taş (seyrek)
      else if (tur > 0.95) { rr -= 14; gg -= 14; bb -= 12; }                // yıpranmış koyu taş (seyrek)
      g.fillStyle = `rgb(${Math.min(255, rr)},${Math.min(255, gg)},${Math.max(0, bb)})`;
      g.fillRect(bx + 1.5, by + 1.5, sW - 3, sH - 3);
      for (let t = 0; t < 26; t++) { // taş tanesi benekleri
        g.fillStyle = rnd() < 0.5 ? 'rgba(90,70,50,0.10)' : 'rgba(255,248,235,0.10)';
        g.fillRect(bx + 2 + rnd() * (sW - 5), by + 2 + rnd() * (sH - 5), 1 + rnd() * 2, 1 + rnd() * 1.5);
      }
      // Hafif üst ışık ve alt gölge kenarı (kabartma hissi)
      g.fillStyle = 'rgba(255,252,244,0.22)';
      g.fillRect(bx + 2, by + 2, sW - 4, 2);
      g.fillStyle = 'rgba(70,56,42,0.18)';
      g.fillRect(bx + 2, by + sH - 4, sW - 4, 2);
    }
  }
  // Harç derz çizgileri
  g.strokeStyle = 'rgba(82,68,54,0.34)';
  g.lineWidth = 2;
  for (let r = 0; r <= satir; r++) {
    g.beginPath(); g.moveTo(0, r * sH); g.lineTo(W, r * sH); g.stroke();
  }
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = 0; c <= sutun; c++) {
      const x = (c * sW + kay) % W;
      g.beginPath(); g.moveTo(x, r * sH); g.lineTo(x, (r + 1) * sH); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _kesmeTasTex = tex;
  return tex;
}


// ================= Dokular (kodla; tarayıcıda, Node'da null) =================
// Her doku: renk (map) + yükseklikten normal haritası. Ölçek: tas 4 m, moloz 4 m, oyma 1 m, doseme 6 m, cam 1,2 m.
// Açılışı uzatmasın diye dokular önce düz renkli yer tutucu olarak kurulur (malzeme bir kez derlenir); desenler
// sonra kısa adımlarla (setTimeout zinciri) aynı tuvallere çizilip needsUpdate ile yüklenir.
const OLCEK = { tas: 4, moloz: 4, oyma: 1, doseme: 6, cam: 1.2 };
let _dokular = null;
const rastgele = (tohum) => () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
function tuval(W, H = W) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function dokuYap(cv, renk = true) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (renk) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// ayrılabilir kutu bulanıklığı (sarmalı, yarıçap 1), yerinde
function bulaniklastir(h, W, H) {
  const t = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const o = y * W;
    t[o] = (h[o + W - 1] + h[o] + h[o + 1]) / 3;
    for (let x = 1; x < W - 1; x++) t[o + x] = (h[o + x - 1] + h[o + x] + h[o + x + 1]) / 3;
    t[o + W - 1] = (h[o + W - 2] + h[o + W - 1] + h[o]) / 3;
  }
  for (let y = 0; y < H; y++) {
    const a = ((y + H - 1) % H) * W, b = y * W, c = ((y + 1) % H) * W;
    for (let x = 0; x < W; x++) h[b + x] = (t[a + x] + t[b + x] + t[c + x]) / 3;
  }
}
// yükseklik tuvalinden (kırmızı kanal) normal haritası; hedef tuvale (aynı boy) yazar
function normalCiz(hc, hedef, guc, bulanik = 1) {
  const W = hc.width, H = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, H).data, h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = src[i * 4] / 255;
  for (let b = 0; b < bulanik; b++) bulaniklastir(h, W, H);
  const g = hedef.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) {
    const ust = ((y + H - 1) % H) * W, alt = ((y + 1) % H) * W, o = y * W;
    for (let x = 0; x < W; x++) {
      const dx = h[o + (x + 1 === W ? 0 : x + 1)] - h[o + (x === 0 ? W - 1 : x - 1)], dy = h[alt + x] - h[ust + x];
      const nx = -dx * guc, ny = dy * guc, L = 1 / Math.sqrt(nx * nx + ny * ny + 1), k = (o + x) * 4;
      d[k] = (nx * L * 0.5 + 0.5) * 255; d[k + 1] = (ny * L * 0.5 + 0.5) * 255; d[k + 2] = (L * 0.5 + 0.5) * 255; d[k + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
}
// taş yüzeyi: geniş yumuşak lekeler (tuval çizimi, sarmalı) + piksel tanesi
function tanele(cv, R, tane = 10, leke = 0.07) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const x = R() * W, y = R() * H, r = (0.06 + R() * 0.16) * W, koyu = R() < 0.55;
    for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
      if (x + ox + r < 0 || x + ox - r > W || y + oy + r < 0 || y + oy - r > H) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, koyu ? `rgba(80,58,38,${leke})` : `rgba(255,246,228,${leke})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
    }
  }
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let k = 0; k < d.length; k += 4) { const n = (R() - 0.5) * tane; d[k] += n; d[k + 1] += n; d[k + 2] += n * 0.9; }
  g.putImageData(im, 0, 0);
}
// satırlara bölünmüş blok düzeni (yatayda sarar): kutu = [x, y, w, h] piksel
function blokDuzeni(W, H, satirlar, uzunluk, R) {
  const kutular = [];
  let y = 0;
  for (const sh of satirlar) {
    const bas = R() * W; let x = bas;
    while (x < bas + W - 1) {
      let L = uzunluk(R);
      if (x + L > bas + W - L * 0.35) L = bas + W - x;
      kutular.push([x, y, L, sh]);
      x += L;
    }
    y += sh;
  }
  return kutular;
}
// sarmalı dikdörtgen çizimi (yatay sarma)
function sarRect(g, x, y, w, h, W) { g.fillRect(x % W, y, w, h); if ((x % W) + w > W) g.fillRect((x % W) - W, y, w, h); }
const satirBol = (W, R, en, fark, pm) => { const s = []; let top = 0; while (top < W) { const h = (en + R() * fark) * pm; s.push(h); top += h; } const k = W / top; return s.map((h) => h * k); };

function tasCiz(cv, nc) { // kesme taş: 8 sıra × 0,5 m, blok 0,6–1,4 m; derz ince ve taş renginde (fotoğraftaki gibi zor seçilir)
  const W = cv.width, R = rastgele(4242), g = cv.getContext('2d'), hc = tuval(W), hg = hc.getContext('2d');
  const pm = W / OLCEK.tas, derz = Math.max(1, Math.round(W / 512));
  g.fillStyle = '#d4bd98'; g.fillRect(0, 0, W, W); hg.fillStyle = 'rgb(170,0,0)'; hg.fillRect(0, 0, W, W);
  for (const [x, y, w, h] of blokDuzeni(W, W, Array(8).fill(W / 8), (r) => (0.6 + r() * 0.8) * pm, R)) {
    const t = R(), lum = 0.96 + R() * 0.07;
    let c = [236, 210, 170];                                   // bal/krem
    if (t < 0.2) c = [232, 202, 160];                          // sarımsı aşı
    else if (t < 0.28) c = [230, 202, 176];                    // hafif pembemsi
    else if (t < 0.33) c = [226, 204, 174];                    // soluk (yıpranmış)
    else if (t > 0.94) c = [218, 186, 146];                    // koyu, kirlenmiş (seyrek)
    g.fillStyle = `rgb(${c.map((v) => Math.min(255, Math.round(v * lum))).join(',')})`;
    sarRect(g, x + derz, y + derz, w - derz * 2, h - derz * 2, W);
    hg.fillStyle = `rgb(${Math.round(210 + R() * 30)},0,0)`; sarRect(hg, x + derz, y + derz, w - derz * 2, h - derz * 2, W);
  }
  tanele(cv, R, 16, 0.13);
  normalCiz(hc, nc, W / 520, 2);
}
function molozCiz(cv, nc) { // moloz/kaba yonu taş: düzensiz sıralar, yuvarlatılmış taşlar, kalın açık harç
  const W = cv.width, R = rastgele(9091), g = cv.getContext('2d'), hc = tuval(W), hg = hc.getContext('2d'), pm = W / OLCEK.moloz;
  g.fillStyle = '#958772'; g.fillRect(0, 0, W, W); hg.fillStyle = '#000'; hg.fillRect(0, 0, W, W);
  const renkler = [[150, 112, 90], [140, 108, 88], [138, 126, 112], [160, 128, 98], [124, 102, 86], [152, 118, 96], [132, 118, 104]];
  for (const [x, y, w, h] of blokDuzeni(W, W, satirBol(W, R, 0.26, 0.24, pm), (r) => (0.28 + r() * 0.55) * pm, R)) {
    const c = renkler[Math.floor(R() * renkler.length)], lum = 0.92 + R() * 0.16, ic = Math.max(2, W / 170);
    const kose = []; for (let i = 0; i < 9; i++) kose.push(0.82 + R() * 0.18);
    const ciz = (gg, dolgu, olc = 1) => {
      gg.fillStyle = dolgu;
      for (const ox of [0, -W]) {
        const x0 = (x % W) + ox; if (x0 > W || x0 + w < 0) continue;
        gg.beginPath();
        const cxp = x0 + w / 2, cyp = y + h / 2, rx = (w / 2 - ic) * olc, ry = (h / 2 - ic) * olc;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2, sx = Math.cos(a), sy = Math.sin(a);
          const px = cxp + Math.sign(sx) * Math.pow(Math.abs(sx), 0.6) * rx * kose[i], py = cyp + Math.sign(sy) * Math.pow(Math.abs(sy), 0.6) * ry * kose[i];
          if (i) gg.lineTo(px, py); else gg.moveTo(px, py);
        }
        gg.closePath(); gg.fill();
      }
    };
    ciz(g, `rgb(${c.map((v) => Math.min(255, Math.round(v * lum))).join(',')})`);
    const hd = Math.round(150 + R() * 90);
    ciz(hg, `rgb(${Math.round(hd * 0.6)},0,0)`); ciz(hg, `rgb(${hd},0,0)`, 0.6); // ortası kabarık
  }
  tanele(cv, R, 18, 0.1);
  normalCiz(hc, nc, W / 110, 2);
}
function oymaCiz(cv, nc) { // Selçuklu/Osmanlı geometrik oyma: sekiz köşeli yıldız ağı, örgü şeritleri (1 m'de 3 hücre)
  const W = cv.width, R = rastgele(777), hc = tuval(W), g = hc.getContext('2d'), hucre = W / 3;
  g.fillStyle = '#5a0000'; g.fillRect(0, 0, W, W); g.lineJoin = 'round';
  for (let i = -1; i <= 3; i++) for (let j = -1; j <= 3; j++) {
    const cx = i * hucre + hucre / 2, cy = j * hucre + hucre / 2;
    const yildiz = (r, rot) => { g.beginPath(); for (let k = 0; k < 16; k++) { const a = rot + (k * Math.PI) / 8, rr = k % 2 ? r * 0.62 : r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
    g.lineWidth = W / 40; g.strokeStyle = '#ff0000'; yildiz(hucre * 0.42, Math.PI / 8); g.stroke();
    g.fillStyle = '#c80000'; yildiz(hucre * 0.2, 0); g.fill();
    g.beginPath(); g.arc(cx, cy, hucre * 0.07, 0, Math.PI * 2); g.fillStyle = '#ff0000'; g.fill();
    g.lineWidth = W / 60; g.strokeStyle = '#e00000';
    g.beginPath(); g.moveTo(cx + hucre / 2, cy); g.lineTo(cx + hucre, cy + hucre / 2); g.lineTo(cx + hucre / 2, cy + hucre); g.lineTo(cx, cy + hucre / 2); g.closePath(); g.stroke();
  }
  const hd = g.getImageData(0, 0, W, W).data, cg = cv.getContext('2d'), im = cg.createImageData(W, W), d = im.data;
  for (let i = 0; i < W * W; i++) {
    const f = 0.84 + 0.16 * (hd[i * 4] / 255), n = (R() - 0.5) * 14;
    d[i * 4] = 236 * f + n; d[i * 4 + 1] = 208 * f + n; d[i * 4 + 2] = 168 * f + n; d[i * 4 + 3] = 255;
  }
  cg.putImageData(im, 0, 0);
  normalCiz(hc, nc, W / 30, 1);
}
function dosemeCiz(cv, nc) { // avlu taş döşemesi: düzensiz boylu sıralar, iri plaklar (6 m tekrar)
  const W = cv.width, R = rastgele(3131), g = cv.getContext('2d'), hc = tuval(W), hg = hc.getContext('2d');
  const pm = W / OLCEK.doseme, derz = Math.max(1, Math.round(W / 220));
  g.fillStyle = '#6f6556'; g.fillRect(0, 0, W, W); hg.fillStyle = '#000'; hg.fillRect(0, 0, W, W);
  for (const [x, y, w, h] of blokDuzeni(W, W, satirBol(W, R, 0.5, 0.45, pm), (r) => (0.6 + r() * 0.9) * pm, R)) {
    const t = R(), lum = 0.86 + R() * 0.2;
    let c = [176, 160, 136]; if (t < 0.3) c = [162, 150, 132]; else if (t < 0.45) c = [184, 166, 138]; else if (t < 0.55) c = [150, 138, 122];
    g.fillStyle = `rgb(${c.map((v) => Math.round(v * lum)).join(',')})`;
    sarRect(g, x + derz, y + derz, w - derz * 2, h - derz * 2, W);
    hg.fillStyle = `rgb(${Math.round(190 + R() * 60)},0,0)`; sarRect(hg, x + derz, y + derz, w - derz * 2, h - derz * 2, W);
    if (R() < 0.18) { // çatlak
      g.strokeStyle = 'rgba(60,52,44,0.55)'; g.lineWidth = 1; g.beginPath();
      let px = (x % W) + w * R(), py = y + h * 0.1; g.moveTo(px, py);
      for (let s = 0; s < 4; s++) { px += (R() - 0.5) * w * 0.3; py += h * 0.22; g.lineTo(px, py); } g.stroke();
    }
  }
  tanele(cv, R, 16, 0.08);
  normalCiz(hc, nc, W / 160, 1);
}
function camCiz(cv) { // cam panel + çelik kaburga (sol şerit) ve aşık (üst şerit); 1,2 m × 1,2 m
  const W = cv.width, g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, W, W);
  gr.addColorStop(0, '#c6d4de'); gr.addColorStop(0.5, '#a9bccb'); gr.addColorStop(1, '#b8c8d4');
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(W * 0.18, 0, W * 0.08, W); // yansıma çizgisi
  const kab = Math.round(W * 0.045), asik = Math.round(W * 0.025);
  g.fillStyle = '#e3e6e8'; g.fillRect(0, 0, kab, W); g.fillRect(0, 0, W, asik);
  g.fillStyle = '#8e969c'; g.fillRect(kab - 1, 0, 1, W); g.fillRect(0, asik - 1, W, 1);
}

function dokulariHazirla(mobil) {
  if (typeof document === 'undefined') return null;
  if (_dokular) return _dokular;
  const B = mobil ? 256 : 512;
  const yer = (W, renk, srgb = true) => { const cv = tuval(W), g = cv.getContext('2d'); g.fillStyle = renk; g.fillRect(0, 0, W, W); return { cv, t: dokuYap(cv, srgb) }; };
  const NORMAL = '#8080ff';
  const D = {
    tas: [yer(B, '#e2c9a2'), yer(B, NORMAL, false)], moloz: [yer(B, '#8f7663'), yer(B, NORMAL, false)],
    oyma: [yer(B / 2, '#d9c19a'), yer(B / 2, NORMAL, false)], doseme: [yer(B, '#a8987e'), yer(B, NORMAL, false)], cam: [yer(B / 2, '#b3c4d1'), null],
  };
  _dokular = Object.fromEntries(Object.entries(D).map(([k, [c, n]]) => [k, { map: c.t, normalMap: n?.t ?? null }]));
  // desenler: her biri ayrı adımda (telefonda kare başına en çok bir doku)
  const isler = [['cam', camCiz], ['tas', tasCiz], ['doseme', dosemeCiz], ['moloz', molozCiz], ['oyma', oymaCiz]];
  const adim = () => {
    const is = isler.shift(); if (!is) return;
    const [ad, f] = is, [c, n] = D[ad];
    f(c.cv, n?.cv); c.t.needsUpdate = true; if (n) n.t.needsUpdate = true;
    setTimeout(adim, mobil ? 120 : 40);
  };
  setTimeout(adim, mobil ? 1500 : 300);
  return _dokular;
}

// ================= Ağ kurucu (köşe renkli, UV'li, tek malzeme) =================
// Yerel eksenler: +Z doğu (giriş cephesi), +X kuzey, +Y yukarı; y = 0 avlu döşemesi.
const C = (r, g = r, b = g) => ({ r, g, b });
class Ag {
  constructor(S, { ao = false } = {}) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; this.S = S; this.ao = ao; }
  _uv(q, n) { // eksene göre düzlemsel izdüşüm (yan yana kutularda taş sıraları hizalı)
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), S = this.S;
    if (ay >= ax && ay >= az) return [q[0] / S, q[2] / S];
    if (ax >= az) return [(n[0] > 0 ? -q[2] : q[2]) / S, q[1] / S];
    return [(n[2] > 0 ? q[0] : -q[0]) / S, q[1] / S];
  }
  _nor(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
    return [nx / L, ny / L, nz / L];
  }
  _ekle(q, n, col, uv) {
    const [u, v] = this.sabitUV ?? uv ?? this._uv(q, n);
    let f = 1;
    if (this.ao && Math.abs(n[1]) < 0.5) f = 0.8 + 0.2 * Math.min(1, Math.max(0, (q[1] + 0.5) / 7)); // duvar diplerinde hafif koyuluk
    this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col.r * f, col.g * f, col.b * f); this.u.push(u, v);
    return this.k++;
  }
  ucgen(a, b, c, col, uvs = null) {
    const n = this._nor(a, b, c);
    this.i.push(this._ekle(a, n, col, uvs?.[0]), this._ekle(b, n, col, uvs?.[1]), this._ekle(c, n, col, uvs?.[2]));
  }
  dortgen(a, b, c, d, col, uvs = null) {
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, col, uvs?.[0]), i1 = this._ekle(b, n, col, uvs?.[1]), i2 = this._ekle(c, n, col, uvs?.[2]), i3 = this._ekle(d, n, col, uvs?.[3]);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  dortgenYon(a, b, c, d, col, yon) { // istenen yöne bakmıyorsa ters çevir
    const n = this._nor(a, b, c);
    if (n[0] * yon[0] + n[1] * yon[1] + n[2] * yon[2] < 0) this.dortgen(d, c, b, a, col); else this.dortgen(a, b, c, d, col);
  }
  dortgenRenkli(a, b, c, d, ca, cb, cc, cd) { // köşe başına renk (is, sıva geçişi)
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, ca), i1 = this._ekle(b, n, cb), i2 = this._ekle(c, n, cc), i3 = this._ekle(d, n, cd);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  kutu(mn, mx, yan, ust = yan, alt = false) {
    const [x0, y0, z0] = mn, [x1, y1, z1] = mx;
    if (x1 - x0 <= 1e-5 || y1 - y0 <= 1e-5 || z1 - z0 <= 1e-5) return;
    const A = [x0, y0, z1], B = [x1, y0, z1], Cc = [x1, y1, z1], D = [x0, y1, z1];
    const E = [x1, y0, z0], F = [x0, y0, z0], G = [x0, y1, z0], H = [x1, y1, z0];
    this.dortgen(A, B, Cc, D, yan); this.dortgen(E, F, G, H, yan); this.dortgen(B, E, H, Cc, yan); this.dortgen(F, A, D, G, yan);
    if (ust) this.dortgen(D, Cc, H, G, ust);
    if (alt) this.dortgen(F, E, B, A, yan);
  }
  // silindir/kesik koni (yan yüz UV'si: çevre boyu × yükseklik)
  silindir(cx, cz, rA, rU, y0, y1, n, col, { ust = false, altK = false, kayma = 0, ustRenk = col } = {}) {
    const S = this.S;
    for (let i = 0; i < n; i++) {
      const a0 = kayma + (Math.PI * 2 * i) / n, a1 = kayma + (Math.PI * 2 * (i + 1)) / n;
      const b0 = [cx + rA * Math.sin(a0), y0, cz + rA * Math.cos(a0)], b1 = [cx + rA * Math.sin(a1), y0, cz + rA * Math.cos(a1)];
      const u0 = [cx + rU * Math.sin(a0), y1, cz + rU * Math.cos(a0)], u1 = [cx + rU * Math.sin(a1), y1, cz + rU * Math.cos(a1)];
      const s0 = (a0 * Math.max(rA, rU)) / S, s1 = (a1 * Math.max(rA, rU)) / S;
      this.dortgen(b0, b1, u1, u0, col, [[s0, y0 / S], [s1, y0 / S], [s1, y1 / S], [s0, y1 / S]]);
      if (ust && rU > 1e-4) this.ucgen(u0, u1, [cx, y1, cz], ustRenk);
      if (altK && rA > 1e-4) this.ucgen(b1, b0, [cx, y0, cz], col);
    }
  }
  piramit(cx, cz, r, y0, y1, n, col, kayma = 0) {
    const tepe = [cx, y1, cz], S = this.S, egik = Math.hypot(r, y1 - y0);
    for (let i = 0; i < n; i++) {
      const a0 = kayma + (Math.PI * 2 * i) / n, a1 = kayma + (Math.PI * 2 * (i + 1)) / n;
      const p0 = [cx + r * Math.sin(a0), y0, cz + r * Math.cos(a0)], p1 = [cx + r * Math.sin(a1), y0, cz + r * Math.cos(a1)];
      const yar = r * Math.sin(Math.PI / n);
      this.ucgen(p0, p1, tepe, col, [[-yar / S, 0], [yar / S, 0], [0, egik / S]]);
    }
  }
  kubbe(cx, cz, r, hYuk, y0, n, halka, col, sivrilik = 0.9) {
    const S = this.S;
    const pt = (i, j) => { const t = (Math.PI / 2) * (j / halka), a = (Math.PI * 2 * i) / n, rr = r * Math.pow(Math.cos(t), sivrilik);
      return [cx + rr * Math.sin(a), y0 + hYuk * Math.sin(t), cz + rr * Math.cos(a)]; };
    const uv = (i, j) => [((Math.PI * 2 * i) / n) * r / S, (y0 + hYuk * Math.sin((Math.PI / 2) * (j / halka)) * 1.25) / S];
    const tepe = [cx, y0 + hYuk, cz];
    for (let j = 0; j < halka; j++) for (let i = 0; i < n; i++) {
      if (j === halka - 1) this.ucgen(pt(i, j), pt(i + 1, j), tepe, col, [uv(i, j), uv(i + 1, j), uv(i + 0.5, halka)]);
      else this.dortgen(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), col, [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)]);
    }
  }
  // dışarıdan yüklenen üçgen listesi (kaya): konumlar düz dizi, düz gölgeli
  ucgenler(P, col) { for (let i = 0; i < P.length; i += 9) this.ucgen([P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]], col); }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.k > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ================= Cephe yardımcıları =================
// Eksene hizalı cephe yüzü: u dışarıdan bakana sağa, v yukarı, d dışarı (yüz düzleminden)
const yuzNokta = (yuz, duz, m, u, v, d) => (yuz === '+X' ? [duz + d, v, m - u] : yuz === '-X' ? [duz - d, v, m + u] : yuz === '+Z' ? [m + u, v, duz + d] : [m - u, v, duz - d]);
const yuzYon = (yuz, du, dv, dd) => (yuz === '+X' ? [dd, dv, -du] : yuz === '-X' ? [-dd, dv, du] : yuz === '+Z' ? [du, dv, dd] : [-du, dv, -dd]);
// yüz üstünde kutu (u0..u1, v0..v1, d0..d1)
function yuzKutu(ag, yuz, duz, m, u0, u1, v0, v1, d0, d1, yan, ust = yan) {
  const a = yuzNokta(yuz, duz, m, u0, v0, d0), b = yuzNokta(yuz, duz, m, u1, v1, d1);
  ag.kutu([Math.min(a[0], b[0]), v0, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), v1, Math.max(a[2], b[2])], yan, ust);
}
// sivri kemerli (ya da düz) açıklık dış çizgisi, saat yönünün tersine: sol alt, sağ alt, sağ omuz, kemer, sol omuz
function kemerCizgi(w, h, kemer = true, k = 1.3, n = 4) {
  const a = w / 2, P = [[-a, 0], [a, 0], [a, h]];
  if (kemer) {
    const Rr = k * a, tm = Math.acos((Rr - a) / Rr);
    for (let i = 1; i < n; i++) { const t = (tm * i) / n; P.push([a - Rr + Rr * Math.cos(t), h + Rr * Math.sin(t)]); }
    P.push([0, h + Rr * Math.sin(tm)]);
    for (let i = n - 1; i >= 1; i--) { const t = (tm * i) / n; P.push([Rr - a - Rr * Math.cos(t), h + Rr * Math.sin(t)]); }
  }
  P.push([-a, h]);
  return P;
}
const kemerYuk = (w, k = 1.3) => { const a = w / 2, Rr = k * a; return Rr * Math.sin(Math.acos((Rr - a) / Rr)); };
function disaKaydir(P, b) { // kapalı çokgeni dışarı b kadar (köşe birleşimli) kaydır
  const n = P.length, Q = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n];
    let e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e2x = p2[0] - p1[0], e2y = p2[1] - p1[1];
    const L1 = Math.hypot(e1x, e1y) || 1, L2 = Math.hypot(e2x, e2y) || 1; e1x /= L1; e1y /= L1; e2x /= L2; e2y /= L2;
    const n1 = [e1y, -e1x], n2 = [e2y, -e2x]; let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ML = Math.hypot(mx, my) || 1; mx /= ML; my /= ML;
    const c = Math.max(0.35, mx * n1[0] + my * n1[1]);
    Q.push([p1[0] + (mx * b) / c, p1[1] + (my * b) / c]);
  }
  return Q;
}
// Taş çerçeveli açıklık (pencere, kör kemer, kapı boşluğu). İç: koyu boşluk; çerçeve öne çıkar, iç yüzü gölgede kalır.
function acikKemer(ag, yuz, duz, m, v0, w, h, { kemer = true, k = 1.3, b = 0.22, d = 0.16, ic, cer, ust = true, esik = true, yanlar = true, dolgu = true } = {}) {
  const P = kemerCizgi(w, h, kemer, k), Q = disaKaydir(P, b), n = P.length;
  const T = (p, dd) => yuzNokta(yuz, duz, m, p[0], v0 + p[1], dd);
  let cu = 0, cv = 0; for (const p of P) { cu += p[0]; cv += p[1]; } cu /= n; cv /= n;
  const M = T([cu, cv], 0.04);
  if (dolgu) for (let i = 0; i < n; i++) ag.ucgen(M, T(P[i], 0.04), T(P[(i + 1) % n], 0.04), ic);
  if (!ust && !esik) return;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!esik && i === 0) continue; // alt kenar (kapıda eşik yok)
    ag.dortgen(T(P[i], d), T(Q[i], d), T(Q[j], d), T(P[j], d), cer);
    const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1];
    ag.dortgenYon(T(P[i], 0.04), T(P[j], 0.04), T(P[j], d), T(P[i], d), cer, yuzYon(yuz, -ey, ex, 0));
    if (yanlar) { const fx = Q[j][0] - Q[i][0], fy = Q[j][1] - Q[i][1]; ag.dortgenYon(T(Q[i], 0), T(Q[j], 0), T(Q[j], d), T(Q[i], d), cer, yuzYon(yuz, fy, -fx, 0)); }
  }
  if (esik) yuzKutu(ag, yuz, duz, m, -w / 2 - b - 0.12, w / 2 + b + 0.12, v0 - 0.2, v0 + 0.02, 0, d + 0.1, cer);
}
// cephe boyunca eşit aralıklı açıklık dizisi
function dizi(ag, yuz, duz, a0, a1, adim, v0, w, h, sec) {
  const n = Math.floor((a1 - a0) / adim); if (n <= 0) return;
  const bas = (a0 + a1) / 2 - ((n - 1) * adim) / 2;
  for (let i = 0; i < n; i++) {
    const merkez = bas + i * adim;
    // yuzNokta'da m, yüzün yatay ekseni: ±X yüzünde z, ±Z yüzünde x (u = 0'da); v0 işlevse merkeze göre (eğimli avlu)
    acikKemer(ag, yuz, duz, merkez, typeof v0 === 'function' ? v0(merkez) : v0, w, h, sec);
  }
}
// cephe kuşağı (silme): yüz boyunca a0..a1, v0..v1, d çıkıntı
function kusak(ag, yuz, duz, a0, a1, v0, v1, d, col) {
  const m = (a0 + a1) / 2, L = Math.abs(a1 - a0) / 2;
  yuzKutu(ag, yuz, duz, m, -L, L, v0, v1, 0, d, col);
}
// Cam tonoz koruma çatısı: kesit parabolik, sırt eksen boyunca; çelik saçak kirişleri
function camTonoz(ag, x0, x1, z0, z1, y0, yuk, eksen, renk) {
  const N = 8, S = OLCEK.cam, zx = eksen === 'z';
  const acik = zx ? x1 - x0 : z1 - z0, boy = zx ? z1 - z0 : x1 - x0;
  const pr = []; let s = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * acik, y = y0 + yuk * (1 - (2 * t - 1) ** 2);
    if (i) s += Math.hypot(a - pr[i - 1][0], y - pr[i - 1][1]);
    pr.push([a, y, s]);
  }
  const P = (a, y, l) => (zx ? [x0 + a, y, z0 + l] : [x0 + l, y, z0 + a]);
  for (let i = 0; i < N; i++) {
    const [a0, ya, s0] = pr[i], [a1, yb, s1] = pr[i + 1];
    const A = P(a0, ya, 0), B = P(a0, ya, boy), Cc = P(a1, yb, boy), D = P(a1, yb, 0);
    const uv = [[0, s0 / S], [boy / S, s0 / S], [boy / S, s1 / S], [0, s1 / S]];
    const n = ag._nor(A, B, Cc);
    if (n[1] < 0) ag.dortgen(D, Cc, B, A, renk, [uv[3], uv[2], uv[1], uv[0]]); else ag.dortgen(A, B, Cc, D, renk, uv);
  }
  // uç alınlıkları (dikey cam)
  for (const l of [0, boy]) {
    const orta = P(acik / 2, y0, l);
    for (let i = 0; i < N; i++) {
      const a = P(pr[i][0], pr[i][1], l), b = P(pr[i + 1][0], pr[i + 1][1], l);
      const yon = zx ? [0, 0, l ? 1 : -1] : [l ? 1 : -1, 0, 0];
      const n = ag._nor(orta, a, b);
      if (n[0] * yon[0] + n[2] * yon[2] < 0) ag.ucgen(orta, b, a, renk); else ag.ucgen(orta, a, b, renk);
    }
  }
  // çelik saçak kirişleri (dokunun kaburga şeridinden: düz renk)
  const kiris = (mn, mx) => { ag.sabitUV = [0.01, 0.5]; ag.kutu(mn, mx, renk, renk, true); ag.sabitUV = null; };
  if (zx) { kiris([x0 - 0.15, y0 - 0.35, z0 - 0.1], [x0 + 0.2, y0 + 0.05, z1 + 0.1]); kiris([x1 - 0.2, y0 - 0.35, z0 - 0.1], [x1 + 0.15, y0 + 0.05, z1 + 0.1]); }
  else { kiris([x0 - 0.1, y0 - 0.35, z0 - 0.15], [x1 + 0.1, y0 + 0.05, z0 + 0.2]); kiris([x0 - 0.1, y0 - 0.35, z1 - 0.2], [x1 + 0.1, y0 + 0.05, z1 + 0.15]); }
}
// Kaya: bozulmuş ikosahedron üçgenleri (yerleştirilmiş, döndürülmüş)
let _kayaTaban = null; // { P: konumlar, kimlik: köşe → eşsiz köşe no, n: eşsiz köşe sayısı }
function kayaUcgenleri(R, sx, sy, sz, rot, tx, ty, tz) {
  if (!_kayaTaban) {
    const P = new THREE.IcosahedronGeometry(1, 1).attributes.position.array, harita = new Map(), kimlik = new Int32Array(P.length / 3);
    for (let i = 0; i < P.length; i += 3) { const k = `${P[i].toFixed(3)},${P[i + 1].toFixed(3)},${P[i + 2].toFixed(3)}`; if (!harita.has(k)) harita.set(k, harita.size); kimlik[i / 3] = harita.get(k); }
    _kayaTaban = { P, kimlik, n: harita.size };
  }
  const { P, kimlik, n } = _kayaTaban, out = new Float32Array(P.length), c = Math.cos(rot), s = Math.sin(rot), f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = 0.62 + R() * 0.68;
  const ust = 0.55 * sy;
  for (let i = 0; i < P.length; i += 3) {
    const k = f[kimlik[i / 3]], x = P[i] * k * sx, z = P[i + 2] * k * sz;
    let y = P[i + 1] * k * sy; if (y > ust) y = ust + (y - ust) * 0.35; // üstü yassı (tabakalı kaya)
    out[i] = tx + x * c - z * s; out[i + 1] = ty + y; out[i + 2] = tz + x * s + z * c;
  }
  return out;
}

// Dış halkanın azimut 115,2° eksenindeki en küçük dikdörtgen merkezi
function yerlesimBul(disHalka, zemin) {
  const zx = Math.sin(AZIMUT), zz = -Math.cos(AZIMUT);
  const xx = zz, xz = -zx;
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i < disHalka.length; i += 2) {
    const x = disHalka[i], z = disHalka[i + 1];
    const u = x * xx + z * xz, v = x * zx + z * zz;
    uMin = Math.min(uMin, u); uMax = Math.max(uMax, u); vMin = Math.min(vMin, v); vMax = Math.max(vMax, v);
  }
  const uC = (uMin + uMax) / 2, vC = (vMin + vMax) / 2;
  const cx = uC * xx + vC * zx, cz = uC * xz + vC * zz;
  // 115×50 taban üzerinde arazi en düşük / en yüksek kotu (kayalık uçurumda kaide havada kalmasın)
  let yMin = Infinity, yMax = -Infinity;
  for (let ix = 0; ix <= 6; ix++) for (let iz = 0; iz <= 10; iz++) {
    const lx = X0 + (KISA * ix) / 6, lz = Z0 + (UZUN * iz) / 10;
    const y = zemin.y(cx + lx * xx + lz * zx, cz + lx * xz + lz * zz);
    yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
  }
  const yAvlu = yMax + 0.3;
  const kaideDerin = Math.max(4.5, yAvlu - (yMin - 3.5));
  return { cx, cz, yAvlu, kaideDerin, xx, xz, zx, zz };
}

// Mukarnas kavsara: niş içinde sıra sıra öne taşan küçük hücreler (+Z'ye bakan niş; x0..x1, arka zA, ön zO)
function mukarnas(ag, x0, x1, zA, zO, ys, R, yBas, ySon, satir, col, nisRenk = C(0.3, 0.2, 0.12)) {
  const xm = (x0 + x1) / 2, a = (x1 - x0) / 2, hh = (ySon - yBas) / satir, D = zO - zA;
  const yari = (y) => (y <= ys ? a : a - R + Math.sqrt(Math.max(0, R * R - (y - ys) ** 2)));
  for (let r = 0; r < satir; r++) {
    const y = yBas + r * hh, p = ((r + 1) / satir) * D * 0.82, w = Math.max(0.2, yari(y + hh) - 0.05), cw = 0.62;
    const n = Math.max(1, Math.floor((2 * w) / cw)), bas = xm - (n * cw) / 2 + (r % 2 ? cw / 2 : 0);
    for (let i = 0; i < n - (r % 2 ? 1 : 0); i++) {
      const cx0 = bas + i * cw + 0.03, cx1 = cx0 + cw - 0.06, zf = zA + p + (i % 2 ? 0.1 : 0);
      ag.kutu([cx0, y, zA], [cx1, y + hh * 0.96, zf], col, col, true);
      acikKemer(ag, '+Z', zf, (cx0 + cx1) / 2, y + hh * 0.06, (cx1 - cx0) * 0.64, hh * 0.42, { k: 1.3, ic: nisRenk, ust: false, esik: false }); // petek gözü
    }
    // yan duvarlardaki hücreler
    for (const s of [-1, 1]) {
      const xk = xm + s * w;
      const m = Math.max(1, Math.floor(p / cw));
      for (let j = 0; j < m; j++) {
        const z0 = zA + j * cw + 0.03, z1 = Math.min(zA + p, z0 + cw - 0.06), d = 0.25 + (r / satir) * 0.4;
        ag.kutu([s < 0 ? xk : xk - d, y, z0], [s < 0 ? xk + d : xk, y + hh * 0.96, z1], col, col, true);
        if (z1 - z0 > 0.25) acikKemer(ag, s < 0 ? '+X' : '-X', s < 0 ? xk + d : xk - d, (z0 + z1) / 2, y + hh * 0.06, (z1 - z0) * 0.64, hh * 0.42, { k: 1.3, ic: nisRenk, ust: false, esik: false });
      }
    }
  }
}

// Taçkapı: +Z'ye bakan çıkmalı blok, mukarnaslı sivri kemerli derin niş, oyma kuşaklar, kapı (geçit açık ya da koyu)
function tacKapi(T, O, D, p) {
  const { cx, zIc, zOn, bY, nY, nDer, ys, H, kY, kH, gecit, k = 1.25, satir = 6, renk } = p;
  const tx0 = cx - bY, tx1 = cx + bY, nx0 = cx - nY, nx1 = cx + nY, zB = zOn - nDer, R = k * nY, tepe = ys + kemerYuk(2 * nY, k);
  const gx0 = cx - kY, gx1 = cx + kY, y0 = p.y0 ?? 0;
  // ayaklar, kemer üstü, arka duvar ve lento
  T.kutu([tx0, y0, zIc], [nx0, H, zOn], renk.duvar, renk.cati);
  T.kutu([nx1, y0, zIc], [tx1, H, zOn], renk.duvar, renk.cati);
  T.kutu([nx0, tepe, zB], [nx1, H, zOn], renk.duvar, renk.cati);
  if (gecit) {
    T.kutu([nx0, y0, zIc], [gx0, tepe, zB], renk.duvar, renk.cati);
    T.kutu([gx1, y0, zIc], [nx1, tepe, zB], renk.duvar, renk.cati);
    T.kutu([gx0, kH, zIc], [gx1, tepe, zB], renk.duvar, renk.cati);
  } else {
    T.kutu([nx0, y0, zIc], [nx1, tepe, zB], renk.duvar, renk.cati);
    acikKemer(T, '+Z', zB, cx, (p.kapiKot ?? 0), 2 * kY, kH - (p.kapiKot ?? 0) - kemerYuk(2 * kY, 1.3), { k: 1.3, b: 0.001, d: 0.001, ic: renk.koyu, cer: renk.duvar, ust: false, esik: false });
  }
  // kemer köşelikleri (ön yüz) ve kemer içi (iç bükey yüz)
  const P = kemerCizgi(2 * nY, ys, true, k, 6).slice(2, -1).map(([u, v]) => [cx + u, v]); // sağ omuzdan sola
  P.push([nx0, ys]);
  for (let i = 0; i < P.length - 1; i++) {
    const [ua, va] = P[i], [ub, vb] = P[i + 1];
    T.dortgenYon([ua, va, zOn], [ub, vb, zOn], [ub, tepe, zOn], [ua, tepe, zOn], renk.duvar, [0, 0, 1]);
    T.dortgenYon([ua, va, zOn], [ub, vb, zOn], [ub, vb, zB], [ua, va, zB], renk.duvar, [cx - (ua + ub) / 2, ys - (va + vb) / 2, 0]);
  }
  // mukarnas kavsara
  mukarnas(T, nx0, nx1, zB, zOn, ys, R, ys - 0.5, tepe - 0.15, satir, renk.silme);
  // kapı çerçevesi, kitabe, kemer ve dış kuşaklar
  acikKemer(O, '+Z', zB, cx, y0, 2 * kY, kH - y0, { kemer: false, b: 0.32, d: 0.14, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  yuzKutu(O, '+Z', zB, cx, -kY - 0.1, kY + 0.1, kH + 0.45, kH + 1.5, 0, 0.12, renk.oyma);
  acikKemer(O, '+Z', zOn, cx, y0, 2 * nY, ys - y0, { k, b: 0.38, d: 0.14, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  acikKemer(O, '+Z', zOn, cx, y0, 2 * nY + 1.6, tepe + 0.7 - y0, { kemer: false, b: 0.42, d: 0.2, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  // nişin iki yanında sütunçe
  for (const sx of [nx0 + 0.3, nx1 - 0.3]) {
    const sz = zOn - 0.3;
    T.kutu([sx - 0.32, y0, sz - 0.32], [sx + 0.32, y0 + 0.8, sz + 0.32], renk.silme, renk.silme);
    T.silindir(sx, sz, 0.22, 0.2, y0 + 0.8, ys - 0.5, 10, renk.silme);
    T.silindir(sx, sz, 0.2, 0.36, ys - 0.5, ys, 8, renk.silme, { ust: true });
  }
  // blok köşelerinde ince uzun sütunçe
  for (const sx of [tx0, tx1]) T.silindir(sx, zOn, 0.3, 0.28, y0, H - 0.6, 10, renk.silme, { ust: true });
  // yan ayaklarda üst üste kör nişler
  const ayak = (nx0 - tx0 - 0.5);
  if (ayak > 1.2) for (const ax of [tx0 + 0.25 + ayak / 2, tx1 - 0.25 - ayak / 2]) {
    const w = Math.min(1.5, ayak - 0.7);
    acikKemer(O, '+Z', zOn, ax, y0 + 1.4, w, (ys - 1.4) * 0.45, { b: 0.18, d: 0.1, ic: renk.nis, cer: renk.oyma });
    acikKemer(O, '+Z', zOn, ax, y0 + 1.4 + (ys - 1.4) * 0.45 + 1.6, w, (ys - 1.4) * 0.4, { b: 0.18, d: 0.1, ic: renk.nis, cer: renk.oyma });
  }
  // taç silmesi ve dişli taç
  T.kutu([tx0 - 0.4, H - 0.55, zIc - 0.2], [tx1 + 0.4, H + 0.12, zOn + 0.45], renk.silme, renk.cati);
  const dis = Math.floor((tx1 - tx0) / 1.05);
  for (let i = 0; i < dis; i++) {
    const a = tx0 + 0.05 + i * ((tx1 - tx0) / dis);
    O.kutu([a, H + 0.12, zOn - 0.15], [a + 0.6, H + 0.95, zOn + 0.35], renk.oyma, renk.oyma);
  }
  return { tx0, tx1, zB, gx0, gx1, tepe };
}

// Küçük köşk/kule: kare gövde, dört yüzde kemerli boşluk, silme, piramit külah
function kulecik(T, x, z, y0, a, h, kulahH, renk) {
  T.kutu([x - a, y0, z - a], [x + a, y0 + h, z + a], renk.duvar, renk.duvar);
  for (const [yuz, duz] of [['+X', x + a], ['-X', x - a]]) acikKemer(T, yuz, duz, z, y0 + 0.5, a * 0.9, h * 0.45, { b: 0.12, d: 0.08, ic: renk.koyu, cer: renk.silme, esik: false });
  for (const [yuz, duz] of [['+Z', z + a], ['-Z', z - a]]) acikKemer(T, yuz, duz, x, y0 + 0.5, a * 0.9, h * 0.45, { b: 0.12, d: 0.08, ic: renk.koyu, cer: renk.silme, esik: false });
  T.kutu([x - a - 0.18, y0 + h - 0.05, z - a - 0.18], [x + a + 0.18, y0 + h + 0.3, z + a + 0.18], renk.silme, renk.silme);
  T.piramit(x, z, (a + 0.12) * Math.SQRT2, y0 + h + 0.3, y0 + h + 0.3 + kulahH, 4, renk.kulah, Math.PI / 4);
  T.silindir(x, z, 0.07, 0.03, y0 + h + 0.3 + kulahH - 0.1, y0 + h + 0.3 + kulahH + 0.7, 6, renk.silme);
}

// Çelik/metal kutu (cam ağında dokunun düz çelik şeridiyle; renk köşe renginden)
function celikKutu(G, mn, mx, col) { G.sabitUV = [0.01, 0.5]; G.kutu(mn, mx, col, col, true); G.sabitUV = null; }

// Ana taçkapı (doğu cephesi; kullanıcının fotoğrafı 2026-12-17): geniş sivri kemerli iki kademeli derin niş, iri mukarnas
// kavsara (alt sırasında sarkıtlar), yuvarlak kemerli kapı ve açık demir parmaklıklı kanatlar, iki yanda sütunçeli oymalı
// pano + oyma kuşak + kör niş dizili ayaklar, düz taç silmesi, üstte panjurlu metal koruma başlığı. Önü meydan kotunda
// (merdiven yok). +Z'ye bakar; y0 kapı eşiği.
function anaKapi(T, O, G, p) {
  const { cx, zIc, zOn, y0, renk } = p;
  const bY = 5.6, H = y0 + 12.6;                         // 11,2 m geniş, 12,6 m yüksek blok
  const dA = 3.0, dK = 1.18, dYs = y0 + 5.1;             // dış kemer: yarı açıklık, sivrilik, üzengi
  const iA = 2.3, iYs = y0 + 4.7;                        // iç kemer (bir kademe içeride)
  const zK = zOn - 0.6, zB = zOn - 2.7;                  // kademe yüzü, niş arka duvarı
  const kA = 1.2, kYs = y0 + 2.05;                       // kapı: 2,4 m açıklık, yarım daire kemer
  const tx0 = cx - bY, tx1 = cx + bY, gx0 = cx - kA, gx1 = cx + kA;
  const dTepe = dYs + kemerYuk(2 * dA, dK), iTepe = iYs + kemerYuk(2 * iA, dK), kTepe = kYs + kA;
  const D = renk.duvar;
  // ayaklar, kemer üstü dolgular
  T.kutu([tx0, y0, zIc], [cx - dA, H, zOn], D, renk.cati);
  T.kutu([cx + dA, y0, zIc], [tx1, H, zOn], D, renk.cati);
  T.kutu([cx - dA, dTepe, zK], [cx + dA, H, zOn], D, renk.cati);
  T.kutu([cx - dA, iTepe, zB], [cx + dA, dTepe, zK], D, D);
  // iç nişin yan duvarları (dış ve iç kemer arası, kademe yüzünün arkası)
  T.kutu([cx - dA, y0, zB], [cx - iA, iTepe, zK], D, D);
  T.kutu([cx + iA, y0, zB], [cx + dA, iTepe, zK], D, D);
  // arka duvar ve kapı geçidi (yarım daire kemerin köşeleri ön yüzde dolgu)
  T.kutu([cx - iA, y0, zIc], [gx0, iTepe, zB], D, D);
  T.kutu([gx1, y0, zIc], [cx + iA, iTepe, zB], D, D);
  T.kutu([gx0, kTepe, zIc], [gx1, iTepe, zB], D, D);
  const kemerYuzu = (a, ys, k, z, onYuz, icYuz) => { // ön yüz köşelikleri (kemer ile dikdörtgen arası) ve kemer içi
    const P = kemerCizgi(2 * a, ys - y0, true, k, 6).slice(2).map(([u, v]) => [cx + u, y0 + v]);
    const tepe = Math.max(...P.map((q) => q[1]));
    for (let i = 0; i < P.length - 1; i++) {
      const [ua, va] = P[i], [ub, vb] = P[i + 1];
      if (va < ys - 1e-3 && vb < ys - 1e-3) continue;
      if (onYuz) T.dortgenYon([ua, va, z], [ub, vb, z], [ub, tepe, z], [ua, tepe, z], D, [0, 0, 1]);
      if (icYuz) T.dortgenYon([ua, va, z], [ub, vb, z], [ub, vb, icYuz], [ua, va, icYuz], D, [cx - (ua + ub) / 2, ys - (va + vb) / 2, 0]);
    }
  };
  kemerYuzu(dA, dYs, dK, zOn, 1, zK);
  kemerYuzu(iA, iYs, dK, zK, 0, zB); // ön yüzü kademe şeridi (oyma) örter
  kemerYuzu(kA, kYs, 1.0, zB, 1, null);
  // kademe yüzü: dış ve iç kemer arasındaki oyma şerit (sövelerden kemer tepesine)
  const Pd = kemerCizgi(2 * dA, dYs - y0, true, dK, 6), Pi = kemerCizgi(2 * iA, iYs - y0, true, dK, 6);
  for (let i = 1; i < Pd.length; i++) {
    const j = (i + 1) % Pd.length;
    const a = [cx + Pi[i][0], y0 + Pi[i][1], zK], b = [cx + Pd[i][0], y0 + Pd[i][1], zK], c = [cx + Pd[j][0], y0 + Pd[j][1], zK], d = [cx + Pi[j][0], y0 + Pi[j][1], zK];
    if (j === 0) { O.dortgenYon([cx + Pi[i][0], y0 + Pi[i][1], zK], [cx + Pd[i][0], y0 + Pd[i][1], zK], [cx + Pd[i][0], y0, zK], [cx + Pi[i][0], y0, zK], renk.oyma, [0, 0, 1]); continue; }
    O.dortgenYon(a, b, c, d, renk.oyma, [0, 0, 1]);
  }
  // dış kemerin oyma çerçevesi (yere kadar), kapı çerçevesi ve kapı üstü kuşağı
  acikKemer(O, '+Z', zOn, cx, y0, 2 * dA, dYs - y0, { k: dK, b: 0.5, d: 0.12, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  acikKemer(O, '+Z', zB, cx, y0, 2 * kA, kYs - y0, { k: 1.0, b: 0.3, d: 0.12, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  yuzKutu(O, '+Z', zB, cx, -iA, iA, kTepe + 0.4, kTepe + 0.85, 0, 0.1, renk.oyma);
  // mukarnas kavsara ve alt sırasındaki sarkıtlar
  mukarnas(T, cx - iA, cx + iA, zB, zK - 0.05, iYs, dK * iA, y0 + 3.75, iTepe - 0.12, 8, renk.silme);
  for (let i = 0; i < 7; i++) {
    const x = cx - iA + 0.35 + i * ((2 * iA - 0.7) / 6), z = zB + 0.3 + (i % 2) * 0.25;
    T.kutu([x - 0.11, y0 + 3.35, z - 0.11], [x + 0.11, y0 + 3.78, z + 0.11], renk.silme, renk.silme, true);
  }
  // ayaklar: sütunçeler, alt oyma pano, oyma kuşak, sivri kemerli kör niş, üstte oyma kare
  for (const s of [-1, 1]) {
    const px = cx + s * (dA + 0.5 + (bY - dA - 0.5) / 2);
    T.kutu([Math.min(px - 1.12, px + 1.12), y0 - 0.25, zOn - 0.3], [px + 1.12, y0 + 0.42, zOn + 0.24], renk.silme, renk.silme);
    yuzKutu(O, '+Z', zOn, px, -0.5, 0.5, y0 + 0.75, y0 + 3.2, 0, 0.06, renk.oyma);
    acikKemer(T, '+Z', zOn, px, y0 + 0.75, 1.0, 2.45, { kemer: false, b: 0.13, d: 0.1, ic: renk.koyu, cer: renk.silme, esik: false, dolgu: false });
    for (const ox of [-0.86, 0.86]) {
      const sx = px + ox, sz = zOn + 0.14;
      T.silindir(sx, sz, 0.3, 0.27, y0 + 0.42, y0 + 0.75, 8, renk.silme, { ust: true });
      T.silindir(sx, sz, 0.16, 0.15, y0 + 0.75, y0 + 3.45, 10, renk.silme);
      T.silindir(sx, sz, 0.15, 0.3, y0 + 3.45, y0 + 3.72, 8, renk.silme, { ust: true });
    }
    yuzKutu(O, '+Z', zOn, px, -1.05, 1.05, y0 + 3.75, y0 + 4.35, 0, 0.12, renk.oyma);
    acikKemer(O, '+Z', zOn, px, y0 + 4.75, 1.15, 1.9, { k: 1.3, b: 0.2, d: 0.12, ic: renk.nisTas, cer: renk.oyma }); // içi oymalı taş
    yuzKutu(O, '+Z', zOn, px, -0.42, 0.42, y0 + 8.4, y0 + 9.25, 0, 0.07, renk.oyma);
  }
  // taç silmesi (düz, dişsiz)
  T.kutu([tx0 - 0.3, H - 0.5, zIc - 0.1], [tx1 + 0.3, H + 0.05, zOn + 0.35], renk.silme, renk.cati);
  // metal koruma başlığı: koyu panjur, açık gri dikey lameller, paslı kahverengi saçaklı dam
  const PAS = C(0.2, 0.09, 0.05), KOYU = C(0.09), ACIK = C(0.72);
  celikKutu(G, [tx0 + 0.15, H + 0.05, zIc + 0.4], [tx1 - 0.15, H + 1.35, zOn - 0.15], KOYU);
  for (let x = tx0 + 0.35; x <= tx1 - 0.3; x += 0.2) celikKutu(G, [x - 0.04, H + 0.1, zOn - 0.15], [x + 0.04, H + 1.3, zOn - 0.04], ACIK);
  for (const z of [zOn - 0.15, zIc + 0.4]) celikKutu(G, [tx0 + 0.1, H + 0.05, z - 0.06], [tx1 - 0.1, H + 0.2, z + 0.06], ACIK);
  celikKutu(G, [tx0 - 0.55, H + 1.35, zIc], [tx1 + 0.55, H + 1.58, zOn + 0.65], PAS);
  celikKutu(G, [tx0 - 0.62, H + 1.22, zOn + 0.55], [tx1 + 0.62, H + 1.62, zOn + 0.72], PAS);
  // açık demir parmaklıklı kapı kanatları (geçidin iki yanına yaslı)
  for (const s of [-1, 1]) {
    const x = s < 0 ? gx0 + 0.05 : gx1 - 0.05, z0 = zB - 1.25, z1 = zB - 0.08, yU = y0 + 2.0;
    const bar = (a, b) => celikKutu(G, [x - 0.03, a[1], Math.min(a[2], b[2])], [x + 0.03, b[1], Math.max(a[2], b[2])], KOYU);
    bar([0, y0, z0], [0, y0 + 0.07, z1]); bar([0, yU - 0.07, z0], [0, yU, z1]); bar([0, y0 + 1.0, z0], [0, y0 + 1.06, z1]);
    for (let k = 0; k <= 6; k++) { const z = z0 + (k * (z1 - z0)) / 6; bar([0, y0, z - 0.03], [0, yU, z + 0.03]); }
    for (let k = 1; k <= 7; k++) { const y = y0 + (k * 2.0) / 8; if (Math.abs(y - y0 - 1.03) < 0.1) continue; bar([0, y - 0.015, z0], [0, y + 0.015, z1]); }
  }
  return { tx0, tx1, gx0, gx1, zB, zOn };
}

// Serbest kemer dizisi (Z düzleminde, X boyunca x0..x1): n sivri kemer, aralarında sütun, iki yüz + kemer içi,
// üstte oyma yazıt kuşağı ve silme. Uçlar duvara dayanır. Sütun yerleri (çarpışma için) döner.
function kemerDizisi(T, O, z, x0, x1, n, y0, ys, yUst, kalin, k, renk) {
  const w = (x1 - x0) / n, a = w / 2 - 0.32, t = kalin / 2, sutunlar = [];
  for (let i = 0; i < n; i++) {
    const xc = x0 + (i + 0.5) * w, P = kemerCizgi(2 * a, ys - y0, true, k, 6).slice(2).map(([u, v]) => [xc + u, y0 + v]);
    for (let j = 0; j < P.length - 1; j++) {
      const [ua, va] = P[j], [ub, vb] = P[j + 1];
      T.dortgenYon([ua, va, z + t], [ub, vb, z + t], [ub, yUst, z + t], [ua, yUst, z + t], renk.duvar, [0, 0, 1]);
      T.dortgenYon([ua, va, z - t], [ub, vb, z - t], [ub, yUst, z - t], [ua, yUst, z - t], renk.duvar, [0, 0, -1]);
      T.dortgenYon([ua, va, z + t], [ub, vb, z + t], [ub, vb, z - t], [ua, va, z - t], renk.duvar, [xc - (ua + ub) / 2, ys - (va + vb) / 2, 0]);
    }
  }
  for (let i = 0; i <= n; i++) {
    const xs = x0 + i * w, uc = i === 0 || i === n;
    const xa = uc ? (i === 0 ? x0 : x1 - 0.32) : xs - 0.32, xb = uc ? (i === 0 ? x0 + 0.32 : x1) : xs + 0.32;
    T.kutu([xa, uc ? y0 : ys, z - t], [xb, yUst, z + t], renk.duvar, renk.duvar);
    if (uc) continue;
    sutunlar.push(xs);
    T.kutu([xs - 0.42, y0, z - 0.42], [xs + 0.42, y0 + 0.5, z + 0.42], renk.silme, renk.silme);
    T.silindir(xs, z, 0.27, 0.25, y0 + 0.5, ys - 0.5, 12, renk.silme);
    T.silindir(xs, z, 0.25, 0.44, ys - 0.5, ys - 0.05, 8, renk.silme, { ust: true });
    T.kutu([xs - 0.4, ys - 0.05, z - Math.max(0.4, t)], [xs + 0.4, ys + 0.12, z + Math.max(0.4, t)], renk.silme, renk.silme);
  }
  for (const s of [1, -1]) yuzKutu(O, s > 0 ? '+Z' : '-Z', z + s * t, (x0 + x1) / 2, -(x1 - x0) / 2 + 0.3, (x1 - x0) / 2 - 0.3, yUst - 0.95, yUst - 0.3, 0, 0.08, renk.oyma);
  T.kutu([x0, yUst, z - t - 0.12], [x1, yUst + 0.28, z + t + 0.12], renk.silme, renk.cati);
  return sutunlar;
}

// Sekizgen gövde yüzünde sivri kemerli kör niş (eğik yüz)
function egikNis(T, cx, cz, aci, apo, y0, w, h, col) {
  const n = [Math.sin(aci), 0, Math.cos(aci)], t = [Math.cos(aci), 0, -Math.sin(aci)];
  const P = kemerCizgi(w, h, true, 1.3).map(([u, v]) => [cx + n[0] * (apo + 0.03) + t[0] * u, y0 + v, cz + n[2] * (apo + 0.03) + t[2] * u]);
  let mx = 0, my = 0, mz = 0; for (const q of P) { mx += q[0]; my += q[1]; mz += q[2]; } const M = [mx / P.length, my / P.length, mz / P.length];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nn = T._nor(M, a, b);
    if (nn[0] * n[0] + nn[2] * n[2] < 0) T.ucgen(M, b, a, col); else T.ucgen(M, a, b, col);
  }
}

export function sarayKur(saray, zemin, malzeme, PALET, { mobil = false } = {}) {
  if (!saray?.dis?.length) return null;

  const { cx, cz, yAvlu, kaideDerin, xx, xz, zx, zz } = yerlesimBul(saray.dis[0], zemin);
  const dunyaya = (lx, lz) => [cx + lx * xx + lz * zx, cz + lx * xz + lz * zz];
  const yerele = (wx, wz) => { const dx = wx - cx, dz = wz - cz; return [dx * xx + dz * xz, dx * zx + dz * zz]; };
  const zeminYerel = (lx, lz) => { const [wx, wz] = dunyaya(lx, lz); return zemin.y(wx, wz) - yAvlu; };

  // Renkler (köşe rengi × doku). Taş dokusu krem/bal rengini taşır; köşe rengi tonu verir.
  // Taş tonu: kullanıcının kapı fotoğrafında güneş alan taş ≈ rgb(207,152,80) (koyu bal/amber); TON doğrusal çarpan
  const TON = [0.84, 0.6, 0.32], tt = (r, g, b) => C(r * TON[0], g * TON[1], b * TON[2]);
  const renk = {
    duvar: tt(1.0, 0.89, 0.74), silme: tt(1.0, 0.92, 0.8), cati: tt(0.7, 0.6, 0.48), koyu: C(0.05, 0.045, 0.04), nis: C(0.42, 0.31, 0.21),
    kubbe: C(0.86, 0.52, 0.43), kirmizi: C(0.5, 0.23, 0.17), kulah: C(0.66, 0.38, 0.3), oyma: tt(1.0, 0.9, 0.76), nisTas: tt(0.78, 0.68, 0.56),
  };
  const T = new Ag(OLCEK.tas, { ao: true });   // kesme taş
  const M = new Ag(OLCEK.moloz, { ao: false }); // moloz taş (kaide, sur)
  const O = new Ag(OLCEK.oyma);                 // oyma kuşaklar, mukarnas
  const Dz = new Ag(OLCEK.doseme);              // avlu döşemesi
  const G = new Ag(OLCEK.cam);                  // cam koruma çatıları
  const K = new Ag(1);                          // kaya, çim (dokusuz, düz gölgeli)
  const MR = C(1.0), MR2 = C(0.84), BEYAZ = C(1.0);

  // Yerleşim (OSM relation 1382693'ten 115 × 50'ye oranlı; cami kuzey cephesinde)
  const av1 = [-10.5, 15.5, 26.0, 54.5]; // 1. avlu X, Z
  const av2 = [-3.0, 9.0, -16.0, 14.5];  // 2. avlu
  const cami = [9.0, X1, -16.0, -4.0];   // son cemaat yeri X 9..13, harim X 13..25
  const hav = [-9, 3, -46, -30];         // haremin ortasındaki üstü açık Tören (muayede) Salonu; uyduda cam çatının boşluğu
  const hz1 = -16, haremKot = 0.8, hHarem = 12.6, hKanat = 10.0, hGuney1 = 7.5, hDis = 7.6, hCami = 11.2, hAra = 12.2;

  // 0) Doğu kotu: ana kapı ve 1. avlu meydanla aynı kotta (merdiven yok; arazi verisi sırtı yumuşattığından kapı önü avludan
  //    ~2,5–3 m aşağıda). 1. avlu batıya doğru hafifçe yükselir (yB), aradaki fark 2. kapı geçidinde rampayla alınır.
  let yD = Math.min(-0.3, zeminYerel(3.2, Z1 + 3.5) + 0.4); // meydan döşemesi: arazi + 0,4 (saray-cevre.js)
  for (let X = av1[0]; X <= av1[1]; X += 3) for (const Z of [48, 51, 54]) yD = Math.max(yD, zeminYerel(X, Z) + 0.25);
  let yB = yD;
  for (let X = av1[0]; X <= av1[1]; X += 2.5) for (let Z = av1[2]; Z <= av1[3]; Z += 2.5) {
    const w = (av1[3] - Z) / (av1[3] - av1[2]), t = zeminYerel(X, Z) + 0.25;
    if (t > yD && w > 0.05) yB = Math.max(yB, yD + (t - yD) / w);
  }
  yB = Math.min(0, yB);
  const av1Y = (Z) => yD + (yB - yD) * Math.max(0, Math.min(1, (av1[3] - Z) / (av1[3] - av1[2])));

  // 1) Kaide (moloz, kayalık sırta gömülü) ve dış cephe taban kuşağı
  const kaideAlt = -Math.min(kaideDerin, 7);
  M.kutu([X0 - 0.35, kaideAlt, Z0 - 0.35], [X1 + 0.35, -0.05, av2[3]], MR, null);
  M.kutu([X0 - 0.35, kaideAlt, av2[3]], [X1 + 0.35, yD - 0.05, Z1 + 0.35], MR, null);
  for (const [yuz, duz, a0, a1, yk] of [['+X', X1, Z0, av2[3], 0], ['+X', X1, av2[3], Z1, yD], ['-X', X0, Z0, av2[3], 0], ['-X', X0, av2[3], Z1, yD], ['-Z', Z0, X0, X1, 0], ['+Z', Z1, X0, -2.6, yD], ['+Z', Z1, 9.0, X1, yD]])
    kusak(T, yuz, duz, a0 - (a0 === Z0 || a0 === X0 ? 0.35 : 0), a1 + (a1 === Z1 || a1 === X1 ? 0.35 : 0), yk - 0.6, yk + 0.55, 0.42, tt(0.84, 0.72, 0.58));
  // uçurum tarafında payandalar

  // 2) Avlu döşemeleri ve geçitler
  const egimli = (x0, x1, z0, z1, ya, yb) => { // z0'da ya, z1'de yb kotlu eğik döşeme (üst yüz)
    Dz.dortgenYon([x0, ya, z0], [x1, ya, z0], [x1, yb, z1], [x0, yb, z1], BEYAZ, [0, 1, 0]);
  };
  egimli(av1[0], av1[1], av1[2], av1[3], yB, yD);
  Dz.kutu([av2[0], -0.4, av2[2]], [av2[1], 0, av2[3]], BEYAZ);
  egimli(1.0, 5.0, av2[3], av1[2], 0, yB);
  Dz.kutu([0.4, yB - 0.4, av1[2]], [5.6, yB, av1[2] + 1.65], BEYAZ);
  Dz.kutu([-3, 0, hz1], [9, haremKot, hz1 + 1.2], BEYAZ); // harem önü sekisi (+0,8)
  for (let b = 0; b < 3; b++) Dz.kutu([0.8, 0, hz1 + 1.2 + b * 0.55], [5.2, haremKot * ((3 - b) / 3), hz1 + 1.75 + b * 0.55], BEYAZ);
  Dz.kutu([hav[0], haremKot - 0.4, hav[2]], [hav[1], haremKot, hav[3]], BEYAZ);

  // 3) Harem (+0,8 m kot), en yüksek batı kütlesi. İçi gezilebilir (adım 1): harem kapısı → giriş holü → koridor →
  //    üstü açık, sütunlu ve kemerli Tören Salonu (kaynaklar: Küre Ansiklopedisi, Archnet: haremin ortasında dikdörtgen,
  //    üç kemerli bölüm; sarayın en süslü yeri, kemerlerinde yazıtlar). Kalan kütleler şimdilik dolu (odalar sonraki adım).
  //    Adım 2: salonun kuzeyinde ve batısında koridorlar, arkalarında ocaklı odalar (Küre: "kuzey ve batısındaki
  //    koridorların arkasında çok sayıda dikdörtgen mekân"). Odaların üstü açık, yukarıda cam çatı (bugünkü saray gibi).
  let mkxOrta = [-20.5, -40.0], hamamGobek = null;
  const hol = [0, 6, -24, -17.5], kor = [0, 3, -30, -24]; // giriş holü, salona giden koridor (X, Z)
  const NX0 = 10, NX1 = X1 - 1.6, WZ0 = Z0 + 1.6, WZ1 = -51;  // kuzey odaları X aralığı, batı odaları Z aralığı (dış duvar 1,6 m)
  const ODA_N = [[WZ0, -45], [-44, -36.5], [-35.5, -28], [-27, -19.5]]; // kuzey odaları (Z), kuzey koridoru X 6..9
  const ODA_W = [[hav[0], -3.5], [-2.5, 3], [4, 9]];                       // batı odaları (X), batı koridoru Z -50..-47
  T.kutu([X0, 0, Z0], [X1, haremKot, hz1], renk.duvar, null);
  Dz.kutu([X0, haremKot - 0.4, Z0], [X1, haremKot, hz1], BEYAZ);
  const haremDolu = [ // [x0, x1, z0, z1]: içi dolu kütleler ve duvarlar (çarpışma da bunlardan)
    [NX1, X1, Z0, hz1], [X0, NX1, Z0, WZ0], [hav[0], kor[0], hav[3], hz1],
    // güney şeridi (adım 3): dış duvar, batı ucu (kiler), mutfak-hamam arası ve doğu ucu dolu
    [X0, -23.4, WZ0, hz1], [-23.4, -10, WZ0, -50], [-23.4, -13.5, -50, -46], [-23.4, -13.5, -34, -32.4], [-23.4, -13.5, -22.5, -20], [-23.4, -10, -20, hz1],
    [kor[0], 1.75, hol[3], hz1], [4.25, 6, hol[3], hz1], [6, 9, -19, hz1], [9, NX1, -19.5, hz1], [3, 6, -47, -24],
    [-3.5, -2.5, WZ0, WZ1], [3, 4, WZ0, WZ1], [NX0, NX1, -45, -44], [NX0, NX1, -36.5, -35.5], [NX0, NX1, -28, -27],
  ];
  for (const [a0, a1, b0, b1] of haremDolu) T.kutu([a0, haremKot, b0], [a1, hHarem, b1], renk.duvar, renk.cati);
  // kapılı duvar: eksen 'x' → X boyunca a0..a1, kalınlık Z s0..s1; 'z' → Z boyunca, kalınlık X s0..s1; kapılar [merkez, en]
  const kapiliDuvar = (eksen, s0, s1, a0, a1, kapilar, kH = 3.0) => {
    const kutular = [], yk = haremKot + kH;
    const kutu = (b0, b1, ya) => { if (b1 - b0 < 1e-3) return; if (eksen === 'x') T.kutu([b0, ya, s0], [b1, hHarem, s1], renk.duvar, renk.cati); else T.kutu([s0, ya, b0], [s1, hHarem, b1], renk.duvar, renk.cati); };
    const yuzler = eksen === 'x' ? [['+Z', s1], ['-Z', s0]] : [['+X', s1], ['-X', s0]];
    let bas = a0;
    for (const [m, w] of [...kapilar].sort((p, q) => p[0] - q[0])) {
      kutu(bas, m - w / 2, haremKot); kutular.push(eksen === 'x' ? [bas, m - w / 2, s0, s1] : [s0, s1, bas, m - w / 2]);
      kutu(m - w / 2, m + w / 2, yk);
      for (const [yuz, duz] of yuzler) acikKemer(T, yuz, duz, m, haremKot, w, kH, { kemer: false, b: 0.2, d: 0.1, ic: renk.koyu, cer: renk.silme, esik: false, dolgu: false });
      bas = m + w / 2;
    }
    kutu(bas, a1, haremKot); kutular.push(eksen === 'x' ? [bas, a1, s0, s1] : [s0, s1, bas, a1]);
    return kutular;
  };
  const kapiKutular = [
    ...kapiliDuvar('z', 9, NX0, WZ0, -19.5, [[-47.5, 1.4], [-40.25, 1.4], [-31.75, 1.4], [-23.25, 1.4]]), // kuzey koridoru → odalar
    ...kapiliDuvar('x', WZ1, -50, hav[0], 9, ODA_W.map(([a, b]) => [(a + b) / 2, 1.4])),                // batı koridoru → odalar
    ...kapiliDuvar('x', -47, hav[2], hav[0], 3, [[-3, 2.0]], 3.6),                                     // batı koridoru → salon
  ];
  // iç pencereler: dıştaki pencerelerin içeriden aydınlık yüzü (cam ağında, gün ışığını yansıtır) ve taş çerçevesi
  const CAMI = C(1.0);
  const icPencere = (yuz, duz, m, v0, w, h, kemer) => {
    acikKemer(T, yuz, duz, m, v0, w, h, { kemer, b: 0.2, d: 0.12, ic: renk.koyu, cer: renk.silme, dolgu: false });
    const P = kemerCizgi(w, h, kemer, 1.3), n = P.length; let cu = 0, cv = 0; for (const q of P) { cu += q[0]; cv += q[1]; } cu /= n; cv /= n;
    const N = (q) => yuzNokta(yuz, duz, m, q[0], v0 + q[1], 0.03), U = (q) => [0.06 + 0.88 * (q[0] / w + 0.5), 0.06 + 0.88 * (q[1] / (h + w))];
    for (let i = 0; i < n; i++) G.ucgen(N([cu, cv]), N(P[i]), N(P[(i + 1) % n]), CAMI, [U([cu, cv]), U(P[i]), U(P[(i + 1) % n])]);
  };
  // ocak: ocak taşı, sivri kemerli ocak ağzı, oymalı raf, yukarı daralan sıvalı külah (altı isli) ve baca
  const SIVA = tt(1.08, 1.1, 1.18), IS = C(0.16, 0.13, 0.1), ISH = C(0.34, 0.27, 0.21);
  const ocak = (yuz, duz, m) => {
    const y = haremKot, Y = (u, v, d) => yuzNokta(yuz, duz, m, u, y + v, d), Yn = (du, dv, dd) => yuzYon(yuz, du, dv, dd);
    yuzKutu(T, yuz, duz, m, -1.25, 1.25, y, y + 0.16, 0, 0.9, renk.silme);
    acikKemer(T, yuz, duz, m, y + 0.16, 1.3, 0.95, { k: 1.3, b: 0.26, d: 0.36, ic: renk.koyu, cer: renk.silme, esik: false });
    yuzKutu(O, yuz, duz, m, -1.2, 1.2, y + 2.0, y + 2.32, 0, 0.78, renk.oyma);
    const w0 = 1.12, w1 = 0.36, h0 = 2.32, h1 = 5.1, d0 = 0.72, d1 = 0.3;
    T.dortgenYon(Y(-w0, h0, d0), Y(w0, h0, d0), Y(w1, h1, d1), Y(-w1, h1, d1), SIVA, Yn(0, 0.3, 1));
    T.dortgenYon(Y(-w0, h0, 0), Y(-w0, h0, d0), Y(-w1, h1, d1), Y(-w1, h1, 0), SIVA, Yn(-1, 0.2, 0));
    T.dortgenYon(Y(w0, h0, d0), Y(w0, h0, 0), Y(w1, h1, 0), Y(w1, h1, d1), SIVA, Yn(1, 0.2, 0));
    T.dortgenYon(Y(-w0 * 0.92, h0 + 0.02, d0 + 0.012), Y(w0 * 0.92, h0 + 0.02, d0 + 0.012), Y(w0 * 0.8, h0 + 0.55, d0 * 0.9 + 0.012), Y(-w0 * 0.8, h0 + 0.55, d0 * 0.9 + 0.012), ISH, Yn(0, 0.3, 1)); // is
    yuzKutu(T, yuz, duz, m, -w1, w1, y + h1, y + 8.2, 0, d1, SIVA);
    yuzKutu(T, yuz, duz, m, -w1 - 0.1, w1 + 0.1, y + 8.2, y + 8.45, 0, d1 + 0.08, renk.silme);
  };
  // yıkılmış üst kat döşemesinin izi: taş silme ve sıra kiriş delikleri (oda duvarlarını ikiye böler)
  const katIzi = (yuz, duz, a0, a1) => {
    kusak(T, yuz, duz, a0, a1, haremKot + 4.7, haremKot + 4.95, 0.16, renk.silme);
    const k = Math.floor((a1 - a0 - 0.6) / 0.95);
    for (let i = 0; i < k; i++) acikKemer(T, yuz, duz, a0 + 0.6 + i * 0.95, haremKot + 4.3, 0.24, 0.24, { kemer: false, ic: IS, ust: false, esik: false });
  };
  const pencMerkez = (a0, a1, adim) => { const k = Math.floor((a1 - a0) / adim), b = (a0 + a1) / 2 - ((k - 1) * adim) / 2; return Array.from({ length: k }, (_, i) => b + i * adim); };
  const kuzeyPenc = pencMerkez(Z0 + 2, hz1 - 2.5, 3.9), batiPenc = pencMerkez(X0 + 2, X1 - 2, 4.0);
  const nis = (yuz, duz, m) => acikKemer(T, yuz, duz, m, haremKot + 0.9, 0.9, 1.5, { kemer: false, b: 0.13, d: 0.08, ic: renk.nis, cer: renk.silme }); // dolap nişi
  ODA_N.forEach(([z0, z1], i) => {
    for (const zc of kuzeyPenc) if (zc > z0 + 0.9 && zc < z1 - 0.9) { icPencere('-X', NX1, zc, haremKot + 2.2, 1.0, 1.5, false); icPencere('-X', NX1, zc, haremKot + 6.2, 1.3, 2.1, true); }
    if (i === 0) for (const xc of batiPenc) if (xc > NX0 + 0.9 && xc < NX1 - 0.9) { icPencere('+Z', WZ0, xc, haremKot + 2.2, 1.0, 1.5, false); icPencere('+Z', WZ0, xc, haremKot + 6.2, 1.3, 2.1, true); }
    ocak('-Z', z1, (NX0 + NX1) / 2);
    const kz = [-47.5, -40.25, -31.75, -23.25][i];
    for (const d of [-2.0, 2.0]) if (kz + d > z0 + 0.8 && kz + d < z1 - 0.8) nis('+X', NX0, kz + d);
    katIzi('-X', NX1, z0, z1); katIzi('+X', NX0, z0, z1); katIzi('+Z', z0, NX0, NX1); katIzi('-Z', z1, NX0, NX1);
  });
  for (const [x0, x1] of ODA_W) {
    for (const xc of batiPenc) if (xc > x0 + 0.9 && xc < x1 - 0.9) { icPencere('+Z', WZ0, xc, haremKot + 2.2, 1.0, 1.5, false); icPencere('+Z', WZ0, xc, haremKot + 6.2, 1.3, 2.1, true); }
    ocak('+X', x0, (WZ0 + WZ1) / 2);
    katIzi('+Z', WZ0, x0, x1); katIzi('-Z', WZ1, x0, x1); katIzi('+X', x0, WZ0, WZ1); katIzi('-X', x1, WZ0, WZ1);
  }
  // koridorlar: kör nişler ve oyma kuşak
  dizi(T, '+X', 6, -46.6, -24.4, 3.6, haremKot + 0.3, 1.4, 2.4, { b: 0.2, d: 0.18, ic: renk.nis, cer: renk.silme });
  for (const [yuz, duz, a0, a1] of [['+X', 6, -47, -24], ['-X', 9, -50, -19], ['+Z', -50, hav[0], 9], ['-Z', -47, hav[0], 3]])
    kusak(O, yuz, duz, a0, a1, haremKot + 4.2, haremKot + 4.8, 0.1, renk.oyma);

  // ---- Adım 3: güney yanı (Küre: "güneyinde hamam, mutfak, tuvalet, servis odaları"): servis koridoru, mutfak, hamam ----
  const MUT = [-23.4, -13.5, -46, -34], HAM = [-23.4, -13.5, -32.4, -22.5]; // X, Z
  kapiKutular.push(
    ...kapiliDuvar('z', -10, hav[0], WZ0, hz1, [[-48.5, 1.6]]),                    // batı koridoru → servis koridoru
    ...kapiliDuvar('z', -13.5, -12.5, -50, -20, [[-40, 1.8], [-27.5, 1.4]], 3.2),  // servis koridoru → mutfak, hamam
  );
  for (const [yuz, duz, a0, a1] of [['+X', -12.5, -50, -20], ['-X', -10, -50, -20]]) kusak(O, yuz, duz, a0, a1, haremKot + 4.2, haremKot + 4.8, 0.1, renk.oyma);
  // yüzey üstüne köşe renkli örtü (is, mermer kaplama): yüz, düzlem, u aralığı, v aralığı, alt ve üst renk
  const ortu = (ag, yuz, duz, a0, a1, v0, v1, cAlt, cUst) => {
    const m = (a0 + a1) / 2, L = Math.abs(a1 - a0) / 2, N = (u, v) => yuzNokta(yuz, duz, m, u, v, 0.025);
    ag.dortgenRenkli(N(-L, v0), N(L, v0), N(L, v1), N(-L, v1), cAlt, cAlt, cUst, cUst);
  };
  // Mutfak (~119 m²): örtüsü birbirini kesen dört büyük kemer (Küre: "dört büyük kemerin karşılıklı kurulması"),
  // ortada baca feneri boşluğu; duvarlar isten kararmış (kaynak: 1,5 cm kurum), büyük ocaklar, kazanlar, tezgâh
  const yTavan = haremKot + 8.3, fx0 = -20.1, fx1 = -16.8, fz0 = -42, fz1 = -38; // fener boşluğu
  T.kutu([MUT[0], yTavan, MUT[2]], [fx0, hHarem, MUT[3]], renk.duvar, renk.cati);
  T.kutu([fx1, yTavan, MUT[2]], [MUT[1], hHarem, MUT[3]], renk.duvar, renk.cati);
  T.kutu([fx0, yTavan, MUT[2]], [fx1, hHarem, fz0], renk.duvar, renk.cati);
  T.kutu([fx0, yTavan, fz1], [fx1, hHarem, MUT[3]], renk.duvar, renk.cati);
  const ISLI = C(0.14, 0.11, 0.08), YARI = C(0.42, 0.33, 0.25);
  // tavanın altı (isli) ve tek kemer: eksen 'x' → X boyunca a0..a1 açıklık, Z düzleminde; 'z' → Z boyunca, X düzleminde
  for (const [a0, a1, b0, b1] of [[MUT[0], fx0, MUT[2], MUT[3]], [fx1, MUT[1], MUT[2], MUT[3]], [fx0, fx1, MUT[2], fz0], [fx0, fx1, fz1, MUT[3]]])
    T.dortgenYon([a0, yTavan - 0.02, b0], [a1, yTavan - 0.02, b0], [a1, yTavan - 0.02, b1], [a0, yTavan - 0.02, b1], ISLI, [0, -1, 0]);
  const buyukKemer = (eksen, sabit, a0, a1, kalin) => {
    const a = (a1 - a0) / 2, c = (a0 + a1) / 2, ys = haremKot + 2.0, t = kalin / 2;
    const Q = (u, y, w) => (eksen === 'x' ? [u, y, w] : [w, y, u]), D = (du, dy, dw) => (eksen === 'x' ? [du, dy, dw] : [dw, dy, du]);
    const P = kemerCizgi(2 * a, ys - haremKot, true, 1.04, 8).slice(2).map(([u, v]) => [c + u, haremKot + v]);
    for (let j = 0; j < P.length - 1; j++) {
      const [ua, va] = P[j], [ub, vb] = P[j + 1];
      T.dortgenYon(Q(ua, va, sabit + t), Q(ub, vb, sabit + t), Q(ub, yTavan, sabit + t), Q(ua, yTavan, sabit + t), YARI, D(0, 0, 1));
      T.dortgenYon(Q(ua, va, sabit - t), Q(ub, vb, sabit - t), Q(ub, yTavan, sabit - t), Q(ua, yTavan, sabit - t), YARI, D(0, 0, -1));
      T.dortgenYon(Q(ua, va, sabit + t), Q(ub, vb, sabit + t), Q(ub, vb, sabit - t), Q(ua, va, sabit - t), ISLI, D(c - (ua + ub) / 2, ys - (va + vb) / 2, 0));
    }
    for (const u of [a0, a1]) { const k0 = Math.min(u, u + (u === a0 ? 0.5 : -0.5)), k1 = Math.max(u, u + (u === a0 ? 0.5 : -0.5)); const p = Q(k0, haremKot, sabit - t - 0.15), q = Q(k1, ys, sabit + t + 0.15); T.kutu([Math.min(p[0], q[0]), haremKot, Math.min(p[2], q[2])], [Math.max(p[0], q[0]), ys, Math.max(p[2], q[2])], YARI, YARI); }
  };
  buyukKemer('x', fz0, MUT[0], MUT[1], 0.9); buyukKemer('x', fz1, MUT[0], MUT[1], 0.9);
  buyukKemer('z', fx0, MUT[2], MUT[3], 0.9); buyukKemer('z', fx1, MUT[2], MUT[3], 0.9);
  // isli duvarlar: altta taş rengine yakın, yukarı doğru kurum
  for (const [yuz, duz, a0, a1] of [['+X', MUT[0], MUT[2], MUT[3]], ['-X', MUT[1], MUT[2], MUT[3]], ['+Z', MUT[2], MUT[0], MUT[1]], ['-Z', MUT[3], MUT[0], MUT[1]]]) {
    ortu(T, yuz, duz, a0, a1, haremKot, haremKot + 2.6, YARI, C(0.26, 0.2, 0.15));
    ortu(T, yuz, duz, a0, a1, haremKot + 2.6, yTavan, C(0.26, 0.2, 0.15), ISLI);
  }
  // fener bacası (tavandan dama, içi isli) — dış fener mkx/mkz'de
  for (const [yuz, duz, a0, a1] of [['+X', fx0, fz0, fz1], ['-X', fx1, fz0, fz1], ['+Z', fz0, fx0, fx1], ['-Z', fz1, fx0, fx1]]) ortu(T, yuz, duz, a0, a1, yTavan, hHarem, ISLI, YARI);
  // iki büyük ocak (batı duvarı): yükseltilmiş ocak sekisi, kemerli ocak ağzı, isli davlumbaz ve baca; üstünde bakır kazan
  const BAKIR = C(0.3, 0.12, 0.04); // bakır (metal cam ağında: koyu ton, yansıma onu açar)
  for (const xc of [-20.6, -16.3]) {
    const Y = (u, v, d) => yuzNokta('+Z', MUT[2], xc, u, haremKot + v, d);
    yuzKutu(T, '+Z', MUT[2], xc, -1.6, 1.6, haremKot, haremKot + 0.45, 0, 1.25, YARI);
    acikKemer(T, '+Z', MUT[2], xc, haremKot + 0.45, 2.3, 1.2, { k: 1.25, b: 0.3, d: 0.5, ic: renk.koyu, cer: YARI, esik: false });
    T.dortgenYon(Y(-1.6, 3.0, 1.2), Y(1.6, 3.0, 1.2), Y(0.6, 6.2, 0.45), Y(-0.6, 6.2, 0.45), ISLI, [0, 0.3, 1]);
    T.dortgenYon(Y(-1.6, 3.0, 0), Y(-1.6, 3.0, 1.2), Y(-0.6, 6.2, 0.45), Y(-0.6, 6.2, 0), ISLI, [-1, 0.2, 0]);
    T.dortgenYon(Y(1.6, 3.0, 1.2), Y(1.6, 3.0, 0), Y(0.6, 6.2, 0), Y(0.6, 6.2, 0.45), ISLI, [1, 0.2, 0]);
    T.dortgenYon(Y(-1.6, 3.0, 0), Y(1.6, 3.0, 0), Y(1.6, 3.0, 1.2), Y(-1.6, 3.0, 1.2), ISLI, [0, -1, 0]);
    yuzKutu(T, '+Z', MUT[2], xc, -0.6, 0.6, haremKot + 6.2, yTavan, 0, 0.45, ISLI);
    G.sabitUV = [0.01, 0.5];
    G.silindir(xc, MUT[2] + 0.75, 0.55, 0.62, haremKot + 0.45, haremKot + 1.15, 14, BAKIR, { altK: true });
    G.silindir(xc, MUT[2] + 0.75, 0.64, 0.64, haremKot + 1.15, haremKot + 1.22, 14, BAKIR, { ust: true });
    G.sabitUV = null;
  }
  // güney duvarı boyunca taş tezgâh (oyuk teknelerle) ve alt pencereler
  T.kutu([MUT[0], haremKot, MUT[2] + 2.2], [MUT[0] + 0.85, haremKot + 0.9, MUT[3] - 1.2], YARI, renk.silme);
  for (let z = MUT[2] + 3.5; z < MUT[3] - 2; z += 2.6) Dz.kutu([MUT[0] + 0.15, haremKot + 0.82, z - 0.5], [MUT[0] + 0.7, haremKot + 0.92, z + 0.5], C(0.35, 0.32, 0.29));
  for (const zc of kuzeyPenc) if (zc > MUT[2] + 0.9 && zc < MUT[3] - 0.9) icPencere('+X', MUT[0], zc, haremKot + 2.2, 1.0, 1.5, false);
  mkxOrta = [(fx0 + fx1) / 2, (fz0 + fz1) / 2];

  // Hamam (sıcaklık): mermer kaplı alt duvarlar, kubbe (iç yüz) ve köşe geçişleri, kubbede fil gözleri, göbek taşı, kurnalar
  const hcx = (HAM[0] + HAM[1]) / 2, hcz = (HAM[2] + HAM[3]) / 2, hr = (HAM[1] - HAM[0]) / 2, hys = haremKot + 4.6, hH = hr * 0.92;
  const MERMER = C(1.32, 1.3, 1.26), SIVAB = tt(1.2, 1.22, 1.3);
  Dz.dortgenYon([HAM[0], haremKot + 0.012, HAM[2]], [HAM[1], haremKot + 0.012, HAM[2]], [HAM[1], haremKot + 0.012, HAM[3]], [HAM[0], haremKot + 0.012, HAM[3]], MERMER, [0, 1, 0]);
  for (const [yuz, duz, a0, a1] of [['+X', HAM[0], HAM[2], HAM[3]], ['-X', HAM[1], HAM[2], HAM[3]], ['+Z', HAM[2], HAM[0], HAM[1]], ['-Z', HAM[3], HAM[0], HAM[1]]]) {
    ortu(Dz, yuz, duz, a0, a1, haremKot, haremKot + 2.1, MERMER, MERMER);
    ortu(T, yuz, duz, a0, a1, haremKot + 2.1, hys + 0.02, SIVAB, SIVAB);
    kusak(T, yuz, duz, a0, a1, haremKot + 2.1, haremKot + 2.3, 0.08, renk.silme);
    dizi(T, yuz, duz, a0 + 0.6, a1 - 0.6, 3.2, haremKot + 2.6, 0.9, 1.3, { b: 0.14, d: 0.1, ic: renk.nis, cer: renk.silme }); // sabunluk nişleri
  }
  const KN = 28, KH = 9;
  const kp = (i, j) => { const t = (Math.PI / 2) * (j / KH), a = (2 * Math.PI * i) / KN, rr = hr * Math.pow(Math.cos(t), 0.9); return [hcx + rr * Math.sin(a), hys + hH * Math.sin(t), hcz + rr * Math.cos(a)]; };
  for (let j = 0; j < KH; j++) for (let i = 0; i < KN; i++) {
    if (j === KH - 1) T.ucgen(kp(i + 1, j), kp(i, j), [hcx, hys + hH, hcz], SIVAB);
    else T.dortgen(kp(i + 1, j), kp(i, j), kp(i, j + 1), kp(i + 1, j + 1), SIVAB);
  }
  for (let i = 0; i < KN; i++) { // köşe geçişleri: kare oda ile kubbe tabanı arası
    const a0 = (2 * Math.PI * i) / KN, a1 = (2 * Math.PI * (i + 1)) / KN;
    const kare = (a) => { const t = hr / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); return [hcx + t * Math.sin(a), hys, hcz + t * Math.cos(a)]; };
    T.dortgenYon(kp(i, 0), kp(i + 1, 0), kare(a1), kare(a0), SIVAB, [0, -1, 0]);
  }
  kusak(T, '+X', HAM[0], HAM[2], HAM[3], hys - 0.25, hys, 0.12, renk.silme); kusak(T, '-X', HAM[1], HAM[2], HAM[3], hys - 0.25, hys, 0.12, renk.silme);
  kusak(T, '+Z', HAM[2], HAM[0], HAM[1], hys - 0.25, hys, 0.12, renk.silme); kusak(T, '-Z', HAM[3], HAM[0], HAM[1], hys - 0.25, hys, 0.12, renk.silme);
  for (const [tt0, adet] of [[0.38, 10], [0.62, 7], [0.82, 4]]) for (let k = 0; k < adet; k++) { // fil gözleri (kubbede cam)
    const a = (2 * Math.PI * (k + 0.5 * tt0)) / adet, t = (Math.PI / 2) * tt0, rr = hr * Math.pow(Math.cos(t), 0.9) - 0.03;
    const p = [hcx + rr * Math.sin(a), hys + hH * Math.sin(t) - 0.03, hcz + rr * Math.cos(a)];
    const nx = p[0] - hcx, ny = (p[1] - hys) * (hr / hH), nz = p[2] - hcz, L = Math.hypot(nx, ny, nz);
    const n = [nx / L, ny / L, nz / L], e1 = [Math.cos(a), 0, -Math.sin(a)], e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    const q = (ang) => [p[0] + 0.17 * (Math.cos(ang) * e1[0] + Math.sin(ang) * e2[0]), p[1] + 0.17 * (Math.cos(ang) * e1[1] + Math.sin(ang) * e2[1]), p[2] + 0.17 * (Math.cos(ang) * e1[2] + Math.sin(ang) * e2[2])];
    G.sabitUV = [0.5, 0.5];
    for (let s6 = 0; s6 < 6; s6++) G.ucgen(p, q((s6 * Math.PI) / 3), q(((s6 + 1) * Math.PI) / 3), C(1.4));
    G.sabitUV = null;
  }
  // göbek taşı (sekizgen mermer seki) ve duvar diplerinde kurnalar
  Dz.silindir(hcx, hcz, 1.75, 1.75, haremKot, haremKot + 0.45, 8, MERMER, { ust: true, kayma: Math.PI / 8 });
  for (const [yuz, duz, a0, a1] of [['+X', HAM[0], HAM[2], HAM[3]], ['-X', HAM[1], HAM[2], HAM[3]], ['+Z', HAM[2], HAM[0], HAM[1]]]) {
    const m = (a0 + a1) / 2;
    for (const off of [-2.2, 2.2]) {
      yuzKutu(Dz, yuz, duz, m + off, -0.4, 0.4, haremKot, haremKot + 0.75, 0, 0.5, MERMER);
      yuzKutu(Dz, yuz, duz, m + off, -0.28, 0.28, haremKot + 0.75, haremKot + 0.78, 0.1, 0.42, C(0.55, 0.55, 0.56));
    }
  }
  hamamGobek = [hcx, hcz];
  const pAlt = { kemer: false, b: 0.2, d: 0.15, ic: renk.koyu, cer: renk.silme };
  const pUst = { b: 0.24, d: 0.17, ic: renk.koyu, cer: renk.silme };
  for (const [yuz, duz] of [['+X', X1], ['-X', X0]]) {
    dizi(T, yuz, duz, Z0 + 2, hz1 - 2.5, 3.9, haremKot + 2.2, 1.0, 1.5, pAlt);
    dizi(T, yuz, duz, Z0 + 2, hz1 - 2.5, 3.9, haremKot + 6.2, 1.3, 2.1, pUst);
  }
  dizi(T, '-Z', Z0, X0 + 2, X1 - 2, 4.0, haremKot + 2.2, 1.0, 1.5, pAlt);
  dizi(T, '-Z', Z0, X0 + 2, X1 - 2, 4.0, haremKot + 6.2, 1.3, 2.1, pUst);
  // Tören Salonu duvarları: altta sütunçeli kör kemerler, ortada oyma yazıt kuşağı, üstte kemerli pencereler, saçak
  const salonYuz = [['-X', hav[1], hav[2], hav[3]], ['+X', hav[0], hav[2], hav[3]], ['+Z', hav[2], hav[0], hav[1]], ['-Z', hav[3], hav[0], kor[0]]];
  for (const [yuz, duz, a0, a1] of salonYuz) {
    dizi(T, yuz, duz, a0 + 0.4, a1 - 0.4, 3.9, haremKot + 0.3, 2.5, 3.0, { b: 0.28, d: 0.26, ic: renk.nis, cer: renk.silme });
    kusak(O, yuz, duz, a0, a1, haremKot + 5.5, haremKot + 6.2, 0.14, renk.oyma);
    kusak(T, yuz, duz, a0, a1, haremKot + 6.2, haremKot + 6.45, 0.22, renk.silme);
    dizi(T, yuz, duz, a0 + 0.4, a1 - 0.4, 3.9, haremKot + 7.0, 1.5, 2.3, { b: 0.24, d: 0.18, ic: renk.koyu, cer: renk.silme });
    kusak(T, yuz, duz, a0, a1, hHarem - 0.55, hHarem - 0.15, 0.3, renk.silme);
  }
  // salonu üç bölmeye ayıran iki enine kemer dizisi ("üç kemerli bölüm"); ortada bir sıra sütun
  const salonSutun = [];
  for (const zk of [hav[2] + (hav[3] - hav[2]) / 3, hav[2] + (2 * (hav[3] - hav[2])) / 3])
    for (const xs of kemerDizisi(T, O, zk, hav[0], hav[1], 3, haremKot, haremKot + 4.6, haremKot + 8.4, 0.7, 1.25, renk)) salonSutun.push([xs, zk]);
  // giriş holü ve koridor: kör nişler ve kuşak
  dizi(T, '+Z', hol[2], 3.4, hol[1] - 0.2, 2.6, haremKot + 0.3, 1.6, 2.6, { b: 0.22, d: 0.2, ic: renk.nis, cer: renk.silme });
  for (const [yuz, duz, a0, a1] of [['-X', hol[1], -19, hol[3]], ['+X', hol[0], kor[2], hol[3]], ['-X', kor[1], kor[2], kor[3]], ['+Z', hol[2], kor[1], hol[1]], ['-Z', hol[3], hol[0], hol[1]]])
    kusak(O, yuz, duz, a0, a1, haremKot + 4.4, haremKot + 5.0, 0.1, renk.oyma);
  // harem taçkapısı (2. avlunun batısı): geçit açık, holün içine iner
  const hk = tacKapi(T, O, Dz, { cx: 3.0, zIc: hol[3], zOn: hz1 + 1.2, bY: 4.4, nY: 2.3, nDer: 1.15, ys: 6.4, H: hHarem + 1.6, kY: 1.25, kH: haremKot + 4.4, kapiKot: haremKot, gecit: true, satir: 5, renk, y0: haremKot });

  // 4) Cami: avluya bakan kemerli cephe, kare harim, pencereli kasnak, somon renkli taş kubbe.
  //    İç (adım 4; Archnet: tek yüksek harim, kubbe tromplar üstünde, kıble duvarı avluya bakar, girişi yönetim kanadındaki
  //    bir koridordan): kıble Doğubayazıt'tan ~205° = yerel -X, yani avlu tarafı. Mihrap güney duvarda, minber sağında.
  T.kutu([cami[0], 0, cami[2]], [13, 7.6, cami[3]], renk.duvar, renk.cati);
  const CI = [14.2, X1 - 1.2, cami[2] + 1.2, cami[3] - 1.2]; // harim iç X, Z (9,6 × 9,6 m)
  const yDuv = 9.0, yOct = hCami, yKasI = hCami + 1.35, yKubI = yKasI + 1.9, rI = 4.6; // iç kotlar
  for (const [a0, a1, b0, b1] of [[13, CI[0], cami[2], cami[3]], [CI[1], X1, cami[2], cami[3]], [CI[0], CI[1], cami[2], CI[2]]]) T.kutu([a0, 0, b0], [a1, hCami, b1], renk.duvar, renk.cati);
  const camiKapi = [];
  { // doğu duvarı (yönetim kanadındaki koridora kapı, X 19)
    const k0 = 18.2, k1 = 19.8, kH = 3.2;
    T.kutu([CI[0], 0, CI[3]], [k0, hCami, cami[3]], renk.duvar, renk.cati); T.kutu([k1, 0, CI[3]], [CI[1], hCami, cami[3]], renk.duvar, renk.cati);
    T.kutu([k0, kH, CI[3]], [k1, hCami, cami[3]], renk.duvar, renk.cati, true);
    for (const [yuz, duz] of [['-Z', CI[3]], ['+Z', cami[3]]]) acikKemer(T, yuz, duz, 19, 0, k1 - k0, kH, { kemer: false, b: 0.22, d: 0.1, ic: renk.koyu, cer: renk.silme, esik: false, dolgu: false });
    camiKapi.push([CI[0], k0, CI[3], cami[3]], [k1, CI[1], CI[3], cami[3]]);
  }
  Dz.kutu([CI[0], -0.4, CI[2]], [CI[1], 0, CI[3]], BEYAZ);
  T.dortgenYon([CI[0], hCami + 0.002, CI[2]], [CI[1], hCami + 0.002, CI[2]], [CI[1], hCami + 0.002, CI[3]], [CI[0], hCami + 0.002, CI[3]], renk.cati, [0, 1, 0]); // dam (yukarıdan; içeriden görünmez)
  // iç duvarlar: alt kör nişler, kuzeyde pencereler (dıştakilerin iç yüzü), yazı kuşağı
  dizi(T, '+Z', CI[2], CI[0] + 0.6, CI[1] - 0.6, 3.1, 0.3, 1.8, 2.6, { b: 0.24, d: 0.16, ic: renk.nis, cer: renk.silme });
  for (const zc of [-10.3, -6.5]) { icPencere('-X', CI[1], zc, 2.4, 1.4, 2.8, true); icPencere('-X', CI[1], zc, 7.4, 1.1, 1.6, true); }
  for (const [yuz, duz, a0, a1] of [['+X', CI[0], CI[2], CI[3]], ['-X', CI[1], CI[2], CI[3]], ['+Z', CI[2], CI[0], CI[1]], ['-Z', CI[3], CI[0], CI[1]]]) {
    kusak(O, yuz, duz, a0, a1, 6.3, 6.9, 0.1, renk.oyma);
    kusak(T, yuz, duz, a0, a1, yDuv - 0.25, yDuv, 0.14, renk.silme);
  }
  // tromplar: dört köşede kareyi sekizgene çeviren eğik yüz (koyu niş tonu) — köşeden 9 m'de, sekizgen kenarına 11,2 m'de
  const kcx = (CI[0] + CI[1]) / 2, kcz = (CI[2] + CI[3]) / 2, Ap = (CI[1] - CI[0]) / 2, kes = Ap - Ap * Math.tan(Math.PI / 8);
  const TROMP = C(0.62, 0.5, 0.4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const kx = kcx + sx * Ap, kz = kcz + sz * Ap;
    const k = [kx, yDuv, kz], a = [kx - sx * kes, yOct, kz], b = [kx, yOct, kz - sz * kes];
    const n = T._nor(k, a, b), ic = [kcx - kx, 0, kcz - kz];
    if (n[0] * ic[0] + n[2] * ic[2] < 0) T.ucgen(k, b, a, TROMP); else T.ucgen(k, a, b, TROMP);
    for (const [p, q] of [[a, b]]) { const m = [(p[0] + q[0]) / 2, yOct - 0.5, (p[2] + q[2]) / 2]; T.ucgen(p, q, m, renk.koyu); T.ucgen(q, p, m, renk.koyu); } // trompun gölgeli ağzı
  }
  // sekizgen bölge (iç yüz) ve kasnağa geçiş halkası
  const okt = (i) => { const a = Math.PI / 8 + (i * Math.PI) / 4, r = Ap / Math.cos(Math.PI / 8); return [kcx + r * Math.sin(a), kcz + r * Math.cos(a)]; };
  for (let i = 0; i < 8; i++) {
    const [ax, az] = okt(i), [bx, bz] = okt(i + 1);
    T.dortgenYon([ax, yOct, az], [bx, yOct, bz], [bx, yKasI, bz], [ax, yKasI, az], renk.duvar, [kcx - (ax + bx) / 2, 0, kcz - (az + bz) / 2]);
  }
  const KNI = 24, oktYar = (a) => { const f = ((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return Ap / Math.cos(Math.PI / 8) * Math.cos(Math.PI / 8) / Math.cos(f); };
  for (let i = 0; i < KNI; i++) {
    const a0 = (2 * Math.PI * i) / KNI, a1 = (2 * Math.PI * (i + 1)) / KNI, r0 = oktYar(a0), r1 = oktYar(a1);
    T.dortgenYon([kcx + rI * Math.sin(a0), yKasI, kcz + rI * Math.cos(a0)], [kcx + rI * Math.sin(a1), yKasI, kcz + rI * Math.cos(a1)], [kcx + r1 * Math.sin(a1), yKasI, kcz + r1 * Math.cos(a1)], [kcx + r0 * Math.sin(a0), yKasI, kcz + r0 * Math.cos(a0)], renk.silme, [0, -1, 0]);
    // kasnak iç yüzü: 8 pencere (cam), aralar taş
    const pen = i % 3 === 1, p0 = [kcx + rI * Math.sin(a0), kcz + rI * Math.cos(a0)], p1 = [kcx + rI * Math.sin(a1), kcz + rI * Math.cos(a1)], icY = [kcx - (p0[0] + p1[0]) / 2, 0, kcz - (p0[1] + p1[1]) / 2];
    if (pen) {
      T.dortgenYon([p0[0], yKasI, p0[1]], [p1[0], yKasI, p1[1]], [p1[0], yKasI + 0.3, p1[1]], [p0[0], yKasI + 0.3, p0[1]], renk.duvar, icY);
      T.dortgenYon([p0[0], yKubI - 0.3, p0[1]], [p1[0], yKubI - 0.3, p1[1]], [p1[0], yKubI, p1[1]], [p0[0], yKubI, p0[1]], renk.duvar, icY);
      G.sabitUV = [0.5, 0.5]; G.dortgenYon([p0[0], yKasI + 0.3, p0[1]], [p1[0], yKasI + 0.3, p1[1]], [p1[0], yKubI - 0.3, p1[1]], [p0[0], yKubI - 0.3, p0[1]], CAMI, icY); G.sabitUV = null;
    } else T.dortgenYon([p0[0], yKasI, p0[1]], [p1[0], yKasI, p1[1]], [p1[0], yKubI, p1[1]], [p0[0], yKubI, p0[1]], renk.duvar, icY);
  }
  // kubbe iç yüzü, eteğinde oyma yazı kuşağı, tepede oyma madalyon
  const KH2 = 10, kh = 5.0, kpI = (i, j) => { const t = (Math.PI / 2) * (j / KH2), a = (2 * Math.PI * i) / KNI, rr = rI * Math.pow(Math.cos(t), 0.88); return [kcx + rr * Math.sin(a), yKubI + kh * Math.sin(t), kcz + rr * Math.cos(a)]; };
  for (let j = 0; j < KH2; j++) for (let i = 0; i < KNI; i++) {
    const ag = j === 0 ? O : T, col = j === 0 ? renk.oyma : renk.silme;
    if (j === KH2 - 1) T.ucgen(kpI(i + 1, j), kpI(i, j), [kcx, yKubI + kh, kcz], renk.silme);
    else ag.dortgen(kpI(i + 1, j), kpI(i, j), kpI(i, j + 1), kpI(i + 1, j + 1), col);
  }
  for (let i = 0; i < 12; i++) { const a0 = (2 * Math.PI * i) / 12, a1 = (2 * Math.PI * (i + 1)) / 12, r = 1.1, y = yKubI + kh - 0.12; O.ucgen([kcx + r * Math.sin(a1), y, kcz + r * Math.cos(a1)], [kcx + r * Math.sin(a0), y, kcz + r * Math.cos(a0)], [kcx, yKubI + kh - 0.02, kcz], renk.oyma); }
  // mihrap: öne çıkan çerçeve (alınlık), sivri kemerli derin niş, kavsarada petek gözleri, oyma çerçeve
  { const mz0 = kcz, d = 0.5, a = 0.85, ys = 3.05, tp = ys + kemerYuk(2 * a, 1.3), Ht = 4.9, F = (u, v, dd) => yuzNokta('+X', CI[0], mz0, u, v, dd);
    yuzKutu(T, '+X', CI[0], mz0, -1.65, -a, 0, Ht, 0, d, renk.silme); yuzKutu(T, '+X', CI[0], mz0, a, 1.65, 0, Ht, 0, d, renk.silme);
    yuzKutu(T, '+X', CI[0], mz0, -a, a, tp, Ht, 0, d, renk.silme);
    const P = kemerCizgi(2 * a, ys, true, 1.3, 6).slice(2);
    for (let i = 0; i < P.length - 1; i++) {
      const [ua, va] = P[i], [ub, vb] = P[i + 1];
      T.dortgenYon(F(ua, va, d), F(ub, vb, d), F(ub, tp, d), F(ua, tp, d), renk.silme, yuzYon('+X', 0, 0, 1));
      T.dortgenYon(F(ua, va, d), F(ub, vb, d), F(ub, vb, 0), F(ua, va, 0), renk.silme, yuzYon('+X', -(ua + ub) / 2, ys - (va + vb) / 2, 0));
    }
    acikKemer(T, '+X', CI[0], mz0, 0, 2 * a, ys, { k: 1.3, ic: renk.nis, ust: false, esik: false });
    for (let r = 0; r < 4; r++) { const w = 0.26, n = 5 - r, y0 = ys - 0.4 + r * 0.32; for (let i = 0; i < n; i++) acikKemer(T, '+X', CI[0] + 0.01, mz0 + (i - (n - 1) / 2) * 0.3, y0, w, 0.16, { k: 1.3, ic: renk.koyu, ust: false, esik: false }); }
    acikKemer(O, '+X', CI[0] + d, mz0, 0, 2 * a, ys, { k: 1.3, b: 0.24, d: 0.08, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
    acikKemer(O, '+X', CI[0] + d, mz0, 0, 3.3, Ht - 0.05, { kemer: false, b: 0.2, d: 0.08, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
    yuzKutu(T, '+X', CI[0], mz0, -1.9, 1.9, Ht, Ht + 0.3, 0, d + 0.15, renk.silme);
  }
  // minber (mihrabın sağında, kıbleye bakana göre): taş merdiven, oyma yan aynalıklar, kapı, tepede külahlı köşk
  const minber = { z0: kcz - 3.05, z1: kcz - 2.15 };
  { const x0 = CI[0], xUst = CI[0] + 1.0, xAlt = CI[0] + 4.0, yU = 2.6, ad = 8;
    T.kutu([x0, 0, minber.z0], [xUst, yU, minber.z1], renk.silme, renk.silme);
    for (let i = 0; i < ad; i++) { const x = xUst + ((xAlt - xUst) * i) / ad, y = yU * (1 - i / ad); T.kutu([x, 0, minber.z0], [x + (xAlt - xUst) / ad + 0.02, y, minber.z1], renk.silme, renk.silme); }
    for (const [za, zb] of [[minber.z0 - 0.12, minber.z0], [minber.z1, minber.z1 + 0.12]]) for (const zf of [za, zb]) {
      const yon = zf === za ? [0, 0, -1] : [0, 0, 1], P = [[x0, 0], [xAlt + 0.3, 0], [xAlt + 0.3, 1.0], [xUst, yU + 1.0], [x0, yU + 1.0]];
      const y3 = P.map(([x, y]) => [x, y, zf]);
      O.dortgenYon(y3[0], y3[1], y3[2], y3[3], renk.oyma, yon); O.ucgen(...(yon[2] > 0 ? [y3[0], y3[3], y3[4]] : [y3[0], y3[4], y3[3]]), renk.oyma);
    }
    T.dortgenYon([xAlt + 0.3, 1.0, minber.z0 - 0.12], [xUst, yU + 1.0, minber.z0 - 0.12], [xUst, yU + 1.0, minber.z1 + 0.12], [xAlt + 0.3, 1.0, minber.z1 + 0.12], renk.silme, [0.6, 1, 0]);
    for (const zz of [minber.z0 - 0.1, minber.z1 + 0.1]) T.kutu([xAlt + 0.15, 0, zz - 0.1], [xAlt + 0.45, 3.1, zz + 0.1], renk.silme, renk.silme);
    T.kutu([xAlt + 0.12, 2.7, minber.z0 - 0.22], [xAlt + 0.48, 3.15, minber.z1 + 0.22], renk.silme, renk.silme);
    T.piramit(xAlt + 0.3, (minber.z0 + minber.z1) / 2, 0.55, 3.15, 3.7, 4, renk.kulah, Math.PI / 4);
    for (const xx of [x0 + 0.12, xUst - 0.12]) for (const zz of [minber.z0 + 0.08, minber.z1 - 0.08]) T.silindir(xx, zz, 0.06, 0.06, yU, yU + 1.9, 6, renk.silme);
    T.kutu([x0, yU + 1.9, minber.z0 - 0.06], [xUst, yU + 2.05, minber.z1 + 0.06], renk.silme, renk.silme);
    T.piramit((x0 + xUst) / 2, (minber.z0 + minber.z1) / 2, 0.85, yU + 2.05, yU + 3.3, 8, renk.kulah, Math.PI / 8);
  }
  dizi(T, '-X', cami[0], cami[2] + 0.4, cami[3] - 0.4, 3.85, 0.2, 2.7, 3.2, { b: 0.3, d: 0.22, ic: C(0.1, 0.09, 0.08), cer: renk.silme, esik: false });
  dizi(T, '+X', X1, -12.2, cami[3] - 0.6, 3.8, 2.4, 1.4, 2.8, pUst);
  dizi(T, '+X', X1, -12.2, cami[3] - 0.6, 3.8, 7.4, 1.1, 1.6, pUst);
  const kmx = 19.0, kmz = -10.0, rK = 4.75;
  T.silindir(kmx, kmz, rK + 1.05, rK + 0.6, hCami, hCami + 1.3, 8, renk.duvar, { ust: true, kayma: Math.PI / 8, ustRenk: renk.cati });
  const yKas = hCami + 1.3, yKub = yKas + 1.9;
  T.silindir(kmx, kmz, rK + 0.3, rK + 0.3, yKas, yKub, 24, renk.duvar);
  for (let i = 0; i < 8; i++) egikNis(T, kmx, kmz, (i + 0.5) * (Math.PI / 4), rK + 0.28, yKas + 0.35, 0.7, 0.75, renk.koyu);
  T.silindir(kmx, kmz, rK + 0.5, rK + 0.5, yKub - 0.3, yKub + 0.08, 24, renk.silme, { ust: true, altK: true });
  T.kubbe(kmx, kmz, rK + 0.05, 5.5, yKub, 24, 9, renk.kubbe, 0.86);
  T.silindir(kmx, kmz, 0.24, 0.1, yKub + 5.35, yKub + 5.85, 8, renk.silme, { ust: true });
  T.silindir(kmx, kmz, 0.17, 0.17, yKub + 5.85, yKub + 6.2, 8, renk.silme, { ust: true });
  T.piramit(kmx, kmz, 0.1, yKub + 6.2, yKub + 7.0, 6, renk.silme);

  // 5) Minare: kubbenin kuzeybatısı; kırmızı-krem kuşaklı gövde, mukarnaslı şerefe, petek, sivri külah
  const mx = 24.5, mz = -15.5, mk = 1.25, rMin = 1.1; // harim köşesine taşmasın diye dış köşede
  T.kutu([mx - mk, 0, mz - mk], [mx + mk, hCami + 0.9, mz + mk], renk.duvar, renk.cati);
  T.silindir(mx, mz, mk * 1.12, rMin + 0.14, hCami + 0.9, hCami + 2.2, 8, renk.duvar, { kayma: Math.PI / 8 });
  const ySerefe = 23.2, bant = 0.68;
  let y = hCami + 2.2, bi = 0;
  while (y < ySerefe - 0.6 - 1e-4) { const y2 = Math.min(ySerefe - 0.6, y + bant); T.silindir(mx, mz, rMin, rMin * 0.99, y, y2, 16, bi % 2 ? renk.kirmizi : renk.silme); y = y2; bi++; }
  for (let i = 0; i < 4; i++) T.silindir(mx, mz, rMin + 0.08 * i, rMin + 0.08 * (i + 1) + 0.06, ySerefe - 0.6 + i * 0.15, ySerefe - 0.45 + i * 0.15, 16, i % 2 ? renk.kirmizi : renk.silme, { altK: true });
  T.silindir(mx, mz, rMin + 0.62, rMin + 0.62, ySerefe, ySerefe + 0.95, 16, renk.silme, { ust: true, altK: true });
  y = ySerefe + 0.95; bi = 0;
  while (y < 26.6 - 1e-4) { const y2 = Math.min(26.6, y + bant); T.silindir(mx, mz, rMin * 0.8, rMin * 0.79, y, y2, 16, bi % 2 ? renk.silme : renk.kirmizi); y = y2; bi++; }
  T.silindir(mx, mz, rMin * 0.9, rMin * 0.9, 26.4, 26.7, 16, renk.silme, { ust: true, altK: true });
  T.piramit(mx, mz, rMin * 0.92, 26.7, 31.4, 16, renk.kulah);
  T.silindir(mx, mz, 0.08, 0.03, 31.3, 32.7, 6, renk.silme);

  // 6) 2. avlu kanatları: güneyde selamlık (cam tonoz bölmeleri), kuzeyde cami yanı kanat
  T.kutu([X0, 0, av2[2]], [av2[0], hKanat, av2[3]], renk.duvar, renk.cati);
  // kuzey kanat (yönetim): avludan camiye koridor; X 9..20,5 Z -1,8..1,2, sonra Z -4'e döner (camiye kapı X 19)
  const KYK = [[9, X1, 1.2, av2[3]], [20.5, X1, cami[3], 1.2], [cami[0], 17.5, cami[3], -1.8]];
  for (const [a0, a1, b0, b1] of KYK) T.kutu([a0, 0, b0], [a1, hKanat, b1], renk.duvar, renk.cati);
  T.kutu([cami[0], 4.2, -1.8], [20.5, hKanat, 1.2], renk.duvar, renk.cati, true);
  T.kutu([17.5, 4.2, cami[3]], [20.5, hKanat, -1.8], renk.duvar, renk.cati, true);
  Dz.kutu([cami[0], -0.4, -1.8], [20.5, 0, 1.2], BEYAZ); Dz.kutu([17.5, -0.4, cami[3]], [20.5, 0, -1.8], BEYAZ);
  acikKemer(T, '-X', cami[0], -0.3, 0, 2.6, 3.0, { k: 1.3, b: 0.28, d: 0.2, ic: renk.koyu, cer: renk.silme, esik: false, dolgu: false });
  for (const [yuz, duz, a0, a1] of [['-Z', 1.2, cami[0], 20.5], ['+Z', -1.8, cami[0], 17.5], ['-X', 20.5, cami[3], 1.2], ['+X', 17.5, cami[3], -1.8]]) kusak(O, yuz, duz, a0, a1, 3.5, 3.95, 0.08, renk.oyma);
  dizi(T, '+X', av2[0], av2[2] + 1.8, av2[3] - 0.5, 3.6, 1.6, 1.3, 2.0, pUst);
  dizi(T, '+X', av2[0], av2[2] + 1.8, av2[3] - 0.5, 3.6, 5.9, 1.2, 1.8, pUst);
  dizi(T, '-X', cami[0], 1.6, av2[3] - 0.4, 3.7, 0.2, 2.5, 3.0, { b: 0.26, d: 0.2, ic: renk.nis, cer: renk.silme }); // ilk kemer yerinde koridor kapısı
  dizi(T, '-X', cami[0], cami[3] + 0.4, av2[3] - 0.4, 3.7, 5.8, 1.1, 1.6, pUst);
  // türbe: 2. avlunun kuzeydoğu köşesi; sekizgen gövde, kör nişler, piramit külah
  const tbx = 6.0, tbz = 8.2, tbr = 2.5;
  T.silindir(tbx, tbz, tbr + 0.3, tbr + 0.3, 0, 0.6, 8, renk.silme, { ust: true, kayma: Math.PI / 8 });
  T.silindir(tbx, tbz, tbr, tbr, 0.6, 7.2, 8, renk.duvar, { kayma: Math.PI / 8 });
  for (let i = 0; i < 8; i++) egikNis(T, tbx, tbz, i * (Math.PI / 4), tbr * Math.cos(Math.PI / 8), 1.1, 1.3, i % 2 ? 3.4 : 2.0, i % 2 ? renk.nis : renk.koyu);
  T.silindir(tbx, tbz, tbr + 0.22, tbr + 0.22, 6.9, 7.35, 8, renk.silme, { ust: true, altK: true, kayma: Math.PI / 8 });
  T.silindir(tbx, tbz, tbr - 0.15, tbr - 0.2, 7.35, 8.2, 8, renk.duvar, { kayma: Math.PI / 8 });
  T.piramit(tbx, tbz, tbr + 0.05, 8.2, 12.0, 8, renk.kulah, Math.PI / 8);
  T.silindir(tbx, tbz, 0.08, 0.03, 11.9, 12.8, 6, renk.silme);

  // 7) Avlular arası bölme ve ikinci taçkapı (geçit X 1..5 açık)
  T.kutu([X0, yD, av2[3]], [av2[0], hKanat, av1[2]], renk.duvar, renk.cati);
  T.kutu([av2[1], yD, av2[3]], [X1, hKanat, av1[2]], renk.duvar, renk.cati);
  const ik = tacKapi(T, O, Dz, { cx: 3.0, zIc: av2[3], zOn: av1[2] + 1.6, bY: 5.4, nY: 2.6, nDer: 1.6, ys: 7.0, H: 13.6, kY: 2.0, kH: 5.4, gecit: true, satir: 5, renk, y0: yB });
  T.kutu([av2[0], yD, av2[3]], [ik.tx0, hAra, av1[2]], renk.duvar, renk.cati);
  T.kutu([ik.tx1, yD, av2[3]], [av2[1], hAra, av1[2]], renk.duvar, renk.cati);
  // bölmenin 2. avluya bakan yüzü: kapı kemeri
  acikKemer(O, '-Z', av2[3], 3.0, 0, 4.0, 5.5, { k: 1.3, b: 0.36, d: 0.14, ic: renk.koyu, cer: renk.oyma, esik: false, dolgu: false });
  dizi(T, '+Z', av1[2], av1[0] + 0.5, -2.6, 3.8, yB + 0.2, 2.3, 3.0, { b: 0.24, d: 0.18, ic: renk.nis, cer: renk.silme });
  dizi(T, '+Z', av1[2], 8.6, av1[1] - 0.5, 3.8, yB + 0.2, 2.3, 3.0, { b: 0.24, d: 0.18, ic: renk.nis, cer: renk.silme });

  // 8) 1. avlu kanatları: kuzeyde uzun kanat (cam tonoz), güneyde alçak kanat (düz dam)
  const tabanV = (z) => av1Y(z) + 0.2;
  T.kutu([av1[1], yD, av1[2]], [X1, hKanat, av1[3]], renk.duvar, renk.cati);
  T.kutu([X0, yD, av1[2]], [av1[0], hGuney1, av1[3]], renk.duvar, renk.cati);
  dizi(T, '-X', av1[1], av1[2] + 0.5, av1[3] - 0.5, 4.0, tabanV, 2.6, 3.2, { b: 0.26, d: 0.2, ic: renk.nis, cer: renk.silme });
  dizi(T, '-X', av1[1], av1[2] + 0.5, av1[3] - 0.5, 4.0, 5.8, 1.2, 1.8, pUst);
  dizi(T, '+X', av1[0], av1[2] + 0.5, av1[3] - 0.5, 4.0, tabanV, 2.4, 2.8, { b: 0.26, d: 0.2, ic: renk.nis, cer: renk.silme });
  dizi(T, '+X', av1[0], av1[2] + 0.5, av1[3] - 0.5, 4.0, 4.4, 0.9, 1.3, pAlt);

  // 9) Doğu cephesi ve ana taçkapı (geçit X 2,0..4,4 açık, eşik meydan kotunda)
  const tk = anaKapi(T, O, G, { cx: 3.2, zIc: av1[3], zOn: Z1 + 1.0, y0: yD, renk });
  T.kutu([X0, yD, av1[3]], [tk.tx0, hDis, Z1], renk.duvar, renk.cati);
  T.kutu([tk.tx1, yD, av1[3]], [X1, hDis, Z1], renk.duvar, renk.cati);
  Dz.kutu([tk.gx0, yD - 0.4, av1[3] - 0.2], [tk.gx1, yD, tk.zB + 0.01], BEYAZ);
  Dz.kutu([tk.tx0 + 2.4, yD - 0.4, tk.zB], [tk.tx1 - 2.4, yD, tk.zOn], BEYAZ);
  dizi(T, '+Z', Z1, X0 + 1.5, tk.tx0 - 1.2, 4.2, 3.3, 1.2, 1.9, pUst);
  dizi(T, '+Z', Z1, tk.tx1 + 1.2, X1 - 1.5, 4.2, 3.3, 1.2, 1.9, pUst);
  dizi(T, '+Z', Z1, X0 + 1.5, tk.tx0 - 1.2, 4.2, yD + 1.9, 0.8, 1.0, pAlt);
  dizi(T, '+Z', Z1, tk.tx1 + 1.2, X1 - 1.5, 4.2, yD + 1.9, 0.8, 1.0, pAlt);
  dizi(T, '-Z', av1[3], av1[0] + 0.5, tk.gx0 - 0.6, 3.6, yD + 0.2, 2.2, 2.8, { b: 0.24, d: 0.18, ic: renk.nis, cer: renk.silme });
  dizi(T, '-Z', av1[3], tk.gx1 + 0.6, av1[1] - 0.5, 3.6, yD + 0.2, 2.2, 2.8, { b: 0.24, d: 0.18, ic: renk.nis, cer: renk.silme });

  // 10) Dış cephe pencereleri (kuzey ve güney uzun cepheler)
  dizi(T, '+X', X1, cami[3] + 0.5, Z1 - 1.5, 4.4, 5.4, 1.2, 1.8, pUst);
  dizi(T, '+X', X1, cami[3] + 0.5, Z1 - 1.5, 4.4, 1.7, 0.8, 1.0, pAlt);
  dizi(T, '-X', X0, av2[2] + 0.5, av1[2] - 0.5, 3.8, 1.8, 1.0, 1.4, pAlt);
  dizi(T, '-X', X0, av2[2] + 0.5, av1[2] - 0.5, 3.8, 5.6, 1.3, 2.0, pUst);
  dizi(T, '-X', X0, av1[2] + 0.5, av1[3] - 0.5, 4.2, 3.6, 1.0, 1.5, pUst);

  // 11) Kat silmeleri, saçak silmeleri ve korkuluk denizlikleri
  const silmeler = [ // [yüz, düzlem, a0, a1, yükseklik]
    ['+X', X1, Z0, hz1, hHarem], ['-X', X0, Z0, hz1, hHarem], ['-Z', Z0, X0, X1, hHarem],
    ['+X', X1, hz1, cami[3], hCami], ['+X', X1, cami[3], Z1, hKanat], ['-X', X0, hz1, av1[2], hKanat], ['-X', X0, av1[2], av1[3], hGuney1],
    ['+Z', Z1, X0, tk.tx0, hDis], ['+Z', Z1, tk.tx1, X1, hDis],
  ];
  for (const [yuz, duz, a0, a1, h] of silmeler) {
    kusak(T, yuz, duz, a0, a1, h - 0.62, h - 0.2, 0.32, renk.silme);
    kusak(T, yuz, duz, a0, a1, h - 0.2, h + 0.18, 0.12, renk.silme);
    if (h > 9 && h !== hCami) kusak(T, yuz, duz, a0, a1, (yuz === '-Z' || a1 <= hz1 ? haremKot : 0) + 5.0, (yuz === '-Z' || a1 <= hz1 ? haremKot : 0) + 5.28, 0.12, renk.silme);
  }
  // avlu iç saçakları
  for (const [yuz, duz, a0, a1, h] of [['-X', av1[1], av1[2], av1[3], hKanat], ['+X', av1[0], av1[2], av1[3], hGuney1], ['+X', av2[0], av2[2], av2[3], hKanat], ['-X', cami[0], cami[3], av2[3], hKanat]])
    kusak(T, yuz, duz, a0, a1, h - 0.5, h + 0.1, 0.28, renk.silme);

  // 12) Küçük külahlı kuleler (harem damı ve son cemaat yeri köşesi), harem mutfağının fener bacası
  kulecik(T, 21.8, -17.9, hHarem, 1.15, 2.6, 2.3, renk);
  kulecik(T, 12.2, -17.9, hHarem, 1.15, 2.6, 2.3, renk);
  kulecik(T, 10.6, -5.4, 7.6, 1.0, 2.2, 2.0, renk);
  const [mkx, mkz] = mkxOrta; // mutfak baca feneri (mutfağın kemerlerinin ortasında)
  T.silindir(mkx, mkz, 2.2, 2.0, hHarem, hHarem + 2.6, 8, renk.duvar, { kayma: Math.PI / 8 });
  for (let i = 0; i < 8; i += 2) egikNis(T, mkx, mkz, i * (Math.PI / 4), 2.1 * Math.cos(Math.PI / 8), hHarem + 0.9, 0.6, 0.9, renk.koyu);
  T.silindir(mkx, mkz, 2.35, 2.35, hHarem + 2.5, hHarem + 2.8, 8, renk.silme, { ust: true, altK: true, kayma: Math.PI / 8 });
  T.piramit(mkx, mkz, 2.3, hHarem + 2.8, hHarem + 4.9, 8, renk.kulah, Math.PI / 8);

  // 13) Cam koruma çatıları (çelik çerçeveli tonozlar)
  const CR = C(1.0), cy = 0.28;
  camTonoz(G, hav[1], X1, Z0, hz1, hHarem + cy, 3.2, 'z', CR);
  camTonoz(G, X0, hav[0], Z0, hz1, hHarem + cy, 1.6, 'z', CR);
  camTonoz(G, hav[0], hav[1], Z0, hav[2], hHarem + cy, 1.2, 'x', CR);
  camTonoz(G, hav[0], hav[1], hav[3], hz1, hHarem + cy, 1.2, 'x', CR);
  camTonoz(G, av1[1], X1, cami[3], av1[3], hKanat + cy, 1.6, 'z', CR);
  const bolme = 5, bG = (av2[3] - av2[2]) / bolme;
  for (let i = 0; i < bolme; i++) camTonoz(G, X0, av2[0], av2[2] + i * bG, av2[2] + (i + 1) * bG, hKanat + cy, 1.3, 'x', CR);

  // 14) Kapı önü taş döşemesi (meydan kotunda; merdiven yok). Kenarı moloz (arazi alçalırsa alçak set gibi görünür)
  const onX0 = -16, onX1 = 18, onZ1 = Z1 + 6.5, onDuz = Z1 + 3;
  const yOn = Math.max(yD - 0.6, Math.min(yD, zeminYerel(3.2, onZ1 + 0.5) + 0.42)); // dış kenar meydan döşemesine iner
  M.kutu([onX0, yD - 2.5, Z1 + 0.3], [onX1, yOn - 0.03, onZ1], MR, null);
  Dz.kutu([onX0, yD - 0.03, Z1 + 0.3], [onX1, yD, onDuz], BEYAZ);
  egimli(onX0, onX1, onDuz, onZ1, yD, yOn);

  // Kaya dolgusu: duvar dibi (yerel y = ust) ile arazi arasındaki boşluğu dış yüzde iri kaya kütleleriyle kapatır (yar görünümü)
  const R = rastgele(2024);
  const KAYA = () => { const t = 0.78 + R() * 0.4, k = R() < 0.3; return k ? C(0.3 * t, 0.19 * t, 0.13 * t) : C(0.24 * t, 0.2 * t, 0.16 * t); }; // doğrusal renk (kahverengi-gri bazalt/kireçtaşı)
  const kayaDolgu = (lx, lz, tx, tz, ust, disPay) => {
    const L = Math.hypot(tx, tz) || 1, ux = tx / L, uz = tz / L, nx = -uz, nz = ux; // dış yön: (-uz, ux)
    for (const f of [0]) {
      const px = lx + ux * L * f, pz = lz + uz * L * f;
      const ox = px + nx * (disPay + 0.4), oz = pz + nz * (disPay + 0.4);
      const alt = zeminYerel(ox, oz), Dl = ust - alt;
      if (Dl < 0.5) continue;
      const kat = Dl > 5.5 ? 2 : 1, hk = Dl / kat;
      for (let k = 0; k < kat; k++) { // üst üste binmiş kaya kütleleri; alttakiler daha dışarıda
        const sy = (hk + 1.6) / 1.55, sz = Math.max(1.6, hk * 0.55) * (0.8 + R() * 0.45), sx = Math.max(2.4, L * 0.62) * (0.75 + R() * 0.45);
        const kay = (R() - 0.5) * L * 0.3, cik = disPay + sz * (0.2 + k * 0.3);
        K.ucgenler(kayaUcgenleri(R, sx, sy, sz, Math.atan2(uz, ux) + (R() - 0.5) * 0.6, px + ux * kay + nx * cik, ust + 0.25 - k * hk - 0.62 * sy, pz + uz * kay + nz * cik), KAYA());
      }
    }
  };
  // kaide çevresi (dış yön (-uz, ux)): güney, doğu, kuzey, batı yüzleri
  const kaidePer = [[X0 - 0.35, Z0 - 0.35, X0 - 0.35, Z1 + 0.35], [X0 - 0.35, Z1 + 0.35, X1 + 0.35, Z1 + 0.35], [X1 + 0.35, Z1 + 0.35, X1 + 0.35, Z0 - 0.35], [X1 + 0.35, Z0 - 0.35, X0 - 0.35, Z0 - 0.35]];
  for (const [ax, az, bx, bz] of kaidePer) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 6);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      if (px > X1 && pz < Z1 - 5.5) continue;               // kuzey seğirdim yolu (sur içinde)
      if (pz < Z0 || (px < X0 && pz < Z0 + 13.5)) continue; // batı terası
      kayaDolgu(px, pz, (bx - ax) / n, (bz - az) / n, kaideAlt, 0.4);
    }
  }

  // 15) Dış sur: kuzey yarın kenarı boyunca ve batı ucundaki çimenli terası çevirir; köşelerde burç
  const yTeras = -3.2, surUst = -1.1, surK = 1.4;
  const surYol = [[X1 + 0.3, Z1 - 5.5], [X1 + 6, Z1 - 5.5], [X1 + 6, Z0 - 19.5], [X0 - 4, Z0 - 19.5], [X0 - 4, Z0 + 13.5], [X0 + 0.3, Z0 + 13.5]];
  const duvarlarSur = [];
  for (let s = 0; s < surYol.length - 1; s++) {
    const [ax, az] = surYol[s], [bx, bz] = surYol[s + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 6));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const p0 = [ax + (bx - ax) * t0, az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, az + (bz - az) * t1];
      let taban = Infinity; for (const t of [0, 0.5, 1]) taban = Math.min(taban, zeminYerel(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t));
      const zt = Math.min(taban, yTeras) - 1.2; taban = Math.max(zt, surUst - 7.5);
      if (zt < taban) kayaDolgu((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, p1[0] - p0[0], p1[1] - p0[1], taban, surK / 2);
      const xa = Math.min(p0[0], p1[0]) - surK / 2, xb = Math.max(p0[0], p1[0]) + surK / 2, za = Math.min(p0[1], p1[1]) - surK / 2, zb = Math.max(p0[1], p1[1]) + surK / 2;
      M.kutu([xa, taban, za], [xb, surUst, zb], MR, null);
      T.kutu([xa - 0.12, surUst, za - 0.12], [xb + 0.12, surUst + 0.32, zb + 0.12], renk.silme, C(0.82, 0.76, 0.68));
    }
    duvarlarSur.push([Math.min(ax, bx) - surK / 2, Math.min(az, bz) - surK / 2, Math.max(ax, bx) + surK / 2, Math.max(az, bz) + surK / 2]);
  }
  for (const [bx, bz] of [[X1 + 6, Z0 - 19.5], [X0 - 4, Z0 - 19.5], [X1 + 6, -20]]) {
    let taban = Infinity; for (const [ox, oz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) taban = Math.min(taban, zeminYerel(bx + ox, bz + oz));
    M.kutu([bx - 2.6, Math.max(Math.min(taban, yTeras) - 1.2, surUst - 7.5), bz - 2.6], [bx + 2.6, surUst + 1.0, bz + 2.6], MR, null);
    T.kutu([bx - 2.75, surUst + 1.0, bz - 2.75], [bx + 2.75, surUst + 1.35, bz + 2.75], renk.silme, C(0.82, 0.76, 0.68));
  }
  // teras dolgusu (çim) ve kuzey seğirdim yolu; terasta moloz yığını
  const CIM = C(0.15, 0.17, 0.07), TOPRAK = C(0.24, 0.19, 0.13);
  const dolgu = (x0, x1, z0, z1, col) => {
    let taban = Infinity; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) taban = Math.min(taban, zeminYerel(x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * j) / 4));
    K.kutu([x0, Math.max(Math.min(taban, yTeras) - 1, surUst - 7.5), z0], [x1, yTeras, z1], TOPRAK, col);
  };
  dolgu(X0 - 4, X1 + 6, Z0 - 19.5, Z0 - 0.3, CIM);
  dolgu(X1 + 0.35, X1 + 6, Z0 - 0.3, Z1 - 5.5, CIM);
  dolgu(X0 - 4, X0 - 0.35, Z0 - 0.3, Z0 + 13.5, CIM);
  for (let i = 0; i < 26; i++) {
    const s = 0.5 + R() * 1.1, a = R() * 6.28, r = R() * 4;
    K.ucgenler(kayaUcgenleri(R, s, s * 0.6, s * 0.9, R() * 6.28, -8 + Math.cos(a) * r, yTeras + s * 0.2 + (r < 2 ? 0.8 : 0), Z0 - 9 + Math.sin(a) * r), C(0.36 + R() * 0.1, 0.3 + R() * 0.06, 0.23));
  }
  // haremden terasa inen kapı ve merdiven (kuzey batı köşe)
  acikKemer(T, '-Z', Z0 - 0.35, 12, yTeras + 0.05, 1.4, 1.5, { b: 0.22, d: 0.15, ic: renk.koyu, cer: renk.silme, esik: false });
  M.kutu([10.8, yTeras, Z0 - 1.6], [13.2, yTeras + 0.18, Z0 - 0.35], MR2, MR);

  // 16) Kayalık: sur ve kaidenin dibinde, arazinin saraydan çok alçak olduğu yerlerde iri kaya kütleleri
  const kayaNokta = [];
  for (let i = 0; i < 70; i++) {
    const t = i / 70, a = t * Math.PI * 2;
    // sur/kaide çevresinde elips üstünde nokta
    const lx = 3 + Math.cos(a) * 36 + (R() - 0.5) * 6, lz = -8 + Math.sin(a) * 82 + (R() - 0.5) * 8;
    const yz = zeminYerel(lx, lz);
    if (yz > -5) continue; // düz yerde kaya yok (meydan, yollar)
    if (lz > Z1 - 6 && lx < X1) continue;
    kayaNokta.push([lx, lz, yz]);
  }
  for (const [lx, lz, yz] of kayaNokta) {
    const s = 1.2 + R() * 2.2;
    K.ucgenler(kayaUcgenleri(R, s * (1 + R() * 0.6), s * (0.55 + R() * 0.4), s, R() * 6.28, lx, yz - s * 0.15, lz), KAYA());
  }

  // ---- ağlar ----
  const D = dokulariHazirla(mobil);
  const ns = (k) => new THREE.Vector2(k, k);
  const ozT = D ? { vertexColors: true, map: D.tas.map, normalMap: D.tas.normalMap, normalScale: ns(0.55) } : { vertexColors: true };
  const ozM = D ? { vertexColors: true, map: D.moloz.map, normalMap: D.moloz.normalMap, normalScale: ns(1.1) } : { vertexColors: true };
  const ozO = D ? { vertexColors: true, map: D.oyma.map, normalMap: D.oyma.normalMap, normalScale: ns(1.2) } : { vertexColors: true };
  const ozD = D ? { vertexColors: true, map: D.doseme.map, normalMap: D.doseme.normalMap, normalScale: ns(0.8) } : { vertexColors: true };
  const camM = new THREE.MeshStandardMaterial({ vertexColors: true, map: D?.cam.map ?? null, color: D ? 0xffffff : 0xa9bccb, metalness: 0.55, roughness: 0.16, envMapIntensity: 1.2, side: THREE.DoubleSide }); // içeriden de görünür
  // Gece projektör ışığı: taş dokusu sıcak ışıkla parlar, dipte güçlü, yukarı doğru azalır (gün boyu 0; gölgelendirici bir kez derlenir)
  // Gündüz dolgu ışığı: gölgedeki taş yerden yansıyan ışıkla sıcak ve aydınlık kalsın (amber taş gölgede çamurlaşmasın)
  const isikU = { value: 0 }, dolguU = { value: 0.22 }, tabanU = { value: yAvlu - 3 };
  const geceIsik = (m) => {
    if (!D || !m?.map) return m;
    m.emissive = new THREE.Color('#ffcf94'); m.emissiveMap = m.map; m.emissiveIntensity = 1;
    const eski = m.onBeforeCompile, eskiAnahtar = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {
      eski?.call(m, sh, r);
      sh.uniforms.uSarayIsik = isikU; sh.uniforms.uSarayDolgu = dolguU; sh.uniforms.uSarayTaban = tabanU;
      const yer = sh.fragmentShader.includes('varying vec3 vDk;') ? ' * (0.12 + 1.25 * pow(1.0 - clamp((vDk.y - uSarayTaban) / 26.0, 0.0, 1.0), 2.2))' : '';
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSarayIsik;\nuniform float uSarayDolgu;\nuniform float uSarayTaban;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  #ifdef USE_COLOR\n  totalEmissiveRadiance *= uSarayIsik${yer} * vColor.rgb * vColor.rgb + uSarayDolgu * vColor.rgb;\n  #else\n  totalEmissiveRadiance *= uSarayIsik${yer} + uSarayDolgu;\n  #endif`);
    };
    m.customProgramCacheKey = () => (eskiAnahtar ? eskiAnahtar.call(m) : '') + '|sarayIsik';
    return m;
  };
  const parca = (ag, m, ad, golge = true) => {
    if (!ag.k) return null;
    const mesh = new THREE.Mesh(ag.geometri(), m); mesh.name = ad; mesh.castShadow = golge; mesh.receiveShadow = true; return mesh;
  };
  // malzemeler paylaşılır (çevredeki kale, cami, türbe ve saray içi aynı örnekleri kullanır: ek gölgelendirici derlemesi yok)
  const MZ = {
    tas: geceIsik(malzeme('bina', ozT)), moloz: geceIsik(malzeme('bina', ozM)), oyma: geceIsik(malzeme('bina', ozO)),
    doseme: malzeme('bina', ozD), cam: camM, kaya: malzeme('agac', { vertexColors: true, flatShading: true }),
  };
  const meshler = [
    parca(T, MZ.tas, 'ishak_pasa_sarayi'),
    parca(M, MZ.moloz, 'saray_moloz'),
    parca(O, MZ.oyma, 'saray_oyma'),
    parca(Dz, MZ.doseme, 'saray_doseme', false),
    parca(G, MZ.cam, 'saray_cam', false), // cam çatı gölge atmaz: harem içi ışık alır
    parca(K, MZ.kaya, 'saray_kaya'),
  ].filter(Boolean);

  // 17) Çarpışma (doğu taçkapı, 1. avlu, 2. kapı ve 2. avlu AÇIK)
  const duvarlar = [];
  const duvarKutu = (x0, z0, x1, z1) => {
    const [ax, az] = dunyaya(x0, z0), [bx, bz] = dunyaya(x1, z0), [c2x, c2z] = dunyaya(x1, z1), [d2x, d2z] = dunyaya(x0, z1);
    duvarlar.push({ p: [ax, az, bx, bz, c2x, c2z, d2x, d2z] });
  };
  duvarKutu(X0, av1[3], tk.tx0, Z1);
  duvarKutu(tk.tx0, av1[3], tk.gx0, tk.zB);
  duvarKutu(tk.gx1, av1[3], tk.tx1, tk.zB);
  duvarKutu(tk.tx0, tk.zB, tk.tx0 + 2.4, tk.zOn);
  duvarKutu(tk.tx1 - 2.4, tk.zB, tk.tx1, tk.zOn);
  duvarKutu(tk.tx1, av1[3], X1, Z1);
  duvarKutu(X0, av1[2], av1[0], av1[3]);
  duvarKutu(av1[1], av1[2], X1, av1[3]);
  duvarKutu(X0, av2[3], 1.0, av1[2] + 1.6);
  duvarKutu(5.0, av2[3], X1, av1[2] + 1.6);
  duvarKutu(X0, av2[2], av2[0], av2[3]);
  duvarKutu(cami[0], av2[2], 13, cami[3]);                                  // avluya bakan kemerli cephe kütlesi
  for (const [a0, a1, b0, b1] of [[13, CI[0], cami[2], cami[3]], [CI[1], X1, cami[2], cami[3]], [CI[0], CI[1], cami[2], CI[2]], ...camiKapi, ...KYK]) duvarKutu(a0, b0, a1, b1);
  duvarKutu(CI[0], minber.z0 - 0.15, CI[0] + 4.5, minber.z1 + 0.15);        // minber
  duvarKutu(CI[0], kcz - 1.7, CI[0] + 0.55, kcz + 1.7);                      // mihrap çıkıntısı
  duvarKutu(mx - mk, mz - mk, mx + mk, mz + mk);                              // minare kaidesi
  duvarKutu(tbx - tbr - 0.3, tbz - tbr - 0.3, tbx + tbr + 0.3, tbz + tbr + 0.3);
  for (const [a0, a1, b0, b1] of [...haremDolu, ...kapiKutular]) duvarKutu(a0, b0, a1, b1);
  duvarKutu(hk.tx0, hol[3], hk.gx0, hz1 + 1.2);
  duvarKutu(hk.gx1, hol[3], hk.tx1, hz1 + 1.2);
  for (const [xs, zs] of salonSutun) duvarKutu(xs - 0.45, zs - 0.45, xs + 0.45, zs + 0.45);
  if (hamamGobek) duvarKutu(hamamGobek[0] - 1.6, hamamGobek[1] - 1.6, hamamGobek[0] + 1.6, hamamGobek[1] + 1.6);
  for (const xc of [-20.6, -16.3]) duvarKutu(xc - 1.6, -46, xc + 1.6, -44.75); // mutfak ocak sekileri
  duvarKutu(-23.4, -43.8, -22.55, -35.2); // mutfak tezgâhı
  for (const [a, b, c2, d2] of duvarlarSur) duvarKutu(a, b, c2, d2);

  // Yaya için avlu döşemesi, harem sekisi, giriş merdiveni ve teras yükseklik sorgusu
  const yuzeyY = (wx, wz) => {
    const [lx, lz] = yerele(wx, wz);
    if (lx >= X0 - 0.2 && lx <= X1 + 0.2 && lz >= Z0 - 0.2 && lz <= Z1 + 1.1) {
      if (lz <= hz1 + 1.2) return yAvlu + haremKot;
      if (lz <= hz1 + 2.85 && lx >= 0.6 && lx <= 5.4) { const t = Math.max(0, Math.min(1, (hz1 + 2.85 - lz) / 1.65)); return yAvlu + haremKot * t; }
      if (lz < av2[3]) return yAvlu;
      if (lz <= av1[2] + 1.65) return yAvlu + yB * Math.max(0, Math.min(1, (lz - av2[3]) / (av1[2] - av2[3]))); // 2. kapı geçidi: rampa
      if (lz <= av1[3]) return yAvlu + av1Y(lz);
      return yAvlu + yD; // ana kapı geçidi ve nişi
    }
    if (lx >= onX0 && lx <= onX1 && lz > Z1 && lz <= onZ1) return yAvlu + (lz <= onDuz ? yD : yD + ((yOn - yD) * (lz - onDuz)) / (onZ1 - onDuz)); // kapı önü döşemesi
    const teras = (lx >= X0 - 4 && lx <= X1 + 6 && lz >= Z0 - 19.5 && lz < Z0) || (lx > X1 && lx <= X1 + 6 && lz >= Z0 && lz <= Z1 - 5.5) || (lx < X0 && lx >= X0 - 4 && lz >= Z0 && lz <= Z0 + 13.5);
    if (teras) return yAvlu + yTeras;
    return null;
  };

  const grup = new THREE.Group();
  grup.name = 'saray';
  grup.position.set(cx, yAvlu, cz);
  grup.rotation.y = Math.PI - AZIMUT;
  grup.userData.duvarlar = duvarlar;
  grup.userData.yuzeyY = yuzeyY;
  grup.userData.dunyaya = dunyaya; // çevre ve tanıtım çekimi için yerel → dünya (y: yAvlu + yerel y)
  grup.userData.yAvlu = yAvlu;
  grup.userData.malzemeler = MZ; // { tas, moloz, oyma, doseme, cam, kaya }: Ag ölçekleri OLCEK'te
  grup.userData.renk = renk;      // taş tonları (TON uygulanmış): duvar, silme, oyma, cati, koyu, nis, kubbe, kirmizi, kulah
  grup.userData.kot = { dogu: yD, avlu1Bati: yB }; // deneme ve çevre için
  grup.userData.zindanGirisi = { lx: av1[1], lz: 38.25, v0: av1Y(38.25) + 0.2, w: 2.6, h: 3.2 }; // 1. avlu kuzey kanadı kör kemeri (zindan.js kapı koyar)
  grup.userData.guncelle = (gece) => { const k = grup.userData.karanlik; isikU.value = k ? 0 : gece * 0.5; dolguU.value = k ? 0 : 0.22 * (1 - gece); }; // karanlik: zindandayken // ornek.js her karede zaman.gece ile
  for (const m of meshler) grup.add(m);
  return grup;
}

// Çevredeki tarihi yapılar (yerler.js: kale, Eski Bayezıd Camii, Ahmed-i Hani Türbesi) ve saray içi aynı araçları kullanır.
// Ağ kurucu birimleri: new Ag(OLCEK.tas) → saray.userData.malzemeler.tas ile çizilir (köşe rengi × doku).
export { Ag, C, OLCEK, rastgele, kemerCizgi, kemerYuk, acikKemer, dizi, kusak, yuzKutu, mukarnas, egikNis, kayaUcgenleri, kulecik, tacKapi, celikKutu, camTonoz };
