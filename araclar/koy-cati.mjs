// Köy binalarının çatısını uydudan okur: renk (çatı içindeki piksellerin ortancası) ve biçim (kırma / beşik / düz dam).
// Kullanım: node araclar/koy-cati.mjs <köy> [--kaynak bing|esri] [--dosya ornek/veri/koy/<ad>.json]
//   --dosya verilirse binalar o ayrıntı dosyasından okunur ve sonuç oraya yazılır (elle verilmiş alanlara dokunulmaz:
//   "elle": true olan binada cati/catiRenk değişmez). Verilmezse koyler.json'daki binalar okunur, sonuç ekrana ve
//   ciktilar/koy-uydu/<köy>/cati.json'a yazılır.
// Görsel denetim: ciktilar/koy-uydu/<köy>/cati-<kaynak>.png (her binada okunan renk dolgusu + biçim harfi K/B/D/T).
//
// Biçim ölçütü: binanın en küçük dikdörtgeninde (u uzun eksen, v kısa) kırma çatının dört yüzü vardır: iki yan (v<0, v>0)
// ve iki uç üçgen (|u| - (a - b) > |v|). Güneş bir yana vurunca yüzler farklı parlaklıktadır.
//   beşik: uç üçgenlerin içinde de v<0 ile v>0 yarıları yanlar kadar farklıdır (sırt uca kadar gider)
//   kırma: uç üçgen tek yüzdür; içindeki v<0 / v>0 farkı küçük, uç ile yanlar arasında fark var
//   düz (dam): yüzler arasında fark yok, renk toprağa yakın
import fs from 'node:fs';
import path from 'node:path';
import { KOK, sharp, mozaik } from './uydu-ortak.mjs';

