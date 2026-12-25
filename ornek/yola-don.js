// Yola dönme: takılan, devrilen ya da yoldan çok uzaklaşan aracı en yakın sağlam yolun sağ şeridine, yola dönük ve durur hâlde koyar.
// Ceza yok (para, süre, yakıt değişmez); kasaba arabasının fiziğine (Surus) dokunmaz, var olan ışınlanma yolunu kullanır.
// Arayüz (ctx.yolaDon = yolaDonKur(ctx, { isinlan, bildir, sehir })):
//   guncelle(dt, k)  her kare; takılmayı izler
//   onerilir()       "Yola dön" düğmesi/ipucu görünsün mü (ucuz, her karede çağrılabilir)
//   don()            yola koyar → true; sürüş kipi değilse, araç zaten yolda gidiyorsa ya da vinç çekiyorsa false
// Öneri: gaza 4 sn basıp yerinde kalınca, 2 sn devrik durunca ya da (4x4 dışında) yoldan 80 m'den uzakta 5 sn yavaş kalınca. İstenmezse 60 sn susar.
// Yol bulunamazsa kasaba arabası eskisi gibi ilçenin başlangıç yerine döner. Saf parça: yerBul (araclar/yola-don-dene.mjs gerçek yol verisinde dener).
import { ILCE, ILCELER } from './ilce.js';
import { yolGen } from './harita-tema.js';
import { yolKutu } from './navigasyon.js';

const SURER = new Set(['arac', 'arazi', 'minibus']);
const TAKILMA = 4, DEVRIK = 2, UZAK = 5, UZAK_GAZ = 25, UZAK_M = 80, YERINDE = 1.5, SUS = 60, GORUN = 15, GORUN_EN = 40; // sn, m
const ADIM = 6, KAPI_PAY = 60;

// [x,z,x,z,…] çizgisine uzaklık < r mi
function cizgiYakin(p, x, z, r) {
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    if (Math.hypot(ax + ex * t - x, az + ez * t - z) < r) return true;
  }
  return false;
}
// Yer uygun mu: gövde ve önündeki 5 m boş; köprü, köprü altı, tünel, dere, çamur, yaya yolu ve ilçe kapısı değil; zemin düz
export function yerUygun(x, z, yon, { zemin, dizin, engeller = [], burun = 2.2, yariEn = 0.95 }) {
  const fx = Math.sin(yon), fz = Math.cos(yon), dolu = (a, b) => { const px = x + fx * a + fz * b, pz = z + fz * a - fx * b; return dizin?.icinde(px, pz) || zemin.engelMi?.(px, pz); };
  for (const [a, b] of [[0, 0], [6, 0], [-6, 0], [0, 5], [0, -5]]) if (zemin.kopruY?.(x + fx * a + fz * b, z + fz * a - fx * b) != null) return 'köprü';
  for (const e of engeller) if (cizgiYakin(e.p, x, z, e.r)) return e.ne;
  for (const q of ILCELER[ILCE]?.kapilar ?? []) { const ic = (q.x - x) * q.yon; if (ic < KAPI_PAY && ic > -1500 && Math.abs(z - q.z) < 320) return 'kapı'; } // sınırın ötesi: öbür ilçe açılırdı
  for (const a of [0, 4, 8, 12]) if (zemin.yayaMi?.(x + fx * a, z + fz * a)) return a ? 'ön kapalı' : 'yaya'; // araca kapalı çarşı ağzına bakarak durmasın
  if ((zemin.camur?.(x, z) ?? 0) > 0.3) return 'çamur';
  const tur = zemin.zeminTuru?.(x, z); if (tur === 'camur' || tur === 'buz') return 'çamur';
  const E = yariEn + 0.25;
  for (let a = -burun - 0.5; a <= burun + 0.5; a += 0.6) for (const b of [-E, -E / 2, 0, E / 2, E]) if (dolu(a, b)) return 'engel';
  for (let a = burun + 1; a <= burun + 5; a += 0.8) for (const b of [-yariEn, 0, yariEn]) if (dolu(a, b)) return 'ön kapalı';
  if (zemin.yuzeyY) {
    const y = (a, b) => zemin.yuzeyY(x + fx * a + fz * b, z + fz * a - fx * b), o = y(0, 0), on = y(burun, 0), ar = y(-burun, 0), sl = y(0, yariEn), sg = y(0, -yariEn);
    if (Math.abs(on - ar) / (2 * burun) > 0.32 || Math.abs(sl - sg) / (2 * yariEn) > 0.2 || Math.abs((on + ar) / 2 - o) > 0.3 || Math.abs((sl + sg) / 2 - o) > 0.2) return 'eğim';
  }
  return null;
}
// En yakın uygun yol noktası: { x, z, yon, d, yol } | null. yon: aracın şimdiki yönü (yolda iki yönden buna yakını seçilir; tek yönlüde yolun yönü)
export function yerBul(yollar, x, z, yon, ortam, yaricap = 600) {
  const L = [];
  for (const y of yollar) {
    const k = yolKutu(y); if (k[2] < x - yaricap || k[0] > x + yaricap || k[3] < z - yaricap || k[1] > z + yaricap) continue;
    const n = y.n;
    for (let i = 1; i < n.length; i++) {
      const [ax, az] = n[i - 1], ex = n[i][0] - ax, ez = n[i][1] - az, l = Math.hypot(ex, ez); if (l < 1) continue;
      const t0 = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (l * l))); if (Math.hypot(ax + ex * t0 - x, az + ez * t0 - z) > yaricap) continue;
      const ekle = (t) => { const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(px - x, pz - z); if (d <= yaricap) L.push({ px, pz, ux: ex / l, uz: ez / l, d, y, u: d + ((i === 1 && t * l < 8) || (i === n.length - 1 && (1 - t) * l < 8) ? 10 : 0) }); }; // yolun ucu (kavşak) biraz geri sıraya düşer
      ekle(t0); for (let s = ADIM / 2; s < l; s += ADIM) if (Math.abs(s / l - t0) * l > ADIM / 2) ekle(s / l);
    }
  }
  L.sort((a, b) => a.u - b.u);
  for (const q of L) {
    const g = yolGen(q.y), yariEn = ortam.yariEn ?? 0.95, sagda = g >= 5.5 ? g / 4 : Math.max(0, Math.min(0.6, g / 2 - yariEn - 0.3));
    let yn = Math.atan2(q.ux, q.uz); const ters = !q.y.ty && Math.cos(yn - yon) < 0; if (ters) yn += Math.PI;
    for (const don of q.y.ty ? [0] : [0, Math.PI]) for (const o of sagda > 0.2 ? [sagda, 0] : [0]) {
      const a = Math.atan2(Math.sin(yn + don), Math.cos(yn + don)), qx = q.px - Math.cos(a) * o, qz = q.pz + Math.sin(a) * o; // sağ = (−cos, sin)
      if (!yerUygun(qx, qz, a, ortam)) return { x: qx, z: qz, yon: a, d: q.d, yol: q.y };
    }
  }
  return null;
}

