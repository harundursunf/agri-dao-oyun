// İlçeler arası otobüs seferi: otogardan yolcu al, öbür ilçenin otogarında indir, para kazan. Ayrı bir kip değildir: otobüs oyuncunun arabasıdır
// ('arac' kipi, ctx.d.araba.tur === 'otobus'). Otobüsü olmayan, peronda bekleyen firma otobüsüne yürüyerek biner (F); kazancın yarısı onundur,
// sefer bitince eski aracı geri gelir (garaj kaydına dokunulmaz).
// Akış: peronda dur → sefer seç (rakam ya da düğme) → yolcular ön kapıdan biner → ilçe kapısına sür → öbür ilçede sefer sürer → perona yanaş, dur →
//   yolcular iner, bagajını alır → ücret + bahşiş → dönüş seferi. X: bırak.
// İlçe değişince sayfa yeniden yüklenir: süren sefer sessionStorage'da durur (sürüm numaralı, en çok 15 dk), gelinen kapıda sürer. Yoldan gelinmediyse
//   ya da kayıt bozuksa atılır. Tamamlanan sefer sayısı localStorage'da.
// Dosyanın ilk bölümü saf hesaptır (DOM ve three yok): yol planı, uzunluk, ücret, memnuniyet, kayıt, peron yeri. Denemesi: araclar/agir-sefer-dene.mjs
// API (ctx.otobus): guncelle(dt), rota(), durum() → { asama: 'binis'|'yolda'|'inis', hedefIlce, hedefAd, yolcu, kalan, … } | null, seferBasla(hedefIlce?) → bool,
//   birak(), tamamlanan, peron() → { x, z, yon, ad } | null, kendiYakit() → oyuncunun kendi aracının deposu (kayda bu yazılır)
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { ILCE, ILCELER, ILCE_GECIS, ILCE_MERKEZ, ilceAdi } from './ilce.js';
import { ILCE_UCRET, ilceAcikMi } from './ilce-kilit.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { aracOturt, gorunenYuzey } from './teker-temas.js';
import { aracKaynagiEkle } from './arac-engel.js'; // yaya duran otobüsün içinden geçmesin
import { karakterOlustur } from './karakter.js';
import { TL, KM, kartKur, dugme, isaretKur } from './meslek-ortak.js';
import { ucDuzelt, arkayaMi, ondenDolan } from './navigasyon.js';

// ================= saf hesap =================
export const KAYIT_SURUM = 1, KAYIT_OMUR = 15 * 60e3;
const DEPO = 'agrida_otobus_sefer_v1', SAYAC = 'agrida_otobus_v1';
const EN_AZ = 8, EN_COK = 24;

// Yolcunun alındığı yer. Otogarı olan ilçeler: Doğubayazıt (OSM n7011265785, gorevler.js ile aynı nokta), Ağrı (ilce.js 'otogar'; aranan nokta terminalin
// arkasındaki peron yolu, merkez-bati.js PERON_YOL), Patnos (ilce.js 'otogar'; adı yerler.json'dan). Öbürlerinde köy minibüsü durağının önü (ilce.js 'minibus').
const PERON_EL = { eleskirt: { x: 91, z: 264 }, diyadin: { x: 150, z: 35 } }; // otobüs çıkışa baksın, yolcu sırası duvara girmesin (agir-peron-dene.mjs)
export function peronYeri(ilce) {
  const I = ILCELER[ilce]; if (!I) return null;
  if (ilce === 'dogubayazit') return { ad: 'Doğubayazıt Otogarı', x: -4246, z: -3122, otogar: true };
  if (ilce === 'merkez') return { ad: 'Ağrı Otogarı', x: -4012, z: 750, otogar: true }; // z 756 olursa otobüs avlunun çıkmaz ucuna bakar (agir-peron-dene.mjs)
  const o = I.yer?.hizliDuraklar?.find((q) => q.id === 'otogar');
  if (o) return { ad: `${I.ad} Otogarı`, x: o.x, z: o.z, otogar: true };
  const m = PERON_EL[ilce] ?? I.yer?.minibus?.[0];
  return m ? { ad: `${I.ad} minibüs durağı`, x: m.x, z: m.z, otogar: false } : null;
}
export const kisaAd = (ilce) => (ilce === 'merkez' ? 'Ağrı' : ilceAdi(ilce));
export const kapiBul = (ilce, hedef) => ILCELER[ilce]?.kapilar?.find((k) => k.hedef === hedef) ?? null;
const kapidaMi = (ilce, x, z) => ILCELER[ilce]?.kapilar?.find((k) => Math.abs((k.x - x) * k.yon) < 120 && Math.abs(k.z - z) < 260)?.hedef ?? null; // sınır çizgisinde (ilce.js ilceKapisi)

// ilçeden ilçeye en az kapıyla: ['merkez', 'hamur', 'tutak'] | null
export function ilceYolu(a, b) {
  if (!ILCELER[a] || !ILCELER[b]) return null;
  const once = { [a]: null }, sira = [a];
  for (let i = 0; i < sira.length; i++) {
    if (sira[i] === b) { const y = []; for (let q = b; q; q = once[q]) y.unshift(q); return y; }
    for (const k of ILCELER[sira[i]].kapilar ?? []) if (ILCELER[k.hedef] && !Object.hasOwn(once, k.hedef)) { once[k.hedef] = sira[i]; sira.push(k.hedef); }
  }
  return null;
}
// Yol uzunlukları (m): ilçenin kendi yol ağından ölçüldü (node araclar/agir-sefer-dene.mjs olc). 'hamur': peron ile Hamur kapısı arası; 'hamur>taslicay': iki kapı arası
const YOL_M = {
  eleskirt: { merkez: 21480 },
  hamur: { merkez: 5880, 'merkez>tutak': 13120, tutak: 7370 },
  tutak: { hamur: 20580, 'hamur>patnos': 46000, patnos: 26800 },
  patnos: { tutak: 10070 },
  dogubayazit: { diyadin: 27800 },
  merkez: { hamur: 10770, 'hamur>taslicay': 29810, eleskirt: 9720, 'eleskirt>hamur': 19430, 'eleskirt>taslicay': 36660, taslicay: 27600 },
  taslicay: { merkez: 8540, diyadin: 13990, 'diyadin>merkez': 21950 },
  diyadin: { taslicay: 14640, dogubayazit: 15880, 'dogubayazit>taslicay': 20560 },
};
export function bacak(yol, i) { // yolun i. ilçesinde gidilecek uzunluk
  const ilce = yol[i], a = yol[i - 1], b = yol[i + 1], t = YOL_M[ilce];
  const tablo = a && b ? t?.[[a, b].sort().join('>')] : t?.[a ?? b];
  if (tablo) return tablo;
  const p = peronYeri(ilce), u = a ? kapiBul(ilce, a) : p, v = b ? kapiBul(ilce, b) : p; // tabloda yoksa kuş uçuşu × 1,3
  return u && v ? Math.hypot(u.x - v.x, u.z - v.z) * 1.3 : 0;
}
export const yolUzunluk = (yol, bas = 0) => { let m = 0; for (let i = bas; i < yol.length; i++) m += bacak(yol, i); return m; };
export function seferPlani(ilce, hedef) {
  const yol = ilceYolu(ilce, hedef); if (!yol || yol.length < 2 || !yol.every(ilceAcikMi) || !peronYeri(ilce) || !peronYeri(hedef)) return null; // kilitli ilçeden geçen sefer yok
  return { hedef, yol, mesafe: Math.round(yolUzunluk(yol)) };
}
// seçilebilir seferler: komşu ilçeler, sonra iki ilçe ötesi (yakından uzağa); donus: listede başa alınacak ilçe
export function seferListesi(ilce, donus = null) {
  return Object.keys(ILCELER).filter((h) => h !== ilce).map((h) => seferPlani(ilce, h)).filter((p) => p && p.yol.length <= 3)
    .sort((a, b) => (b.hedef === donus) - (a.hedef === donus) || a.yol.length - b.yol.length || a.mesafe - b.mesafe);
}