const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const AD = arg.find((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--')));
const KAYNAK = deger('--kaynak') ?? 'bing', DOSYA = deger('--dosya');
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8'));
const koy = veri.koyler.find((k) => k.ad === AD || k.adKu === AD || k.id === AD);
if (!koy) { console.error('köy yok: ' + AD); process.exit(1); }
const ayrinti = DOSYA ? JSON.parse(fs.readFileSync(path.join(KOK, DOSYA), 'utf8')) : null;
const binalar = ayrinti ? ayrinti.binalar : koy.binalar.map((b) => ({ ...b }));

let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const b of binalar) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
let M, pikselM;

// en küçük alanlı yönlü dikdörtgen (dışbükey zarfın kenar yönleri)
function dikdortgen(p) {
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!en || A < en.A) en = { A, ux, uz, um: (u0 + u1) / 2, vm: (v0 + v1) / 2, a: (u1 - u0) / 2, b: (v1 - v0) / 2 };
  }
  if (en.b > en.a) { const { ux, uz } = en; Object.assign(en, { ux: -uz, uz: ux, um: en.vm, vm: -en.um, a: en.b, b: en.a }); }
  en.cx = en.um * en.ux - en.vm * en.uz; en.cz = en.um * en.uz + en.vm * en.ux;
  return en;
}
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const piksel = (x, z) => { const [u, v] = M.px(x, z), i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= M.W || j >= M.H) return null; const o = (j * M.W + i) * 3; return [M.veri[o], M.veri[o + 1], M.veri[o + 2]]; };
const parlak = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const ortanca = (L) => { if (!L.length) return null; const s = [...L].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const renkOrtanca = (L) => [0, 1, 2].map((k) => ortanca(L.map((c) => c[k])));
function hsv([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0; if (d > 1e-6) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

async function oku(kaynak) {
M = await mozaik(x0 - 20, z0 - 20, x1 + 20, z1 + 20, { kaynak });
pikselM = (M.px(x0 + 10, z0)[0] - M.px(x0, z0)[0]) / 10; // piksel / m (≈ 4,3 Bing z19, 2,2 Esri z18)
const sonuc = [];
for (const b of binalar) {
  const rc = dikdortgen(b.p), ad = 0.5; // kenardan 0,5 m içeri (komşu zemin ve gölge karışmasın)
  const yuzler = { yanN: [], yanS: [], ucN: [], ucS: [], hepsi: [] }, halka = [];
  // altı alt bölge (yanN, yanS, uç1N, uç1S, uç2N, uç2S): n, toplam, kare toplamı → beşik (2 yüz) / kırma (4 yüz) / düz (1) uyumu
  const bol = Array.from({ length: 6 }, () => [0, 0, 0]);
  const adim = 1 / pikselM;
  for (let u = -rc.a; u <= rc.a; u += adim) for (let v = -rc.b; v <= rc.b; v += adim) {
    const x = rc.cx + rc.ux * u - rc.uz * v, z = rc.cz + rc.uz * u + rc.ux * v;
    const ic = icinde(x, z, b.p);
    if (!ic) continue;
    if (Math.abs(u) > rc.a - ad || Math.abs(v) > rc.b - ad) continue;
    const c = piksel(x, z); if (!c) continue;
    yuzler.hepsi.push(c);
    const r = Math.max(0, rc.a - rc.b), uc = Math.abs(u) - r > Math.abs(v);
    if (Math.abs(v) < 0.35) continue; // sırt çizgisi
    const P = parlak(c);
    (uc ? (v < 0 ? yuzler.ucN : yuzler.ucS) : v < 0 ? yuzler.yanN : yuzler.yanS).push(P);
    const k = uc ? 2 + (u > 0 ? 2 : 0) + (v < 0 ? 0 : 1) : v < 0 ? 0 : 1; bol[k][0]++; bol[k][1] += P; bol[k][2] += P * P;
  }
  // çevre halkası: 1,5–4 m dışarı (zemin rengi)
  for (let u = -rc.a - 4; u <= rc.a + 4; u += adim * 2) for (let v = -rc.b - 4; v <= rc.b + 4; v += adim * 2) {
    if (Math.abs(u) < rc.a + 1.5 && Math.abs(v) < rc.b + 1.5) continue;
    const x = rc.cx + rc.ux * u - rc.uz * v, z = rc.cz + rc.uz * u + rc.ux * v, c = piksel(x, z); if (c) halka.push(c);
  }
  const renk = yuzler.hepsi.length ? renkOrtanca(yuzler.hepsi) : null;
  if (!renk) { sonuc.push({ b, rc, yok: true }); continue; }
  const zemin = halka.length ? renkOrtanca(halka) : renk;
  const [h, s, v] = hsv(renk);
  const m = (L) => ortanca(L) ?? NaN;
  const yN = m(yuzler.yanN), yS = m(yuzler.yanS), uN = m(yuzler.ucN), uS = m(yuzler.ucS);
  const yanFark = Math.abs(yN - yS), ucIcFark = Math.abs(uN - uS), ucYan = Math.abs((uN + uS) / 2 - (yN + yS) / 2);
  const zeminFark = Math.hypot(renk[0] - zemin[0], renk[1] - zemin[1], renk[2] - zemin[2]);
  // malzeme
  let malzeme;
  if (s > 0.32 && (h < 22 || h > 330) && v > 0.35) malzeme = 'kirmizi';
  else if (s > 0.22 && h >= 185 && h <= 250) malzeme = 'mavi';
  else if (s > 0.25 && h >= 75 && h <= 170) malzeme = 'yesil';
  else if (v > 0.68 && s < 0.2) malzeme = 'galvaniz';
  else if (s > 0.38 && h >= 15 && h < 40 && v < 0.7) malzeme = 'pasli';
  else malzeme = zeminFark < 38 ? 'toprak' : 'gri';
  // biçim: bölgelerin birleşimine göre yüz içi kare hatası (SSE); R² = 1 - SSE / SSE(tek yüz)
  const sse = (gruplar) => { let t = 0; for (const g of gruplar) { let n = 0, s1 = 0, s2 = 0; for (const k of g) { n += bol[k][0]; s1 += bol[k][1]; s2 += bol[k][2]; } if (n) t += s2 - (s1 * s1) / n; } return t; };
  const sTek = sse([[0, 1, 2, 3, 4, 5]]) || 1, r2B = 1 - sse([[0, 2, 4], [1, 3, 5]]) / sTek, r2K = 1 - sse([[0], [1], [2, 3], [4, 5]]) / sTek;
  const ucN6 = bol[2][0] + bol[3][0], ucN7 = bol[4][0] + bol[5][0];
  // biçim
  let cati;
  // saç (renkli/galvaniz) çatıda küçük bir yüz farkı yeter; toprak ve gri damda eğim için güçlü kanıt gerekir
  const enIyi = Math.max(r2B, r2K), sac = !['toprak', 'gri'].includes(malzeme);
  if (!sac && enIyi < 0.55) cati = 'flat';
  else if (sac && enIyi < 0.2) cati = 'gabled';
  else if (ucN6 > 15 && ucN7 > 15 && r2K > r2B + 0.06) cati = 'hipped';
  else cati = 'gabled';
  sonuc.push({ b, rc, renk, zemin, malzeme, cati, olcu: { r2B: +r2B.toFixed(2), r2K: +r2K.toFixed(2), yanFark: +yanFark.toFixed(1), ucIcFark: +ucIcFark.toFixed(1), ucYan: +ucYan.toFixed(1), zeminFark: +zeminFark.toFixed(1), s: +s.toFixed(2), v: +v.toFixed(2), h: Math.round(h) } });
}
return sonuc;
}
const sonuc = await oku(KAYNAK);
// --ikinci esri: daha yeni ama daha bulanık görüntü. Orada renkli saç (kırmızı/mavi/yeşil) görünüp ilk görüntüde başka bir şey
// görünüyorsa çatı sonradan yenilenmiştir: renk (ve ilk görüntüde saç değilse biçim) yeni görüntüden. Sonradan bulunan binalar
// (k: 'y', koy-yeni.mjs) yalnız yeni görüntüde var: hepsi oradan.
const IKINCI = deger('--ikinci');
if (IKINCI) {
  const yeni = await oku(IKINCI), RENKLI = ['kirmizi', 'mavi']; // yeşil saç çayırla karışıyor (bulanık görüntüde komşu çimen): güvenilmez
  let degisen = 0;
  // iki görüntünün pozlaması farklı (Esri daha koyu): değişmemiş toprak/gri damlardan kanal kanal oran → yeni görüntünün rengi
  // ilk görüntünün ölçeğine getirilir (oyun rengi dönüşümü ilk görüntüye göre ayarlı)
  const oran = [0, 1, 2].map((ch) => ortanca(sonuc.map((o, i) => (!o.yok && !yeni[i].yok && o.malzeme === yeni[i].malzeme && ['toprak', 'gri'].includes(o.malzeme) ? o.renk[ch] / Math.max(1, yeni[i].renk[ch]) : null)).filter((v) => v != null)) ?? 1);
  console.log('pozlama oranı (ilk / ikinci):', oran.map((v) => v.toFixed(2)).join(' '));
  for (const n of yeni) if (!n.yok) n.renk = n.renk.map((c, ch) => Math.min(255, c * oran[ch]));
  sonuc.forEach((o, i) => {
    const n = yeni[i]; if (n.yok) return;
    if (o.yok || o.b.k === 'y') { sonuc[i] = n; return; }
    if (RENKLI.includes(n.malzeme) && n.malzeme !== o.malzeme) {
      degisen++;
      const sacti = RENKLI.includes(o.malzeme) || o.malzeme === 'galvaniz' || o.malzeme === 'pasli';
      sonuc[i] = { ...o, renk: n.renk, malzeme: n.malzeme, cati: sacti ? o.cati : n.cati, yenilendi: true };
    }
  });
  console.log(`${IKINCI}: ${degisen} çatı sonradan yenilenmiş`);
}

// uydu rengi oyunun paletinden açıktır (pus, pozlama): çıplak toprak, toprak dam, galvaniz ve kırmızı saçta oyundaki karşılığı
// uydudakinin ~0,72 katı (ör. toprak dam uyduda #c8b49c → oyunda C.dam #8b8274). Renkli saçta doygunluk biraz artırılır.
const oyunRengi = (o) => {
  const ort = (o.renk[0] + o.renk[1] + o.renk[2]) / 3, k = ['kirmizi', 'mavi', 'yesil', 'pasli'].includes(o.malzeme) ? 1.12 : 1.0;
  return hex(o.renk.map((c) => (ort + (c - ort) * k) * 0.72));
};
const sayac = {};
for (const o of sonuc) { if (o.yok) continue; const k = o.malzeme + '/' + o.cati; sayac[k] = (sayac[k] ?? 0) + 1; }
console.log(`${koy.ad}: ${sonuc.length} bina, ${(pikselM).toFixed(2)} px/m`, sayac);

// görsel denetim
const yolS = (p) => p.map(([x, z], i) => { const [u, v] = M.px(x, z); return (i ? 'L' : 'M') + u.toFixed(1) + ' ' + v.toFixed(1); }).join('') + 'Z';
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M.W}" height="${M.H}">`;
for (const o of sonuc) {
  if (o.yok) { svg += `<path d="${yolS(o.b.p)}" fill="none" stroke="#f0f" stroke-width="2"/>`; continue; }
  const [u, v] = M.px(o.rc.cx, o.rc.cz), harf = { hipped: 'K', gabled: 'B', flat: 'D', shed: 'T' }[o.cati];
  svg += `<path d="${yolS(o.b.p)}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.2"/>`;
  svg += `<circle cx="${u}" cy="${v}" r="7" fill="${oyunRengi(o)}" stroke="#000" stroke-width="1"/><text x="${u + 8}" y="${v + 4}" font-size="11" font-family="Arial" fill="#fff" stroke="#000" stroke-width="0.5">${harf} ${o.olcu.r2B.toFixed(2)}/${o.olcu.r2K.toFixed(2)}</text>`;
}
svg += '</svg>';
const CIK = path.join(KOK, 'ciktilar/koy-uydu', koy.ad); fs.mkdirSync(CIK, { recursive: true });
await sharp(M.veri, { raw: { width: M.W, height: M.H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(path.join(CIK, `cati-${KAYNAK}.png`));

const cikti = sonuc.map((o) => (o.yok ? { yok: true } : { malzeme: o.malzeme, cati: o.cati, catiRenk: oyunRengi(o), olcu: o.olcu }));
if (ayrinti) {
  sonuc.forEach((o, i) => { const b = binalar[i]; if (o.yok || b.elle) return; b.cati = o.cati; b.catiRenk = oyunRengi(o); b.catiMalzeme = o.malzeme; });
  fs.writeFileSync(path.join(KOK, DOSYA), JSON.stringify(ayrinti));
  console.log('yazıldı → ' + DOSYA);
} else fs.writeFileSync(path.join(CIK, 'cati.json'), JSON.stringify(cikti));
console.log('görüntü → ' + path.join(CIK, `cati-${KAYNAK}.png`));