export function yolaDonKur(ctx, { isinlan = null, bildir = () => {}, sehir = null } = {}) {
  let takili = 0, devrik = 0, uzak = 0, yolBak = 0, yolD = 0, capaX = Infinity, capaZ = Infinity, sonKip = '', zaman = 0, oneri = null, susT = 0, gazT = -1e9;
  // köprü, tünel ve dere çizgileri (kasaba verisi; köylerdekini zemin söyler)
  const engeller = [];
  for (const y of sehir?.yollar ?? []) if ((y.tunel || y.k) && y.p?.length > 3) engeller.push({ p: y.p, r: (y.g ?? 6) / 2 + 3, ne: 'köprü' });
  for (const d of sehir?.dereler ?? []) if (d.p?.length > 3) engeller.push({ p: d.p, r: (d.g ?? 2) / 2 + 2.5, ne: 'dere' });
  const surusAl = (ad) => (ad === 'arac' ? ctx.d.surus : ad === 'arazi' ? ctx.arazi?.surus : ctx.kip.aktif?.surus) ?? null;
  const vincte = () => { const a = ctx.kurtarma?.durum?.()?.is?.asama; return a === 'kanca' || a === 'cekme'; };
  const telefonda = () => document.documentElement.classList.contains('dok-acik');
  const sifirla = () => { takili = devrik = uzak = 0; capaX = Infinity; };
  function kapat(sus) { if (oneri && sus) susT = zaman + SUS; oneri = null; sifirla(); }

  function guncelle(dt, k) {
    zaman += dt;
    const ad = ctx.kip.aktifAd, s = SURER.has(ad) ? surusAl(ad) : null;
    if (!s || ctx.boks?.icerde || ad !== sonKip) { sonKip = ad; oneri = null; sifirla(); yolBak = 0; return; }
    const b = ctx.girdi?.basili ?? {}, gaz = !!(b.gaz || b.fren) && !b.elFreni && (s.yakit ?? 1) > 0;
    if (gaz) gazT = zaman;
    if (oneri) {
      if (Math.hypot(s.x - oneri.x, s.z - oneri.z) > 8 || zaman - gazT > GORUN || zaman - oneri.t > GORUN_EN) { kapat(true); return; }
      if (!oneri.dendi && zaman - oneri.t > 2.5) { // ipucu kutusu (ipucu.js) ilk seferde kendisi anlatır, telefonda düğme çıkar; ikisi de yoksa kısa söz
        oneri.dendi = true; const e = telefonda() ? null : document.getElementById('ipucu');
        if (!telefonda() && !(e?.offsetWidth > 0 && /yola dön/i.test(e.textContent ?? ''))) bildir('Takıldıysan R ile yola dön');
      }
      return;
    }
    if (zaman < susT) return;
    // yerinde sayma: gaza (ya da geriye) basarken 1,5 m'lik dairenin dışına çıkamıyor
    if (Math.hypot(s.x - capaX, s.z - capaZ) > YERINDE) { capaX = s.x; capaZ = s.z; takili = 0; } else if (gaz) takili += dt; else takili = Math.max(0, takili - dt);
    devrik = (Math.abs(s.yatis ?? 0) > 0.6 || Math.abs(s.egim ?? 0) > 0.95) && Math.abs(s.hiz) < 1 ? devrik + dt : 0;
    if (ad !== 'arazi') { // 4x4 arazide gezer: uzaklık onun için takılma sayılmaz
      if ((yolBak -= dt) <= 0) { yolBak = 1; yolD = ctx.yolAgi?.ilceVar ? ctx.yolAgi.enYakinYol(s.x, s.z)?.d ?? Infinity : 0; }
      uzak = yolD > UZAK_M && Math.abs(s.hiz) < 3 && zaman - gazT < UZAK_GAZ ? uzak + dt : 0; // tarlada durup kaldıysa: gazı bırakmış olsa da önerilir
    }
    if (takili < TAKILMA && devrik < DEVRIK && uzak < UZAK) return;
    if (vincte() || ctx.gorevler?.aktif?.asama === 'yarista') { sifirla(); return; }
    gazT = zaman; oneri = { x: s.x, z: s.z, t: zaman, dendi: false }; // devrikken gaza basılmamış olabilir: süre buradan işler
  }

  // ---- yola koyma ----
  function koy(ad, s, q) {
    const yakit = s.yakit, uzakta = Math.hypot(q.x - s.x, q.z - s.z) > 400;
    if (ad === 'arac') { // devrilme, yaylanma ve kayma sıfırlanır; başlangıç yeri ve yakıt aynı kalır
      const bas = s.bas; s.bas = { x: q.x, z: q.z, yon: q.yon }; s.sifirla(); s.bas = bas;
      isinlan?.({ x: q.x, z: q.z, yon: q.yon, arac: true, ad: 'Yol' }, 'arac');
    } else if (ad === 'arazi' && uzakta && isinlan) isinlan({ x: q.x, z: q.z, yon: q.yon, arac: true, ad: 'Yol' }, 'arazi'); // uzak bölge önce hazırlanır
    else ctx.kip.aktif.konumla(q.x, q.z, q.yon);
    if (yakit !== undefined) s.yakit = yakit;
  }
  function yap(sonDeneme) {
    const ad = ctx.kip.aktifAd, s = SURER.has(ad) ? surusAl(ad) : null; if (!s) return false;
    const A = ctx.yolAgi, y = A?.enYakinYol(s.x, s.z, 600) ?? null;
    if (!sonDeneme && A && !A.ilceVar && (!y || y.d > 60)) { A.ilceYukle().then(() => yap(true)); return true; } // köy yolları daha ağda değil
    const ortam = { zemin: ctx.zemin, dizin: ctx.d?.dizin, engeller, burun: s.oz?.burun ?? 2.2, yariEn: s.oz?.yariEn ?? 0.95 };
    let q = null; if (A) for (const r of [y ? y.d + 60 : 0, 600, 2500]) if (r && (q = yerBul(A.yollar, s.x, s.z, s.yon, ortam, r))) break;
    if (q) { koy(ad, s, q); for (const T of [ctx.trafik, ctx.kirTrafik, ctx.hayat]) T?.uzaklas?.(q.x, q.z); } // orada bekleyen trafik aracı ya da dolmuş yeniden kilitlemesin
    else if (ad === 'arac') { const b = s.bas; koy(ad, s, { x: b.x, z: b.z, yon: b.yon }); } // eski R: ilçenin başlangıç yeri
    else { bildir('Yakında yol bulunamadı'); return false; }
    oneri = null; susT = zaman + 3; sifirla(); bildir(q ? 'Yola döndün' : 'Yakında yol yok: başlangıç yerine döndün');
    return true;
  }
  function don() {
    if (ctx.boks?.icerde || ctx.pasaj?.icerde || ctx.zindan?.icerde) return false;
    const ad = ctx.kip.aktifAd, s = SURER.has(ad) ? surusAl(ad) : null; if (!s) return false;
    if (vincte()) { bildir('Önce vinci bırak'); return false; }
    if (Math.abs(s.hiz) > 3 && (ctx.yolAgi?.enYakinYol(s.x, s.z, 60)?.d ?? 99) < 5) { bildir('Zaten yoldasın'); return false; } // yanlışlıkla basınca giden araba durmasın
    return yap(false);
  }
  return { guncelle, don, onerilir: () => oneri !== null };
}