const yuvarla5 = (v) => Math.round(v / 5) * 5;
// yolcu başına taban + km. Atlanan yolun (Yolun kalanını geç, haritadan gitme) yalnız %40'ı sayılır. Firma otobüsünde kazancın yarısı.
export function ucretHesap({ mesafe, atlanan = 0, yolcu, m = 100, firma = false }) {
  const km = Math.max(0, mesafe - 0.6 * Math.min(mesafe, Math.max(0, atlanan))) / 1000, brut = yuvarla5(yolcu * (35 + 3.2 * km));
  const net = m < 50 ? yuvarla5(brut * (0.5 + m / 100)) : brut, bahsis = m > 75 ? yuvarla5((brut * 0.15 * (m - 75)) / 25) : 0;
  const pay = firma ? 0.5 : 1;
  return { brut, kesinti: brut - net, bahsis: yuvarla5(bahsis * pay), toplam: yuvarla5((net + bahsis) * pay) };
}

// memnuniyet: o = { m, neden } yerinde güncellenir (çöp üretmez). g: v (m/sn), yanal ve fren (m/sn²), darbe, kasabada, bekliyor (sürücü yok), sakin (kaç sn'dir kusursuz)
export function memnuniyetAdim(o, g, dt) {
  let c = 0, n = null;
  if (g.bekliyor > 20) c += 0.25 * dt;
  if (g.darbe > 0.3) { c += 7 * Math.min(3, g.darbe); n = 'darbe'; }
  if (g.yanal > 4.2) { c += Math.min(5, g.yanal - 4.2) * 4 * dt; n ??= 'viraj'; }
  if (g.fren > 6.5) { c += Math.min(8, g.fren - 6.5) * 1.6 * dt; n ??= 'fren'; }
  if (g.kasabada && g.v > 19.5) { c += Math.min(10, g.v - 19.5) * 0.25 * dt; n ??= 'hiz'; }
  o.neden = n;
  o.m = Math.max(0, Math.min(100, o.m - c + (c === 0 && g.sakin > 15 && g.v > 8 ? 0.02 * dt : 0)));
  return o;
}

// ---- süren seferin kaydı ----
const sayiMi = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const depoSay = (v) => (sayiMi(v, 0, 100) ? Math.round(v * 10) / 10 : null); // yakıt; yoksa null (kayıt yine geçerli)
export const kayitYaz = (s, ilce, t = Date.now()) => JSON.stringify({ surum: KAYIT_SURUM, t, ilce, bas: s.bas ?? s.yol[0], yol: s.yol, i: s.i, yolcu: s.yolcu, m: Math.round(s.m * 10) / 10, mesafe: s.mesafe, atlanan: Math.round(s.atlanan), kalanBacak: Math.round(s.kalanBacak), sure: Math.round(s.sure), firma: !!s.firma, yakit: depoSay(s.yakit), eskiYakit: depoSay(s.eskiYakit), renk: s.renk ?? null, plaka: s.plaka ?? null, kapida: s.kapida ?? null });
export function kayitCoz(ham, simdi = Date.now()) { // bozuk, eski ya da başka sürüm: null
  let k; try { k = JSON.parse(ham); } catch { return null; }
  if (!k || typeof k !== 'object' || k.surum !== KAYIT_SURUM || !sayiMi(k.t, simdi - KAYIT_OMUR, simdi + 60e3)) return null;
  if (!Array.isArray(k.yol) || k.yol.length < 2 || k.yol.length > 8 || k.yol.some((q, i) => typeof q !== 'string' || !Object.hasOwn(ILCELER, q) || (i > 0 && !kapiBul(k.yol[i - 1], q)))) return null;
  if (!Number.isInteger(k.i) || k.i < 0 || k.i >= k.yol.length || k.yol[k.i] !== k.ilce) return null;
  if (!Number.isInteger(k.yolcu) || k.yolcu < 1 || k.yolcu > 45 || !sayiMi(k.m, 0, 100) || !sayiMi(k.mesafe, 1, 1e6) || !sayiMi(k.atlanan, 0, 1e6) || !sayiMi(k.kalanBacak, 0, 1e6) || !sayiMi(k.sure, 0, 1e6)) return null;
  const yazi = (v) => (typeof v === 'string' && v.length < 24 ? v : null);
  return { bas: typeof k.bas === 'string' && Object.hasOwn(ILCELER, k.bas) ? k.bas : k.yol[0], yol: [...k.yol], i: k.i, yolcu: k.yolcu, m: k.m, mesafe: k.mesafe, atlanan: Math.min(k.atlanan, k.mesafe), kalanBacak: k.kalanBacak, sure: k.sure, firma: k.firma === true, yakit: depoSay(k.yakit), eskiYakit: depoSay(k.eskiYakit), renk: yazi(k.renk), plaka: yazi(k.plaka), kapida: typeof k.kapida === 'string' && kapiBul(k.ilce, k.kapida) ? k.kapida : null };
}
// Kayıt bu ilçede sürer mi? Yalnız arabayla (kapıdan ya da haritadan) gelindiyse. Yanlış kapıdan çıkıldıysa yol buradan yeniden kurulur, ücret değişmez.
// Telefon çizim bağlamını kaybedip sayfa yenilendiyse (baglam-koru.js) sefer olduğu yerden sürer.
export function kayitDevam(k, ilce, gecis) {
  if (k && gecis?.tur === 'yol' && gecis.baglam) return k.yol[k.i] === ilce && gecis.kip !== 'arazi' ? { ...k, yanlis: false } : null;
  if (!k || gecis?.tur !== 'yol' || (gecis.kip && gecis.kip !== 'arac') || gecis.kapi !== k.yol[k.i]) return null;
  const s = { ...k, yanlis: false };
  if (k.kalanBacak > 1500 && k.kapida !== ilce) s.atlanan = Math.min(k.mesafe, k.atlanan + k.kalanBacak); // kapıya sürmeden, haritadan geçti
  const i = k.yol.indexOf(ilce, k.i + 1);
  if (i > 0) { s.i = i; for (let q = k.i + 1; q < i; q++) s.atlanan = Math.min(k.mesafe, s.atlanan + bacak(k.yol, q)); }
  else { const y = ilceYolu(ilce, k.yol.at(-1)); if (!y || y.length < 2) return null; s.yol = y; s.i = 0; s.yanlis = true; }
  s.kalanBacak = bacak(s.yol, s.i);
  return s;
}

// ---- peron: 13 m'lik otobüsün yolun sağına, boş yere yanaşacağı yer ----
// dolu(x, z): bina, yaya yolu, duvar; uzakDur: [{ x, z, r }] (köy minibüsü gibi duranlar). Döner: { x, z, yon, yan } (yan: ortasından kaldırıma, m)
// Önünde 9 m boşluk olan yer yeğlenir: park etmiş arabanın dibinde duran otobüs ileri çıkamıyordu. Yakında öyle yer yoksa eski kural
const PERON_DISI = new Set(['yaya', 'patika', 'merdiven', 'toprak']);
export function peronBul(yer, yollar, dolu, uzakDur = []) {
  if (!yer) return null;
  const aday = [], R = yer.otogar ? 60 : 130;
  for (const y of yollar ?? []) {
    if (!(y.p?.length >= 4) || PERON_DISI.has(y.s) || y.k || y.tunel) continue;
    const g = y.g || 6;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], ex = y.p[i] - ax, ez = y.p[i + 1] - az, L = Math.hypot(ex, ez); if (L < 0.5) continue;
      for (let s = Math.min(L / 2, 4); s < L; s += 8) {
        const px = ax + (ex * s) / L, pz = az + (ez * s) / L, d = Math.hypot(px - yer.x, pz - yer.z); if (d > R) continue;
        // durağın önünde geniş yol yeğlenir: otobüs ara sokağa sığmaz
        aday.push({ puan: d + (yer.otogar ? 0 : (g < 7 ? 45 : 0) + (g < 5.5 ? 60 : 0) + (y.s === 'ana' || y.s === 'ara' ? 0 : 15)), px, pz, tx: ex / L, tz: ez / L, g, tek: !!y.ty });
      }
    }
  }
  aday.sort((a, b) => a.puan - b.puan);
  const dene = (q, pay) => {
    let { tx, tz } = q;
    if (!q.tek && (yer.x - q.px) * -tz + (yer.z - q.pz) * tx < -0.5) { tx = -tx; tz = -tz; } // otogar sağda kalsın
    const ofs = Math.max(0, q.g / 2 - 1.45), x = q.px - tz * ofs, z = q.pz + tx * ofs;
    let bos = !uzakDur.some((u) => Math.hypot(u.x - x, u.z - z) < u.r);
    for (let u = -6.6; bos && u <= 6.7; u += 2.2) for (const w of [-pay, 0, pay]) if (dolu(x + tx * u - tz * w, z + tz * u + tx * w)) { bos = false; break; }
    return bos ? { x, z, yon: Math.atan2(tx, tz), yan: q.g / 2 - ofs } : null;
  };
  const onuAcik = ({ x, z, yon }) => {
    const tx = Math.sin(yon), tz = Math.cos(yon); if (uzakDur.some((u) => Math.hypot(u.x - x - tx * 9, u.z - z - tz * 9) < u.r)) return false;
    for (let u = 7.7; u <= 15.5; u += 1.1) for (const w of [-0.9, 0, 0.9]) if (dolu(x + tx * u - tz * w, z + tz * u + tx * w)) return false;
    return true;
  };
  let ilk = null, puan = 0;
  for (const pay of [1.35, 1.1]) for (const q of aday) if (!ilk && (ilk = dene(q, pay))) puan = q.puan;
  if (!ilk || onuAcik(ilk)) return ilk;
  for (const q of aday) { if (q.puan > puan + 40) break; const y = dene(q, 1.35); if (y && onuAcik(y)) return y; }
  return ilk;
}

// inen i. yolcu: [bagaj, gideceği yer], otobüsün yerelinde (x: sol +, z: ileri +). kapali(lx, lz): orada bina ya da engel var mı; aradaki yol da açık olmalı
// (20 cm'de bir, önce omuz payıyla: köşeye sürtünmesin; öyle yol yoksa paysız)
export function inisYolu(i, kapali) {
  const b = [-2.35, 1.9 - 0.7 * (i % 4)]; if (kapali(...b) || kapali(b[0] - 0.3, b[1])) b[0] = -1.7; // duvar dibi: gövdeye yakın yürür
  const acik = (c, omuz) => {
    const ex = c[0] - b[0], ez = c[1] - b[1], L = Math.hypot(ex, ez) || 1, n = Math.ceil(L / 0.2), ox = (-ez / L) * omuz, oz = (ex / L) * omuz;
    for (let j = 1; j <= n; j++) { const x = b[0] + ex * j / n, z = b[1] + ez * j / n; if (kapali(x, z) || (omuz && (kapali(x + ox, z + oz) || kapali(x - ox, z - oz)))) return false; }
    return true;
  };
  const yan = [[-2.4, -9 - (i % 3)], [-1.7, -9 - (i % 3)], [-2.4, 9 + (i % 3)], [-1.7, 9 + (i % 3)]]; // yan tarafı bina: otobüsün yanından arkaya ya da öne yürür
  for (const omuz of [0.3, 0]) {
    for (let uz = 12 + (i % 3) * 2; uz > 3; uz -= 2) { const c = [-uz, 3 - (i % 5) * 3]; if (acik(c, omuz)) return [b, c]; }
    const c = yan.find((q) => acik(q, omuz)); if (c) return [b, c];
  }
  return [b, yan[1]];
}
// ---- rota çizgisi: P [[x, z], …]; S: noktadan sona kalan yol ----
export function kalanlar(P) { const S = new Float64Array(P.length); for (let i = P.length - 2; i >= 0; i--) S[i] = S[i + 1] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return S; }
export function sondanGeri(P, S, uzak) { // sona `uzak` metre kala yolun üstündeki yer ve gidiş yönü
  let i = P.length - 1; while (i > 1 && S[i - 1] < uzak) i--;
  const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, Math.max(0, (S[i - 1] - uzak) / L));
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yon: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
// (x, z) rotanın neresinde: o = { j, sapma } yerinde güncellenir; j: önündeki nokta
export function rotadaIlerle(P, x, z, o) {
  let en = Infinity, ej = o.j; const son = Math.min(P.length - 1, o.j + 40);
  for (let i = Math.max(1, o.j - 2); i <= son; i++) {
    const a = P[i - 1], ex = P[i][0] - a[0], ez = P[i][1] - a[1], L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)), d = Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z);
    if (d < en - 0.01) { en = d; ej = i; }
  }
  o.sapma = en; if (en < 60) o.j = ej;
  return o;
}

// ================= oyun =================
const SOZ = {
  kalkis: ['Hayırlı yolculuklar kaptan.', 'Yolumuz açık olsun.', 'Tamam kaptan, herkes yerinde.'],
  hiz: ['Kaptan, burası kasaba içi, yavaş gidelim.', 'Biraz yavaş kaptan.'],
  viraj: ['Virajı yavaş al kaptan.', 'Aman, savrulduk!'],
  fren: ['Kaptan, frene yavaş bas.', 'Tutunun!'],
  darbe: ['Ne oldu, bir yere mi vurduk?', 'Aman dikkat et kaptan!'],
  bekle: ['Kaptan nerede kaldı?', 'Daha bekleyecek miyiz?'],
  iyi: ['Eline sağlık kaptan, rahat gidiyoruz.', 'Bir çay olsa da içsek.', 'Daha ne kadar yol var kaptan?', 'Cam kenarı güzelmiş.', 'Radyoyu biraz açar mısın kaptan?', 'Çocuk uyudu, böyle devam et.', 'Köyü özledim.', 'Beni karşılayacaklar otogarda.'],
  kotu: ['Midem bulandı kaptan.', 'Bir daha bu otobüse binmem.', 'Sağ salim varsak yeter.'],
};
const sec = (L) => L[Math.floor(Math.random() * L.length)];
const depo = (tur) => { try { return globalThis[tur] ?? null; } catch { return null; } };
const FIRMA = { renk: '#fff1dc', plaka: '04 RA 013' };
const DUR = { hiz: 0 }, YURU = { hiz: 1.4 };

export function otobusSeferKur(ctx, { sehir, bildir = () => {}, paraEkle = () => {}, aracUygula = null, seciliArac = null } = {}) {
  const { sahne, zemin, d } = ctx, s = d.surus, mobil = !!AYAR.mobil;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z)), basar = (x, z) => Math.max(yuzey(x, z), zemin.y(x, z));
  const otobuste = () => d.araba?.tur === 'otobus', suruyor = () => ctx.kip.aktifAd === 'arac' && otobuste();
  const uygula = (...a) => { const f = aracUygula ?? ctx.aracUygula ?? globalThis.window?.__garaj?.aracUygula; try { return !!f && f(...a) !== false; } catch (h) { console.warn('otobüs seferi: araç değişmedi', h); return false; } };
  const model = () => d.araba?.model ?? null;
  const cagir = (ad, ...a) => { const m = model(); if (otobuste() && typeof m?.[ad] === 'function') m[ad](...a); };
  const ses = (kapanis) => ctx.ses?.kapiSesi?.(kapanis);

  // ---- sayaç ve kayıt ----
  let tamam = 0; try { const v = JSON.parse(depo('localStorage')?.getItem(SAYAC) ?? 'null'); if (Number.isInteger(v?.tamam) && v.tamam > 0) tamam = v.tamam; } catch { /* bozuk sayaç: sıfırdan */ }
  const tamamYaz = () => { try { depo('localStorage')?.setItem(SAYAC, JSON.stringify({ tamam })); } catch { /* depolama kapalı */ } };
  const kayitSil = () => { try { depo('sessionStorage')?.removeItem(DEPO); } catch { /* depolama kapalı */ } };
  const kaydet = () => { if (!sefer || sefer.asama !== 'yolda') return; sefer.yakit = s.yakit; sefer.eskiYakit = eskiYakit; sefer.kapida = kapidaMi(ILCE, s.x, s.z); try { depo('sessionStorage')?.setItem(DEPO, kayitYaz(sefer, ILCE)); } catch { /* depolama kapalı: sefer ilçe değişince biter */ } };

  // ---- durum ----
  const yer = peronYeri(ILCE);
  let peron = null, peronKesin = false, sefer = null, teklif = null, donus = null, istek = null, ozet = null, ozetSure = 0;
  let firma = false, firmaOnce = null, eskiYakit = null; // firma otobüsündeyim; önceki aracım ve deposu (yakıt bütün araçlarda aynı sayı: s.yakit)
  let kapiT = 0, kapiHedef = 0, bagajT = 0, bagajHedef = 0, durSure = 0, kayitSure = 0, kartSure = 0, sozSure = 60, uyariSure = 0, binisSure = 0, ipucu = 0, sonModel = null;
  let sonX = null, sonZ = 0, sonHiz = 0, frenO = 0, kendimTasidim = false, birakT = -1e9;
  let cikisSure = 0, mesgul = false, mesgulSure = 0; const olcu = { v: 0, yanal: 0, fren: 0, darbe: 0, kasabada: false, bekliyor: 0, sakin: 0 }, mem = { m: 100, neden: null };

  // ---- rota (ortak yol ağı); noktalar atılmaz, sapma parçaya göre ölçülür ----
  const rota = { P: null, S: null, cizim: null, o: { j: 1, sapma: 0 }, hx: 0, hz: 0, bekle: 0, surum: -1, kalan: 0 };
  const rotaSil = () => { rota.P = rota.S = rota.cizim = null; rota.kalan = 0; rota.bekle = 0; };
  function rotaGuncelle(dt, h) {
    rota.bekle -= dt; const surum = ctx.yolAgi?.surum ?? 0;
    if (!rota.P || rota.hx !== h.x || rota.hz !== h.z || rota.surum !== surum || (rota.o.sapma > 60 && rota.bekle <= 0)) {
      const r = ctx.yolAgi?.rota?.(s.x, s.z, h.x, h.z);
      rota.P = r?.noktalar?.length > 1 ? ucDuzelt(r.noktalar) : [[s.x, s.z], [h.x, h.z]];
      if (r && sefer.gidilen < 700 && arkayaMi(rota.P, s)) rota.P = ondenDolan(ctx.yolAgi, s, rota.P) ?? rota.P; // kalkışta otobüs yerinde dönemez: tarif önden dolanır
      rota.S = kalanlar(rota.P); rota.cizim = null; rota.o.j = 1; rota.o.sapma = 0;
      rota.hx = h.x; rota.hz = h.z; rota.surum = surum; rota.bekle = mobil ? 9 : 5;
    }
    const j0 = rota.o.j; rotadaIlerle(rota.P, s.x, s.z, rota.o); const j = rota.o.j;
    if (!rota.cizim || j !== j0) rota.cizim = [[s.x, s.z], ...rota.P.slice(j)]; // yalnız nokta geçilince
    rota.cizim[0][0] = s.x; rota.cizim[0][1] = s.z;
    rota.kalan = Math.hypot(rota.P[j][0] - s.x, rota.P[j][1] - s.z) + rota.S[j];
  }
  const sonBacak = () => sefer.i === sefer.yol.length - 1;
  function hedefNokta() { if (sonBacak()) return peron ?? yer; return kapiBul(ILCE, sefer.yol[sefer.i + 1]); }
  const hedefYazi = () => (sonBacak() ? yer.ad : `${ilceAdi(sefer.yol[sefer.i + 1])} yolu, ilçe sınırı`);
  const kalanToplam = () => sefer.kalanBacak + sefer.sonraki;

  // ---- peron ----
  function peronKur(kesin) { // yapılar kurulduktan sonra (yaklaşınca) duvar ve park eden arabalarla bir kez daha bakılır
    const dolu = (x, z) => d.dizin.icinde(x, z) || !!zemin.yayaMi?.(x, z) || (kesin && !!zemin.engelMi?.(x, z));
    const uzak = (ctx.sofor?.duraklar ?? []).map((q) => ({ x: q.park.x, z: q.park.z, r: 13 }));
    const p = peronBul(yer, sehir?.yollar, dolu, uzak);
    if (p) peron = Object.assign(peron ?? {}, p); else if (!peron) console.warn('otobüs seferi: peron yeri bulunamadı', ILCE);
  }
  const peronaUzak = () => (peron ? Math.hypot(peron.x - s.x, peron.z - s.z) : Infinity), peronda = () => peronaUzak() < 16;

  // ---- eksen çevirileri (otobüs ya da peron yerelinden dünyaya) ----
  const _a = { x: 0, z: 0 };
  const dunya = (k, lx, lz, o = _a) => { const c = Math.cos(k.yon), n = Math.sin(k.yon); o.x = k.x + lx * c + lz * n; o.z = k.z - lx * n + lz * c; return o; };
  const kapiZ = () => model()?.kapi?.z ?? 5.67, kapiX = () => Math.min(-1.7, (model()?.kapi?.x ?? -1.63) - 0.3);

  // ---- yolcular: küçük havuz; biri binince aynı karakter sıranın sonundan yeniden yürür ----
  const grup = new THREE.Group(); grup.name = 'otobus_yolcular'; sahne.add(grup);
  const havuz = [], HAVUZ = mobil ? 6 : 10, bekleyen = [], yuruyen = [];
  let valizGeo = null, valizM = null;
  function valizYap(i) { // tekerlekli valiz: gövde ve sap, tek ağ
    if (!valizGeo) {
      const g = new THREE.BoxGeometry(0.36, 0.52, 0.22).translate(0, 0.33, 0).toNonIndexed(), h = new THREE.BoxGeometry(0.2, 0.36, 0.03).translate(0, 0.76, -0.08).toNonIndexed(), al = (ad) => { const a = g.attributes[ad].array, b = h.attributes[ad].array, c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return new THREE.BufferAttribute(c, g.attributes[ad].itemSize); };
      valizGeo = new THREE.BufferGeometry(); valizGeo.setAttribute('position', al('position')); valizGeo.setAttribute('normal', al('normal'));
      valizM = ['#7a2f2b', '#26384d', '#3d3f42'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    }
    const v = new THREE.Mesh(valizGeo, valizM[i % 3]); v.position.set(-0.36, 0, -0.18); v.rotation.x = -0.25; v.castShadow = !mobil; v.visible = false; return v;
  }
  function karAl() {
    let k = havuz.find((q) => !q.dolu);
    if (!k) { if (havuz.length >= HAVUZ) return null; const i = havuz.length; k = { kar: karakterOlustur(8300 + i * 137, { mobil }), valiz: valizYap(i), dolu: false }; k.kar.grup.add(k.valiz); grup.add(k.kar.grup); havuz.push(k); }
    k.dolu = true; k.valiz.visible = false; k.kar.grup.visible = true; return k;
  }
  const karBirak = (k) => { k.dolu = false; k.kar.grup.visible = false; };
  const koy = (w) => w.k.kar.grup.position.set(w.x, basar(w.x, w.z), w.z);
  const siraYeri = (i, o) => dunya(peron, -(peron.yan + 0.9 + 0.55 * (i % 2)), 4.4 - i * 0.8, o); // kaldırımda, ön kapının gerisinde iki sıra
  function yolcuTemizle() { for (const w of yuruyen) karBirak(w.k); yuruyen.length = 0; }
  function bekleyenGuncelle(dt, kx, kz) { // sefer yokken peronda birkaç kişi bekler
    const u = peron ? Math.hypot(peron.x - kx, peron.z - kz) : Infinity;
    if (!bekleyen.length && u < 120 && u > 30 && !sefer && !yuruyen.length) for (let i = 0; i < (mobil ? 3 : 5); i++) {
      siraYeri(i * 2 + (i % 2)); if (d.dizin.icinde(_a.x, _a.z)) continue;
      const k = karAl(); if (!k) break; const w = { k, x: _a.x, z: _a.z }; koy(w); k.kar.grup.rotation.y = peron.yon + Math.PI / 2 + (i - 2) * 0.25; bekleyen.push(w);
    }
    if (bekleyen.length && u > 170) { for (const w of bekleyen) karBirak(w.k); bekleyen.length = 0; }
    if (u < 90) for (const w of bekleyen) w.k.kar.animasyon(dt, DUR);
  }
  // otobüsün çevresinden dolaş: kapı sağda, yolcu solda ya da arkadaysa köşeden döner
  function hedefeDogru(w, lx, lz) {
    const c = Math.cos(s.yon), n = Math.sin(s.yon), dx = w.x - s.x, dz = w.z - s.z, x = dx * c - dz * n, z = dx * n + dz * c;
    if (x > -1.45 && Math.abs(z) < 7.4) { if (x > 1.3) dunya(s, 2.2, z > -3 ? 7.8 : -7.8); else dunya(s, -2.2, z > 0 ? 7.8 : -7.8); }
    else if (x > -1.45) dunya(s, -2.3, z > 0 ? 7.8 : -7.8);
    else dunya(s, lx, lz);
    return _a;
  }
  function adimAt(w, dt, hx, hz, yakin) { // döner: vardı mı
    const dx = hx - w.x, dz = hz - w.z, L = Math.hypot(dx, dz);
    if (L < yakin) { w.k.kar.animasyon(dt, DUR); return true; }
    const a = Math.min(L, YURU.hiz * dt); w.x += (dx / L) * a; w.z += (dz / L) * a; koy(w);
    w.k.kar.grup.rotation.y = Math.atan2(dx, dz); w.k.kar.animasyon(dt, YURU); return false;
  }
  function yuruyenGuncelle(dt, duruyor) {
    let sira = 0;
    for (let i = 0; i < yuruyen.length; i++) {
      const w = yuruyen[i];
      if (w.bin) {
        const q = sira++, h = q ? hedefeDogru(w, kapiX() - 0.35 - 0.12 * q, kapiZ() - 0.2 - 0.75 * q) : hedefeDogru(w, kapiX(), kapiZ());
        if (!duruyor) { w.k.kar.animasyon(dt, DUR); continue; } // otobüs kıpırdıyor: bekle
        if (adimAt(w, dt, h.x, h.z, q ? 0.2 : 0.4) && !q && kapiT > 0.9 && binisSure <= 0 && kapida(w)) { karBirak(w.k); yuruyen.splice(i--, 1); binisSure = 0.8; if (sefer) { sefer.binen++; yolcuYaz(); } }
      } else if (w.bekle > 0) { w.bekle -= dt; w.k.kar.animasyon(dt, DUR); if (w.bekle <= 0) { w.k.valiz.visible = true; w.hx = w.cx; w.hz = w.cz; w.son = true; } }
      else if (adimAt(w, dt, w.hx, w.hz, 0.3)) { if (w.son) { karBirak(w.k); yuruyen.splice(i--, 1); } else w.bekle = 0.7; }
    }
  }
  // ilk sıradaki gerçekten kapının önünde mi (köşe dönüşünde ara noktaya varmış olabilir)
  const kapida = (w) => { dunya(s, kapiX(), kapiZ()); return Math.hypot(_a.x - w.x, _a.z - w.z) < 0.6; };
  function indirBir(i) { // kapıdan iner, bagajdan valizini alır, uzaklaşır
    const k = karAl(); if (!k) return;
    const w = { k, bin: false, bekle: 0, son: false }; dunya(s, kapiX(), kapiZ()); w.x = _a.x; w.z = _a.z;
    const [b, c] = inisYolu(i, (lx, lz) => { dunya(s, lx, lz); return d.dizin.icinde(_a.x, _a.z) || !!zemin.engelMi?.(_a.x, _a.z); }); dunya(s, ...b); w.hx = _a.x; w.hz = _a.z; dunya(s, ...c);
    w.cx = _a.x; w.cz = _a.z; koy(w); yuruyen.push(w);
  }
  const icerde = () => (!sefer ? 0 : sefer.asama === 'yolda' ? sefer.yolcu : sefer.binen);
  function yolcuYaz() { cagir('yolcuAyarla', icerde()); }

  // ---- peronda bekleyen firma otobüsü: sade gövde, yalnız yakındayken ve otobüsü olmayan oyuncuya ----
  let firmaM = null, firmaDene = 0;
  const otobusuVar = () => otobuste() || !!ctx.ekonomi?.sahipMi?.('otobus');
  const firmaIcinde = (x, z) => { const dx = x - peron.x, dz = z - peron.z, c = Math.cos(peron.yon), n = Math.sin(peron.yon); return Math.abs(dx * c - dz * n) < 1.35 && Math.abs(dx * n + dz * c) < 6.55; };
  function firmaGuncelle(dt, kx, kz) {
    if ((firmaDene -= dt) > 0) return; firmaDene = 0.4;
    const u = peron ? Math.hypot(peron.x - kx, peron.z - kz) : Infinity, gorunur = !!firmaM?.visible;
    let olsun = peronKesin && u < (mobil ? 170 : 260) && !firma && !sefer && !otobusuVar();
    if (olsun && !gorunur && (peronaUzak() < 11 || u < 45)) olsun = false; // arabanın üstüne ya da gözünün önünde belirmesin
    if (olsun && !firmaM) {
      try { firmaM = aracModeliOlustur('otobus', { ic: false, sade: true, mobil, renk: FIRMA.renk, plaka: FIRMA.plaka })?.grup ?? null; } catch (h) { console.warn('firma otobüsü kurulamadı', h); }
      if (!firmaM) { firmaDene = 1e9; return; }
      firmaM.name = 'firma_otobusu'; sahne.add(firmaM); aracKaynagiEkle((cb) => { if (firmaM.visible) cb(firmaM); });
      const eski = zemin.engelMi; zemin.engelMi = (x, z, ...k) => (firmaM.visible && firmaIcinde(x, z)) || (eski ? eski.call(zemin, x, z, ...k) : false); // arabalar da içinden geçmez
    }
    if (!firmaM) return;
    if (olsun && !gorunur) { // zemine otur
      const o = aracOturt(gorunenYuzey(zemin), peron.x, peron.z, peron.yon, 3.64, -3.18, 0.95); // dört teker görünen yüzeye
      firmaM.position.set(peron.x, o.y, peron.z); firmaM.rotation.set(-o.egim, peron.yon, o.yatis, 'YXZ'); firmaM.updateMatrixWorld(true);
    }
    firmaM.visible = olsun;
  }
  const baskaIs = () => !!(ctx.taksi?.durum?.()?.sefer || ctx.tasima?.durum?.()?.is || ctx.erzak?.durum?.()?.is || ctx.kurtarma?.durum?.()?.is || ctx.sofor?.durum?.()?.asama);
  function konumla(x, z, yon) {
    Object.assign(s, { x, z, yon, hiz: 0, yanalHiz: 0, dir: 0, kayma: 0, yawHiz: 0 }); s.y = yuzey(x, z);
    d.araba.grup.position.set(x, s.y, z); d.araba.grup.rotation.set(0, yon, 0); kendimTasidim = true;
  }
  function firmaBin() {
    if (firma || sefer || !peron) return false;
    if (baskaIs()) { bildir('Önce elindeki işi bitir'); return false; }
    firmaOnce = seciliArac?.() ?? { tur: d.araba.tur };
    if (!uygula('otobus', FIRMA.renk, FIRMA.plaka)) { bildir('Firma otobüsü şu an yok'); return false; }
    firma = true; eskiYakit = s.yakit ?? null; s.yakit = 100; if (firmaM) firmaM.visible = false;
    konumla(peron.x, peron.z, peron.yon); ses(false); ctx.kip.gec('arac');
    return true;
  }
  function firmaBirak(neden) { // eski araç, otobüsün durduğu yere gelir
    if (!firma) return; firma = false;
    if (otobuste()) { const e = seciliArac?.() ?? firmaOnce ?? {}, tur = e.tur && e.tur !== 'kesif' ? e.tur : 'sedan'; uygula(tur, e.renk, e.plaka); s.hiz = 0; s.yanalHiz = 0; if (eskiYakit !== null) s.yakit = eskiYakit; }
    firmaOnce = null; eskiYakit = null; if (neden) bildir(neden);
  }
  ctx.etkilesim?.ekle({
    id: 'otobus-firma', x: () => dunya(peron, -1.9, 3.6).x, z: () => dunya(peron, -1.9, 3.6).z, r: 6.5,
    yazi: 'F · Firma otobüsüyle sefere çık (kazancın yarısı senin)',
    kosul: (c) => !!peron && !!firmaM?.visible && c.kip.aktifAd === 'yaya', eylem: () => firmaBin(),
  });

  // ---- sefer ----
  const isaret = isaretKur(sahne, { renk: '#5fc3f0', ic: 4.2, dis: 5, ad: 'otobus_hedef' });
  function teklifKur() {
    teklif = seferListesi(ILCE, donus).slice(0, 6).map((p) => ({ ...p, yolcu: EN_AZ + Math.floor(Math.random() * (EN_COK - EN_AZ + 1)) }));
    if (istek) { teklif.sort((a, b) => (b.hedef === istek) - (a.hedef === istek)); }
  }
  function basla(p) {
    if (sefer || !p) return false;
    if (baskaIs()) { bildir('Önce elindeki işi bitir'); return false; }
    const g = seciliArac?.(), e = g?.tur === 'otobus' ? g : null; // garajda başka araç seçiliyken (emanet otobüs) onun rengi otobüse geçmesin
    sonX = null;
    sefer = { asama: 'binis', hedef: p.hedef, bas: ILCE, yol: p.yol, i: 0, mesafe: p.mesafe, yolcu: p.yolcu, binen: 0, cikan: 0, oncekiYakit: s.yakit ?? 100, m: 100, atlanan: 0, kalanBacak: bacak(p.yol, 0), sonraki: yolUzunluk(p.yol, 1), gidilen: 0, sure: 0, firma, renk: firma ? FIRMA.renk : e?.renk ?? null, plaka: firma ? FIRMA.plaka : e?.plaka ?? null };
    s.yakit = 100; // sefer dolu depoyla başlar (otobüsün deposu en uzun sefere yeter, arac-surus.js)
    teklif = null; istek = null; ozetSure = 0; mem.m = 100; kapiHedef = 1; bagajHedef = 1; binisSure = 0; ses(false); rotaSil();
    ctx.yolAgi?.ilceYukle?.(); // kasaba dışındaki yollar
    cagir('hatAyarla', `${kisaAd(ILCE)} - ${kisaAd(p.hedef)}`); yolcuYaz();
    bildir(`${kisaAd(ILCE)} - ${kisaAd(p.hedef)} seferi: ${p.yolcu} yolcu biniyor`);
    return true;
  }
  function kalk() {
    sefer.yolcu = Math.max(1, sefer.binen); sefer.asama = 'yolda'; sefer.binen = sefer.yolcu; kapiHedef = 0; bagajHedef = 0; ses(true); yolcuYaz(); sozSure = 70 + Math.random() * 50;
    olcu.bekliyor = 0; olcu.sakin = 0; kaydet(); bildir(`Yolcu: "${sec(SOZ.kalkis)}"`);
  }
  function kapat() { // ortak temizlik
    if (sefer.asama === 'binis') s.yakit = Math.min(s.yakit, sefer.oncekiYakit); // kalkmadan bırakan bedava depo doldurmasın
    yolcuTemizle(); sefer = null; kapiHedef = 0; bagajHedef = 0; rotaSil(); isaret.gizle(); kayitSil(); cagir('yolcuAyarla', 0); teklif = null;
  }
  function birak(neden = 'Sefer bırakıldı · yolculara para iadesi yapıldı') {
    const vardi = !!sefer, f = firma; if (vardi) kapat();
    ozetSure = 0; firmaBirak(); if (vardi && neden) bildir(f ? `${neden} · kendi aracın yanında` : neden); else if (f) bildir('Firma otobüsünü bıraktın, kendi aracın yanında');
    return vardi || f;
  }
  function birakIste() { // X tuşu ve karttaki düğme: yoldayken yanlışlıkla basınca sefer gitmesin, inişte ise ücret ödensin
    if (!sefer) return birak(null);
    if (sefer.asama === 'inis') return bitir();
    if (sefer.asama === 'yolda' && performance.now() - birakT > 2500) { birakT = performance.now(); return bildir('Seferi bırakmak için bir daha bas (yolculara para iade edilir)'); }
    birakT = -1e9; birak();
  }
  function bitir() {
    const o = ucretHesap(sefer), nereden = kisaAd(sefer.bas);
    tamam++; tamamYaz(); paraEkle(o.toplam);
    ozet = { yolcu: sefer.yolcu, m: Math.round(sefer.m), dk: Math.max(1, Math.round(sefer.sure / 60)), nereden, ...o }; ozetSure = 25;
    bildir(`Sefer tamam: +${TL(o.toplam)}${o.bahsis ? ` (bahşiş ${TL(o.bahsis)})` : ''}${o.kesinti ? ' · kötü yolculuktan kesinti' : ''}`);
    donus = sefer.bas; const y = [...yuruyen]; yuruyen.length = 0; kapat(); yuruyen.push(...y); // inenler yürümeyi sürdürür
  }

  // ---- yolun kalanını geç ----
  const atlaUzak = () => (sonBacak() ? 1200 : 450);
  const atlanabilir = () => !!sefer && sefer.asama === 'yolda' && suruyor() && !!ctx.yolAgi?.ilceVar && !!rota.P && rota.kalan > atlaUzak() + 1500 && sefer.gidilen > (sefer.i ? 200 : 800) && Math.hypot(s.x - ILCE_MERKEZ[0], s.z - ILCE_MERKEZ[1]) > 1500;
  let perde = null;
  function atla() {
    if (!atlanabilir()) return false;
    if (!perde) { perde = document.createElement('div'); Object.assign(perde.style, { position: 'fixed', inset: 0, zIndex: 40, display: 'none', alignItems: 'center', justifyContent: 'center', background: '#14110e', color: '#f3ead8', font: '600 18px var(--yazi)' }); perde.textContent = 'Yolun kalanı geçiliyor…'; document.body.appendChild(perde); }
    perde.style.display = 'flex'; const S0 = sefer;
    const is = () => {
      try {
        if (sefer !== S0 || !rota.P) return;
        const uz = atlaUzak(), q = sondanGeri(rota.P, rota.S, uz), x = q.x - Math.cos(q.yon) * 1.8, z = q.z + Math.sin(q.yon) * 1.8; // sağ şerit
        sefer.atlanan = Math.min(sefer.mesafe, sefer.atlanan + Math.max(0, rota.kalan - uz));
        ctx.koyler?.hazirla?.(x, z); konumla(x, z, q.yon); ctx.kip.gec('arac'); rotaSil(); kaydet();
        bildir(sonBacak() ? `${yer.ad} yakınındasın` : 'İlçe sınırına geldin');
      } catch (h) { console.warn('otobüs seferi: yol geçilemedi', h); } finally { perde.style.display = 'none'; }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(is, 0)); else is(); // perde bir kez çizilsin
    return true;
  }

  // otobüsün orta ekranındaki sefer kartı (arac-otobus.js seferAyarla): değişince yazılır
  let ekranYazi = null;
  function ekranGuncelle() {
    if (!otobuste()) { ekranYazi = null; return; }
    const yolda = sefer?.asama === 'yolda', durak = !sefer ? null : !yolda ? yer.ad : sonBacak() ? yer.ad : `${ilceAdi(sefer.yol[sefer.i + 1])} sınırı`;
    const kalan = yolda ? rota.kalan : null, not = !sefer ? null : yolda ? `memnun %${Math.round(sefer.m / 5) * 5}` : sefer.asama === 'binis' ? 'biniş' : 'iniş';
    const yazi = durak ? `${durak}|${kalan === null ? '' : Math.round(kalan / 50)}|${not}` : ''; if (yazi === ekranYazi) return;
    ekranYazi = yazi; cagir('seferAyarla', durak ? { durak, kalan, kapasite: 45, not } : null);
  }

  // ---- kart ----
  const B = (s) => `<b style="color:#ffe7a8">${s}</b>`;
  const kart = kartKur('otobusKart', (e) => { if (e === 'birak') birakIste(); else if (e === 'atla') atla(); else if (e === 'yol') yolTarifi(); else if (e.startsWith('teklif')) basla(teklif?.[+e.slice(6)]); });
  const yolTarifi = () => ctx.nav?.hedefAyarla?.({ x: peron?.x ?? yer.x, z: peron?.z ?? yer.z, ad: yer.ad });
  const ozetYazi = () => `${B(`Sefer tamam · ${ozet.nereden} - ${kisaAd(ILCE)}`)}<br>${ozet.yolcu} yolcu · <b>${TL(ozet.toplam)}</b>${ozet.bahsis ? ` (bahşiş ${TL(ozet.bahsis)})` : ''}${ozet.kesinti ? ` · kesinti ${TL(ozet.kesinti)}` : ''} · ${ozet.dk} dk · memnuniyet %${ozet.m}`;
  const KILITLI = `Öbür ilçeler kilitli. Sefer için komşu ilçeyi aç · ${TL(ILCE_UCRET)}`;
  function kartCiz() {
    if (!sefer) {
      if (teklif && !teklif.length) return kart.yaz(`${B(yer.ad)}<br>${KILITLI}${firma ? `<br>${dugme('birak', 'Otobüsü bırak (X)')}` : ''}`);
      if (teklif) {
        const bas = ozetSure > 0 && ozet ? ozetYazi() + '<br>' : '';
        return kart.yaz(`${bas}${B(`${yer.ad} · sefer seç`)}${firma ? ' <small>(kazancın yarısı senin)</small>' : ''}<br>` + teklif.map((t, i) => dugme('teklif' + i, `${i + 1}) ${t.hedef === donus ? 'Dönüş: ' : ''}${kisaAd(t.hedef)} · ${Math.round(t.mesafe / 1000)} km · ${t.yolcu} yolcu · ~${TL(ucretHesap({ ...t, m: 75, firma }).toplam)}`)).join('<br>') + (firma ? `<br>${dugme('birak', 'Otobüsü bırak (X)')}` : ''));
      }
      if (ozetSure > 0 && ozet) return kart.yaz(ozetYazi());
      if (ipucu > 0 && suruyor() && peron && !peronda()) return kart.yaz(`${B('Otobüs')} · sefer için ${yer.ad}<br>${KM(peronaUzak())} uzakta ${dugme('yol', 'Yol tarifi')}`);
      return kart.gizle();
    }
    const ad = B(`${kisaAd(sefer.bas)} - ${kisaAd(sefer.hedef)}`), bir = dugme('birak', 'Bırak (X)');
    if (sefer.asama === 'binis') return kart.yaz(`${ad} · yolcular biniyor ${sefer.binen}/${sefer.yolcu}<br><small>${kapiHedef ? 'Kapı açık, bekle' : 'Dur, kapı açılsın'}</small> ${bir}`);
    if (sefer.asama === 'inis') return kart.yaz(`${ad} · yolcular iniyor, kalan ${sefer.binen}`);
    const u = rota.kalan;
    kart.yaz(`${ad} · ${sefer.yolcu} yolcu · memnuniyet %${Math.round(sefer.m)}<br>Sıradaki: <b>${hedefYazi()}</b> · ${KM(u)}${sonBacak() ? '' : ` · varışa ${KM(kalanToplam())}`}${sonBacak() && u < 40 ? ' · <span style="color:#9fe39a">perona yanaş ve dur</span>' : ''}<br>Tahminî ücret ~${TL(ucretHesap(sefer).toplam)} ${atlanabilir() ? dugme('atla', 'Yolun kalanını geç (1)') : ''}${bir}`);
  }
  const tus = (n) => ctx.girdi?.tusuAldi?.('Digit' + n) || ctx.girdi?.tusuAldi?.('Numpad' + n);

  // ---- her kare ----
  function binisGuncelle(dt, v) {
    if (sefer.cikan === 0 && bekleyen.length) for (const w of bekleyen.splice(0)) { if (sefer.cikan < sefer.yolcu) { yuruyen.push({ ...w, bin: true }); sefer.cikan++; } else karBirak(w.k); } // bekleyenler ilk biner
    const yuruyecek = Math.min(sefer.yolcu, mobil ? 8 : 14);
    if (v < 0.6 && sefer.cikan < yuruyecek && yuruyen.length < HAVUZ && cikisSure <= 0) { const k = karAl(); if (k) { cikisSure = 0.55; const q = siraYeri(Math.min(9, yuruyen.length + 2)), w = { k, x: q.x, z: q.z, bin: true }; koy(w); yuruyen.push(w); sefer.cikan++; } }
    if (sefer.cikan >= yuruyecek && !yuruyen.some((w) => w.bin) && sefer.binen < sefer.yolcu && v < 0.6 && binisSure <= 0) { sefer.binen++; binisSure = 0.22; yolcuYaz(); } // kalanlar sayıyla
    if (sefer.binen >= sefer.yolcu) return kalk();
    if (peronaUzak() > 32) { if (sefer.binen >= 4) { yolcuTemizle(); kalk(); bildir(`Peronda yolcu kaldı, ${sefer.yolcu} kişiyle yoldasın`); } else birak('Yolcular binmeden kalktın, sefer iptal'); }
  }
  function inisGuncelle(dt, v) {
    if (v < 0.6 && kapiT > 0.9 && binisSure <= 0) {
      const n = sefer.yolcu - sefer.binen, yurur = n < (mobil ? 6 : 10); sefer.binen--; yolcuYaz(); if (yurur) indirBir(n); binisSure = yurur ? 0.9 : 0.2;
    }
    if (sefer.binen <= 0 || peronaUzak() > 40) bitir();
  }
  function memnuniyetGuncelle(dt, v) {
    const surulen = suruyor(); olcu.v = v; olcu.yanal = surulen ? Math.abs(s.hiz * (s.yawHiz ?? 0)) : 0; olcu.darbe = surulen ? s.sonDarbe ?? 0 : 0;
    const f = dt > 0 && surulen ? (sonHiz - v) / dt : 0; frenO += (Math.max(0, f) - frenO) * Math.min(1, dt * 6); olcu.fren = olcu.darbe > 0 ? 0 : frenO; sonHiz = v;
    olcu.kasabada = Math.hypot(s.x - ILCE_MERKEZ[0], s.z - ILCE_MERKEZ[1]) < 1100; olcu.bekliyor = surulen ? 0 : olcu.bekliyor + dt;
    mem.m = sefer.m; memnuniyetAdim(mem, olcu, dt); sefer.m = mem.m; olcu.sakin = mem.neden ? 0 : olcu.sakin + dt;
    uyariSure -= dt; sozSure -= dt;
    if (mem.neden && uyariSure <= 0) { bildir(`Yolcu: "${sec(SOZ[mem.neden])}"`); uyariSure = 9; sozSure = Math.max(sozSure, 25); }
    else if (olcu.bekliyor > 25 && uyariSure <= 0) { bildir(`Yolcu: "${sec(SOZ.bekle)}"`); uyariSure = 40; }
    else if (sozSure <= 0) { if (surulen) bildir(`Yolcu: "${sec(sefer.m > 60 ? SOZ.iyi : SOZ.kotu)}"`); sozSure = 100 + Math.random() * 80; }
    if (olcu.bekliyor > 240) birak('Yolcular beklemekten sıkıldı ve indi');
  }
  function guncelle(dt) {
    if (!yer) return;
    const v = Math.abs(s.hiz), kx = ctx.kamera.position.x, kz = ctx.kamera.position.z, yuk = Math.min(dt, 0.25);
    if (!peron && !peronKesin) { peronKur(false); if (!peron) peronKesin = true; }
    if (peron && !peronKesin && Math.hypot(peron.x - kx, peron.z - kz) < 290) { peronKesin = true; peronKur(true); }
    // aracın değişmesi (garaj): otobüs değilse sefer biter; yeni boyalı otobüsse yazı ve yolcular yeniden
    const m = model(); if (m !== sonModel) {
      if (sefer && !otobuste()) { if (sefer.asama === 'inis') bitir(); else { kapat(); bildir('Araç değişti: sefer bırakıldı'); } }
      if (firma && !otobuste()) { firma = false; if (eskiYakit !== null) s.yakit = eskiYakit; firmaOnce = null; eskiYakit = null; } // firma otobüsünün deposu kendi arabasına geçmesin
      else if (firma) { const e = seciliArac?.(); if (e?.tur === 'otobus') { firma = false; if (sefer) Object.assign(sefer, { firma: false, renk: e.renk ?? null, plaka: e.plaka ?? null, oncekiYakit: eskiYakit ?? sefer.oncekiYakit }); else if (eskiYakit !== null) s.yakit = eskiYakit; firmaOnce = null; eskiYakit = null; } } // garajdan kendi otobüsünü aldı
      if (sefer) { cagir('hatAyarla', `${kisaAd(sefer.bas)} - ${kisaAd(sefer.hedef)}`); yolcuYaz(); }
      if (otobuste() && !sefer) ipucu = 20; sonModel = m; ekranYazi = null; kapiT = kapiHedef; cagir('kapiAc', kapiT);
    }
    if (sefer && sefer.asama !== 'yolda') { // yolcu alıp indirirken otobüs yürürse kapılar kapanır, durunca açılır
      if (kapiHedef && v > 1.2) { kapiHedef = 0; bagajHedef = 0; ses(true); } else if (!kapiHedef && v < 0.6) { kapiHedef = 1; bagajHedef = 1; ses(false); }
    }
    if (kapiT !== kapiHedef) { kapiT += Math.sign(kapiHedef - kapiT) * Math.min(Math.abs(kapiHedef - kapiT), yuk * 1.1); cagir('kapiAc', kapiT); }
    if (bagajT !== bagajHedef) { bagajT += Math.sign(bagajHedef - bagajT) * Math.min(Math.abs(bagajHedef - bagajT), yuk * 0.9); cagir('bagajAc', bagajT); }
    binisSure -= yuk; cikisSure -= yuk; if (yuruyen.length) yuruyenGuncelle(yuk, v < 0.6);
    bekleyenGuncelle(yuk, kx, kz); firmaGuncelle(dt, kx, kz);
    if (ozetSure > 0) ozetSure -= dt; if (ipucu > 0) ipucu -= dt;

    if (sefer) seferGuncelle(dt, yuk, v);
    else {
      if (isaret.grup.visible) isaret.gizle(); // boks salonu sahneyi gizleyip geri açınca biten seferin işareti kalmasın
      if (firma && (ctx.kip.aktifAd !== 'arac' || peronaUzak() > 70)) firmaBirak('Firma otobüsünü bıraktın, kendi aracın yanında');
      const dur = suruyor() && peronda() && v < 0.4;
      if (!dur) { mesgul = false; mesgulSure = 0; } else if ((mesgulSure -= dt) <= 0) { mesgulSure = 0.5; const b = baskaIs(); if (b && !mesgul) bildir('Otobüs seferi için önce elindeki işi bitir'); mesgul = b; } // rakam tuşları çakışmasın
      if (dur && !mesgul && !teklif && !yuruyen.length) { teklifKur(); if (istek) { const t = teklif.find((q) => q.hedef === istek); istek = null; if (t) basla(t); } } else if ((!dur || mesgul) && teklif) teklif = null;
      if (teklif) { for (let i = 0; i < teklif.length; i++) if (tus(i + 1)) { basla(teklif[i]); break; } if (firma && teklif && ctx.girdi?.tusuAldi?.('KeyX')) birak(null); }
    }
    if ((kartSure -= dt) <= 0) { kartSure = 0.25; kartCiz(); ekranGuncelle(); }
  }
  function seferGuncelle(dt, yuk, v) {
    sefer.sure += dt;
    if (suruyor() && ctx.girdi?.tusuAldi?.('KeyX')) { birakIste(); if (!sefer) return; }
    if (sefer.asama === 'binis') return binisGuncelle(dt, v);
    if (sefer.asama === 'inis') return inisGuncelle(dt, v);
    const h = hedefNokta(), eski = sefer.kalanBacak, sicradi = sonX !== null && Math.hypot(s.x - sonX, s.z - sonZ) > 60 + v * dt * 3; sonX = s.x; sonZ = s.z;
    if (sicradi) rotaSil(); else if (suruyor()) sefer.gidilen += v * dt;
    rotaGuncelle(dt, h); sefer.kalanBacak = rota.kalan;
    if (sicradi && !kendimTasidim && eski - rota.kalan > 300) sefer.atlanan = Math.min(sefer.mesafe, sefer.atlanan + eski - rota.kalan); // haritadan gitti
    kendimTasidim = false;
    memnuniyetGuncelle(yuk, v); if (!sefer) return;
    isaret.goster(h.x, yuzey(h.x, h.z), h.z); isaret.nabiz(dt);
    if ((kayitSure -= dt) <= 0) { kayitSure = rota.kalan < 3000 ? 2 : 10; kaydet(); } // sayfa kapanırken bir kez daha (pagehide)
    if (atlanabilir() && tus(1)) return void atla();
    if (sonBacak() && suruyor() && peronda() && v < 0.5) durSure += dt; else durSure = 0;
    if (durSure > 0.6) { durSure = 0; sefer.asama = 'inis'; sefer.binen = sefer.yolcu; kapiHedef = 1; bagajHedef = 1; binisSure = 0; kayitSil(); isaret.gizle(); rotaSil(); ses(false); for (const w of bekleyen.splice(0)) karBirak(w.k); bildir(`${yer.ad}: yolcular iniyor`); }
  }

  // ---- öbür ilçeden süren sefer ----
  {
    let ham = null; try { ham = depo('sessionStorage')?.getItem(DEPO) ?? null; } catch { /* depolama kapalı */ }
    kayitSil();
    const k = ham && yer ? kayitDevam(kayitCoz(ham), ILCE, ILCE_GECIS) : null;
    if (k && (otobuste() || uygula('otobus', k.renk ?? undefined, k.plaka ?? undefined))) {
      firma = k.firma; if (firma) { firmaOnce = seciliArac?.() ?? null; eskiYakit = k.eskiYakit; }
      if (k.yakit !== null) s.yakit = k.yakit;
      sefer = { ...k, asama: 'yolda', hedef: k.yol.at(-1), binen: k.yolcu, cikan: k.yolcu, sonraki: yolUzunluk(k.yol, k.i + 1), gidilen: 0 };
      ctx.yolAgi?.ilceYukle?.(); if (ctx.kip.aktifAd !== 'arac') ctx.kip.gec('arac'); // garajda son seçilen 4x4 ise oyun onunla açılır
      sozSure = 40; kaydet();
      setTimeout(() => { if (sefer) bildir(k.yanlis ? `Yanlış yoldasın: ${kisaAd(sefer.hedef)} için ${hedefYazi()}` : `Sefer sürüyor: ${sefer.yolcu} yolcu, sıradaki ${hedefYazi()}`); }, 6000);
    } else if (ham) setTimeout(() => bildir('Yarım kalan otobüs seferi kapandı'), 8000);
    globalThis.addEventListener?.('pagehide', () => { if (sefer?.asama === 'inis') bitir(); else kaydet(); }); // yolcular inerken kapanırsa ücret kaybolmasın
  }

  const api = {
    guncelle, birak, atla,
    rota: () => (sefer?.asama === 'yolda' ? rota.cizim : null),
    durum: () => (sefer ? { asama: sefer.asama, hedefIlce: sefer.hedef, hedefAd: peronYeri(sefer.hedef)?.ad ?? ilceAdi(sefer.hedef), yolcu: icerde(), kalan: Math.round(kalanToplam()), memnuniyet: Math.round(sefer.m), ucret: ucretHesap(sefer).toplam, firma, sonraki: hedefYazi(), hedefYer: hedefNokta(), atlanabilir: atlanabilir() } : null),
    seferBasla(hedef = null) { // peronda, otobüsteyken hemen başlar; peronda yayaysa firma otobüsüyle; uzaktaysa yol tarifi kurulur ve varınca başlar (false döner)
      if (sefer || !yer) return false;
      const h = hedef ?? seferListesi(ILCE, donus)[0]?.hedef, p = h && h !== ILCE ? seferPlani(ILCE, h) : null; if (!p) { bildir(KILITLI); return false; }
      const k = ctx.kip.konum?.() ?? s, yakin = peron && Math.hypot(k.x - peron.x, k.z - peron.z) < 30;
      if (yakin && !suruyor() && !otobusuVar() && !firmaBin()) return false;
      if (yakin && suruyor() && peronda() && Math.abs(s.hiz) < 1) return basla({ ...p, yolcu: EN_AZ + Math.floor(Math.random() * (EN_COK - EN_AZ + 1)) });
      istek = h; yolTarifi(); bildir(`${kisaAd(h)} seferi için ${yer.ad}: ${otobusuVar() ? 'otobüsünle perona yanaş' : 'peronda bekleyen firma otobüsüne bin (F)'}`);
      return false;
    },
    get tamamlanan() { return tamam; },
    peron: () => (peron ? { x: peron.x, z: peron.z, yon: peron.yon, ad: yer.ad } : null),
    kendiYakit: () => (firma && eskiYakit !== null ? eskiYakit : sefer?.asama === 'binis' ? Math.min(s.yakit, sefer.oncekiYakit) : s.yakit), // birak() ile aynı hesap: firma otobüsünün ya da kalkmamış seferin dolu deposu kayda geçmez
    // deneme (araclar/agir-sefer-dene.mjs)
    _dene: { firmaBin, teklifSec: (i) => basla(teklif?.[i]), sefer: () => sefer, konumla, teklif: () => teklif, firma: () => firma, sayi: () => ({ havuz: havuz.length, yuruyen: yuruyen.length, bekleyen: bekleyen.length }) },
  };
  return api;
}
