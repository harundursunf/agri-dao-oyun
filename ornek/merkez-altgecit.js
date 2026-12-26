// Ağrı Merkez, Yeni Van Caddesi / Kağızman yolu alt geçidi: iki rampa, istinat duvarları, korkuluk, tavan, iç ışıklar; üstünden Hanibaba Bulvarı geçer.
// Uydudan ölçülen: duvarların yeri ve eni (içi 9 m), rampaların boyu (kuzey 76 m, güney 76,5 m), kapalı kısım (65 m), üstteki iki döşeli ada, yan yollar.
// Videodan (yalnız bakıldı): açık renk, seyrek koyu taşlı karo duvar; koyu taş dış yüz; harpuşta üstünde paslanmaz korkuluk; ortada kırmızı-beyaz
// bordür; rampa başında mavi levha ve sarı-siyah şerit. Tahmin: derinlik (5,4 m; serbest yükseklik ~4,4 m), iç duvarın rengi, ışıkların dizilişi,
// kuzey ağzı (videoda yok; güneyin aynısı, yazısız), adaların döşemesi. Ağızdaki yazı sadeleştirildi (kurum adı ve arması yok).
//   altGecitVeri(sehir): caddeVeri'den sonra, dunyaKur'dan önce. Rampa ve tünel yolunu sehir.yollar'dan alıp sehir.altYollar'a koyar (harita, rota, trafik oradan
//     okur; bu modül çizer), yan yolları uydudaki yerine çeker, sehir.araziAlcalt (arazi ağı burada 7,5 m alçalır) ve sehir.altAlan (kaldırım, ağaç, direk konmaz) verir.
//   altGecitKur(zemin, { mobil, dizin }): çizim + iki katlı yüzey. Dönen konum(x, z) her karede oyuncunun yeriyle çağrılır: tavanın altında mı üstünde mi
//     olduğu rampadan girip girmediğinden bilinir (kapalı kısımda aynı noktada iki kat var).
import * as THREE from './lib/three.module.js';
import { AYAR, PALET, karistir } from './sahne.js';
import { YolParcalar, YOL_TUR } from './yol-malzeme.js';
import { caddeler } from './ilce-cadde.js';
import { inceEngelEkle } from './ince-engel.js';

export const ALTGECIT = { x: 46, z: 105, r: 170 };
const ZK = -3.5, PK = 72.5, PG = 137.5, ZG = 214;   // z: kuzey rampa başı, kuzey ağız, güney ağız, güney rampa başı
const YOL0 = -6, YOL1 = 226, REF0 = ZK + 1, REF1 = 239; // asfaltın uçları; ortadaki bordürün uçları (güneyde caddeye uzar)
const YARI = 4.5, KAL = 0.5, DIS = YARI + KAL, PAY = 0.5, DER = 5.4, PARAPET = 0.85, RY = 0.22; // iç yarı en, duvar kalınlığı, yol payı (sahne.js 'ana'), derinlik, bordürün yarı eni
const YAN_K = 4.4, YAN_G = 5;                        // yan yolların eni (kuzey, güney)
const r2 = (v) => Math.round(v * 100) / 100, sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = (t) => { t = sik(t); return t * t * (3 - 2 * t); };

// ---- eksen: yol neredeyse tam kuzey-güney; her şey z'ye göre. X(z): eksenin x'i (köşeleri ±12 m yumuşatılmış) ----
const E = [[-60, 57.17], [ZK, 53.15], [PK, 47.75], [PG, 41.7], [ZG, 37.2], [REF1, 35.3], [280, 32.3]], T0 = -44, TN = 310;
const hamX = (z) => { let i = 1; while (i < E.length - 1 && E[i][0] < z) i++; const [a, b] = [E[i - 1], E[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); };
const XT = Float64Array.from({ length: TN }, (_, i) => { let t = 0; for (let k = -12; k <= 12; k++) t += hamX(T0 + i + k); return t / 25; });
const tablo = (T, z) => { const f = sik(z - T0, 0, TN - 1.001), i = Math.floor(f); return T[i] + (T[i + 1] - T[i]) * (f - i); };
export const altX = (z) => tablo(XT, z);
const rampada = (z) => (z > ZK && z < PK) || (z > PG && z < ZG), kapali = (z) => z >= PK && z <= PG;
const uUc = (z) => (z < PK ? z - ZK : z > PG ? ZG - z : 1e3), boy = (z) => (z < 105 ? PK - ZK : ZG - PG); // rampa başından uzaklık
const egri = (t) => { const c = 0.21, m = 2 * c * (1 - c); t = sik(t); return t < c ? (t * t) / m : t > 1 - c ? 1 - ((1 - t) ** 2) / m : (t - c / 2) / (1 - c); }; // başta ve dipte düşey kurp

// ---- yan yollar (uydu; bina köşelerinin arasından): [x, z] ----
const yan = (d) => (z) => [r2(altX(z) + d), z];
const BATI_KUZEY = [[56.4, -36.2], [49.2, -19], [46.3, -7], ...[ZK, 8.9, 22, 40, 58, PK].map(yan(-(DIS + 0.3 + YAN_K / 2))), [39.6, 85], [39.8, 101.7]];
const DOGU_KUZEY = [[55.94, 100.86], [55.6, 86], ...[PK, 58, 40, 22, 8.9, ZK].map(yan(DIS + 0.3 + YAN_K / 2)), [58.6, -21], [56.4, -36.2]];
const BATI_GUNEY = [[39.8, 101.7], [39, 110.48], [35.4, 134.5], ...[138.2, 155, 173, 193, ZG].map(yan(-(DIS + 0.3 + YAN_G / 2))), [28.6, 224], [29.88, 251.5]];
const DOGU_GUNEY = [[38.75, 251.79], [42.6, 230], ...[ZG, 199, 186, 170.1, 154, 138.2].map(yan(DIS + 0.3 + YAN_G / 2)), [55.44, 109.59], [55.94, 100.86]];
const xOku = (P, z) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; if ((z - a[1]) * (z - b[1]) <= 0 && a[1] !== b[1]) return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); } return NaN; };
// üstteki iki döşeli ada: ağız ile bulvar arası, yan yolların arasında. z(x): bulvar kenarı (ilce-cadde.js'in taşıdığı kolların kenarı)
const ADALAR = [
  { z0: () => PK + KAL, z1: (x) => 101.7 - (x - 39.8) * 0.052 - 3.2, b: (z) => xOku(BATI_KUZEY, z) + YAN_K / 2, d: (z) => xOku(DOGU_KUZEY, z) - YAN_K / 2 },
  { z0: (x) => 110.48 - (x - 39) * 0.054 + 3.2, z1: () => PG - KAL, b: (z) => xOku(BATI_GUNEY, z) + YAN_G / 2, d: (z) => xOku(DOGU_GUNEY, z) - YAN_G / 2 },
];
const adada = (x, z) => ADALAR.some((a) => z > a.z0(x) && z < a.z1(x) && x > a.b(z) && x < a.d(z));

// ================= veri =================
export function altGecitVeri(sehir) {
  if (!Array.isArray(sehir?.yollar)) return { yol: 0 };
  const y0 = sehir.yollar, uc = (y, son) => (son ? y.p.slice(-2) : y.p.slice(0, 2)), yakin = (q, x, z, r = 1.5) => Math.hypot(q[0] - x, q[1] - z) < r;
  const tunel = y0.find((y) => y.tunel && y.p?.length >= 4 && yakin(uc(y, 1), 50.7, 73.3)); if (!tunel) return { yol: 0 }; // ikinci çağrı ya da başka veri
  const bul = (ax, az, bx, bz) => y0.find((y) => y.p?.length >= 4 && y.s === 'ana' && yakin(uc(y), ax, az) && (bx === undefined || yakin(uc(y, 1), bx, bz)));
  const rampa = bul(35.7, 219.3, 41.1, 138.2), kuzey = bul(50.7, 73.3), YAN = [[bul(58.2, -36.2, 43.62, 101.47), BATI_KUZEY, YAN_K], [bul(55.94, 100.86, 58.2, -36.2), DOGU_KUZEY, YAN_K], [bul(43.62, 101.47, 29.88, 251.5), BATI_GUNEY, YAN_G], [bul(38.75, 251.79, 55.94, 100.86), DOGU_GUNEY, YAN_G]];
  if (!rampa || !kuzey || YAN.some((q) => !q[0])) { console.warn('alt geçit: yollar haritada bulunamadı, düz yol kaldı'); return { yol: 0 }; }
  // ortak köşeler: yan yollarla birlikte onlara bağlı sokakların ucu da taşınır (ağ kopmaz)
  const N0 = [r2(altX(YOL0)), YOL0], N1 = [r2(altX(YOL1)), YOL1], TASI = [[58.2, -36.2, 56.4, -36.2], [43.62, 101.47, 39.8, 101.7], [42.67, 110.25, 39, 110.48], [35.7, 219.3, ...N1], [49, 8.9, ...yan(-(DIS + 0.3 + YAN_K / 2))(8.9)], [32.6, 173, ...yan(-(DIS + 0.3 + YAN_G / 2))(173)], [45.6, 170.1, ...yan(DIS + 0.3 + YAN_G / 2)(170.1)]];
  for (const y of y0) if (y.p) for (let i = 0; i < y.p.length; i += 2) for (const [a, b, c, d] of TASI) if (Math.abs(y.p[i] - a) < 0.06 && Math.abs(y.p[i + 1] - b) < 0.06) { y.p[i] = c; y.p[i + 1] = d; break; }
  for (const [y, P, g] of YAN) { y.p = P.flat(); y.g = g; }
  kuzey.p.splice(0, kuzey.p.findIndex((v, i) => !(i % 2) && kuzey.p[i + 1] < -30), ...N0); // haritadaki tek çizgi kuzeyde rampanın başından başlar
  // güneyde caddenin iki kolu tek noktada birleşmez: her biri kendi şeridine bağlanır (batı şeridi güneye, doğu şeridi kuzeye iner)
  const serit = (d, z) => [r2(altX(z) + d), z], KOL = 3.4, UC = { '-1': N1, 1: N1 };
  for (const y of y0) if (y.cadde === 'Yeni Van Caddesi' && y.p) {
    const s = yakin(uc(y), ...N1, 0.1) ? -1 : yakin(uc(y, 1), ...N1, 0.1) ? 1 : 0; if (!s) continue; const q = []; for (let i = 0; i < y.p.length; i += 2) if (!yakin([y.p[i], y.p[i + 1]], ...N1, 0.1)) q.push([y.p[i], y.p[i + 1]]);
    for (const n of q) if (n[1] < REF1 + 4 && (n[0] - altX(n[1])) * s < KOL) n[0] = serit(KOL * s, n[1])[0]; UC[s] = serit(KOL * s, YOL1); y.p = (s < 0 ? [UC[s], ...q] : [...q, UC[s]]).flat();
  }
  sehir.yollar = y0.filter((y) => y !== tunel && y !== rampa);
  // trafik aracı yol çizgisinin 1,5 m sağından gider (trafik.js): çizgi bordüre yakın, araç şeridin ortasında
  const iz = (s) => [N0, ...[[0.8, 8], [0.8, PK], [0.8, PG], [0.8, 210]].map(([d, z]) => serit(d * s, z)), UC[s]], alt = (P) => ({ s: 'ana', g: YARI, k: 0, ad: 'Yeni Van Caddesi', ty: 1, alt: 1, p: P.flat() });
  sehir.altYollar = [alt(iz(-1)), alt(iz(1).reverse())];
  const ada = (a) => { const o = [], z0 = a.z0(47), z1 = a.z1(47); for (let i = 0; i <= 4; i++) { const z = z0 + ((z1 - z0) * i) / 4; o.push([(a.b(z) + a.d(z)) / 2, z, a.d(z) - a.b(z)]); } return { s: 'ana', g: Math.max(...o.map((q) => q[2])), p: o.flatMap((q) => [q[0], q[1]]), ty: 1 }; };
  sehir.altAlan = [{ s: 'ana', g: 2 * DIS + 0.5, ty: 1, p: [YOL0, 20, 46, PK, 105, PG, 160, 188, 208, YOL1].flatMap((z) => [altX(z), z]) }, ...ADALAR.map(ada)];
  sehir.araziAlcalt = [...(sehir.araziAlcalt ?? []), { x0: 3.5, x1: 84.5, z0: -22.7, z1: 234.1, dus: DUS }];
  // mahalle çiziminde yan yola taşan ya da değen üç binanın kenarı 0,3–2,5 m geri alınır (çizim payı); bahçe duvarının ucu da
  const KENAR = [[44.3, -21.5, 41.8], [43.3, 3.2, 41.6], [43.1, 19.6, 41.3], [43.4, 12.8, 41.5], [62.6, 6.7, 63.2], [63.1, -9.3, 63.4]]; let bina = 0;
  for (const b of sehir.binalar ?? []) for (let i = 0; i < (b.p?.length ?? 0); i += 2) for (const [x, z, n] of KENAR) if (Math.abs(b.p[i] - x) < 0.15 && Math.abs(b.p[i + 1] - z) < 0.15) { b.p[i] = n; bina++; }
  for (const w of sehir.mahalleDuvar ?? []) { const p = w.p ?? w; for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - 42.1) < 0.15 && Math.abs(p[i + 1] - 11.9) < 0.15) p[i] = 41.4; }
  const YK = YAN.map(([, P, g]) => { const X = P.map((q) => q[0]), Z = P.map((q) => q[1]), p = g / 2 + 1; return [Math.min(...X) - p, Math.max(...X) + p, Math.min(...Z) - p, Math.max(...Z) + p]; }); // yan yolların kutusu (pay en çok 0,6 m)
  const yolda = (x, z, pay) => (z > ZK - 4 && z < ZG + 4 && Math.abs(x - altX(z)) < DIS + pay) || YAN.some(([, P, g], n) => x > YK[n][0] && x < YK[n][1] && z > YK[n][2] && z < YK[n][3] && P.some((b, i) => { if (!i) return false; const a = P[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = sik(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < g / 2 + pay; }));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !yolda(x, z, 0.6));
  let direk = 0; for (const c of caddeler()) if (c.direk) { const n = c.direk.length; c.direk = c.direk.filter((q) => !yolda(q.x, q.z, 0.5)); direk += n - c.direk.length; } // bulvarın direği yeni yerine çekilen yolda kalmasın
  return { yol: 6, bina, direk };
}
export const altGecitBos = (x, z) => z > ZK - 4 && z < REF1 + 1 && Math.abs(x - altX(z)) < DIS + 1.2;
const DUS = 7.5; // arazi ağının burada alçaldığı miktar (tünel tabanından 2,6 m aşağıda kalır)

// ================= yüzey ve çarpışma (çizimden bağımsız; deneme betiği de bunu kullanır) =================
export function altGecitYuzey(zemin, { dizin = null } = {}) {
  const yer = zemin.y.bind(zemin); // caddenin olduğu ilk arazi
  const ST = Float64Array.from({ length: TN }, (_, i) => { let t = 0; for (let k = -14; k <= 14; k += 2) t += yer(altX(T0 + i + k), T0 + i + k); return t / 15; }), S = (z) => tablo(ST, z);
  const taban = (x, z) => { const u = uUc(z); if (u <= 0) return yer(x, z) + PAY; const k = yum(u / 14); return yer(x, z) * (1 - k) + S(z) * k + PAY - DER * egri(u / boy(z)); };
  const tavan = (z) => S(z) - 0.45;
  let ic = false, ox = 1e9, oz = 1e9; // ic: oyuncu rampada ya da tavanın altında; ox, oz: son yeri
  const konum = (x, z) => {
    const d = Math.abs(x - altX(z)), atla = Math.hypot(x - ox, z - oz) > 20; ox = x; oz = z; if (atla) ic = false; // ışınlanınca üstte başlar
    if (rampada(z)) ic = d < (ic ? 6 : YARI); else if (kapali(z)) ic = ic && d < 6; else ic = false;
  };
  const kutuda = (x, z) => x > 25 && x < 66 && z > YOL0 && z < REF1 + 2;
  // yüzey: null = burası eskisi gibi. Duvara yakın teker, oyuncunun bulunduğu yanın yüzeyinde kalır (duvarın öbür yanına düşmez)
  const kot = (x, z, altta) => {
    const d = Math.abs(x - altX(z)); if (z >= YOL1 || d > 6) return adada(x, z) ? yer(x, z) + PAY + 0.15 : null;
    if (altta && z > ZK && z < ZG) return taban(sik(x, altX(z) - YARI, altX(z) + YARI), z);
    if (!kapali(z)) return d < 3.4 ? taban(x, z) : d < DIS + 0.3 ? yer(x, z) + PAY : null;
    return adada(x, z) ? yer(x, z) + PAY + 0.15 : null;
  };
  const sar = (ad, pay = 0) => { const eski = zemin[ad]; if (eski) zemin[ad] = (x, z, ...k) => { if (kutuda(x, z)) { const y = kot(x, z, ic); if (y !== null) return y; } return eski.call(zemin, x, z, ...k); }; };
  sar('yuzeyY'); sar('gorunurY');
  zemin.y = (x, z) => { const y = yer(x, z); return kutuda(x, z) && z > ZK && z < ZG && (ic || rampada(z)) && Math.abs(x - altX(z)) < (ic ? 6 : 3.4) ? Math.min(y, taban(x, z) - 0.06) : y; };
  const eskiYol = zemin.yolUstunde; if (eskiYol) zemin.yolUstunde = (x, z, ...k) => (kutuda(x, z) && z > YOL0 && z < YOL1 && Math.abs(x - altX(z)) < DIS + 0.2 ? 'ana' : eskiYol.call(zemin, x, z, ...k));
  // oyuncudan başkaları: bulvardaki araç ve yaya hep üstte; kuzey-güney giden trafik aracı alt geçitte
  zemin.ustYuzey = (x, z) => { const e = ic; ic = false; const y = zemin.yuzeyY(x, z); ic = e; return y; };
  zemin.yuzeyKat = (a, x, z) => (z > ZK && z < ZG && Math.abs(x - altX(z)) < YARI && Math.abs(Math.cos(a.yon)) > 0.7 ? taban(x, z) : zemin.ustYuzey(x, z));
  zemin.yayaYok = (x, z) => z > ZK - 1 && z < ZG + 1 && !kapali(z) && Math.abs(x - altX(z)) < DIS + 0.4;
  zemin.tavanY = (x, z) => (ic && kapali(z) && Math.abs(x - altX(z)) < 6 ? tavan(z) : null);

  // katı yerler: duvarlar, ağızların üstündeki parapet, orta bordür. Oyuncunun olduğu yana göre kalın sayılır (hızlı araç bir karede öbür yana geçemesin)
  const kati = (x, z) => {
    if (!kutuda(x, z)) return null;
    const X = altX(z), d = x - X, a = Math.abs(d), y = d < 0 ? -1 : 1, pd = ox - altX(oz), pa = Math.abs(pd), py = pd < 0 ? -1 : 1, yanda = Math.hypot(ox - x, oz - z) < 8;
    const sonuc = (nx, nz, m) => ({ nx, nz, mesafe: Math.max(0, m), px: x + nx * m, pz: z + nz * m });
    if (z > REF0 && z < REF1 && (ic || !kapali(z)) && a < 1.3) { // bordür
      const boyda = yanda && oz > REF0 - 0.2 && oz < REF1 + 0.2 && pa < 7; if (boyda ? d * py < RY : a < RY) return boyda ? sonuc(py, 0, RY - d * py) : sonuc(yanda && oz < REF0 ? 0 : yanda && oz > REF1 ? 0 : y, yanda && oz < REF0 ? -1 : yanda && oz > REF1 ? 1 : 0, RY);
    }
    if (ic) return z > ZK && z < ZG && a > YARI && a < 6.5 ? sonuc(-y, 0, a - YARI) : null;
    if (!kapali(z) && z > ZK && z < ZG && a < DIS && (a > YARI || (yanda && pa > DIS - 0.2 && y === py && a > 3))) return yanda && (oz < ZK || oz > ZG) ? sonuc(0, oz < ZK ? -1 : 1, oz < ZK ? z - ZK : ZG - z) : sonuc(y, 0, DIS - a);
    if (a < DIS) { // ağzın üstündeki parapet: yukarıdan rampaya düşülmez
      const kz = z < PK + KAL && z > PK - (yanda && oz > PK ? 2 : 0), gz = z > PG - KAL && z < PG + (yanda && oz < PG ? 2 : 0);
      if (kz || gz) return yanda && pa > DIS ? sonuc(y, 0, DIS - a) : sonuc(0, kz ? 1 : -1, kz ? PK + KAL - z : z - PG + KAL);
    }
    return null;
  };
  const enYakin = (x, z, r) => { // yayanın kaydırılması için: içinde değilken de en yakın duvar yüzü
    const k = kati(x, z); if (k) return k; if (!kutuda(x, z) || z < ZK || z > ZG) return null; const d = x - altX(z), a = Math.abs(d), y = d < 0 ? -1 : 1, A = [];
    if (ic) { A.push([YARI - a, -y, 0]); A.push([a - RY, y, 0]); } else if (!kapali(z)) A.push([a - DIS, y, 0]); else if (a < DIS) A.push(z < 105 ? [z - PK - KAL, 0, 1] : [PG - KAL - z, 0, -1]);
    let en = null; for (const [m, nx, nz] of A) if (m >= 0 && m < r && (!en || m < en.mesafe)) en = { mesafe: m, nx, nz, px: x - nx * m, pz: z - nz * m }; return en;
  };
  if (dizin?.icinde) {
    const { icinde, enYakinKenar, kesisim } = dizin;
    dizin.icinde = (x, z, ...k) => !!kati(x, z) || icinde.call(dizin, x, z, ...k);
    if (enYakinKenar) dizin.enYakinKenar = (x, z, r = 6) => { const a = enYakin(x, z, r), b = enYakinKenar.call(dizin, x, z, r); return a && (!b || a.mesafe <= b.mesafe || kati(x, z)) ? a : b; };
    if (kesisim) dizin.kesisim = (ax, az, bx, bz) => { // kamera, altta duvarın içinden geçmesin
      const t = kesisim.call(dizin, ax, az, bx, bz); if (!ic) return t; const a = ax - altX(az), b = bx - altX(bz), s = YARI - 0.25; if (Math.abs(b) <= s || Math.abs(a) >= s) return t;
      const u = ((b < 0 ? -s : s) - a) / (b - a); return u > 0.02 && u < (t ?? 1) ? u : t;
    };
  } else { const eskiE = zemin.engelMi; zemin.engelMi = (x, z, ...k) => !!kati(x, z) || (eskiE ? !!eskiE.call(zemin, x, z, ...k) : false); }
  return { yer, S, taban, tavan, konum, kati, altta: () => ic, ust: (x, z) => yer(x, z) + PAY + 0.45 + (PARAPET - 0.45) * yum(uUc(z) / 4) };
}

// ================= doku: tek atlas (üst: karo duvar 8 × 6,4 m; koyu taş; bordür; beton; en altta döşeme, levha, yazı) =================
const DB = 1024, V = (py) => 1 - py / DB, BANT = { karo: [0, 640], koyu: [658, 788], bordur: [804, 850], beton: [866, 900] }, HUC = { parke: [2, 110], levha: [130, 238], sevron: [258, 366], yazi: [386, 834], metal: [860, 1000] }, HY = [914, 1022];
function doku(mobil) {
  const c = document.createElement('canvas'); c.width = c.height = mobil ? 512 : 1024; const g = c.getContext('2d'); g.scale(c.width / DB, c.width / DB); let t = 7; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const D = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  D('#b5b1a7', 0, 0, DB, DB); D('#c9c5ba', 0, 0, DB, 649);
  for (let j = 0; j < 10; j++) for (let i = -1; i < 8; i++) { const x = i * 128 + (j % 2) * 64, y = j * 64, a = r(), ren = a < 0.13 ? ['#5e6163', '#6c6e6e', '#53575a'][j % 3] : a < 0.24 ? '#a5a198' : ['#ccc8bd', '#c5c1b5', '#d1cdc3', '#c8c3b8'][Math.floor(r() * 4)]; const kay = i < 0 || x + 128 > DB ? [0, i < 0 ? DB : -DB] : [0]; if (i < 0) continue; for (const k of kay) { if (a < 0.13) D(ren, x + k + 14, y + 7, 100, 50); else D(ren, x + k, y, 128, 64); D('rgba(90,86,78,0.35)', x + k, y, 1.6, 64); } D('rgba(90,86,78,0.35)', 0, y, DB, 1.6); }
  D('#5c5852', 0, 649, DB, 147); for (let i = 0; i < 8; i++) { D(['#625e57', '#57534d', '#5f5b54', '#6a655d'][i % 4], i * 128, 649, 126, 147); D('#3d3a36', i * 128 + 126, 649, 2, 147); }
  for (let i = 0; i < 8; i++) { D(i % 2 ? '#a93230' : '#dedad2', i * 128, 796, 128, 62); D('rgba(30,28,26,0.5)', i * 128, 796, 2, 62); }
  D('#a8a59d', 0, 858, DB, 49); for (let i = 0; i < 8; i++) D('rgba(50,48,45,0.35)', i * 128, 858, 2.5, 49);
  for (let i = 0; i < 2600; i++) { const y = r() * 907; D(`rgba(${r() < 0.5 ? '40,38,34' : '235,232,224'},${0.03 + r() * 0.07})`, r() * DB, y, 1 + r() * 9, 1 + r() * 3); }
  for (let i = 0; i < 70; i++) { const x = r() * DB; D(`rgba(70,66,58,${0.03 + r() * 0.06})`, x, 0, 2 + r() * 7, 40 + r() * 300); } // akıntı izi
  // döşeme (2 × 2 m)
  D('#b9ad97', 0, 907, 120, 117); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { D(['#bfb39d', '#b3a78f', '#c6baa5', '#aca089'][Math.floor(r() * 4)], 2 + i * 22 + 1, 914 + j * 22 + 1, 20, 20); }
  // levha: mavi, iki yandan gidiniz
  D('#1f5fae', 120, 907, 128, 117); g.strokeStyle = '#f4f5f6'; g.lineWidth = 5; g.beginPath(); g.arc(184, 968, 49, 0, 6.2832); g.stroke(); g.fillStyle = '#f4f5f6'; for (const y of [1, -1]) { g.save(); g.translate(184 + y * 6, 944); g.rotate(-y * 0.72); g.fillRect(-5, 0, 10, 34); g.beginPath(); g.moveTo(-14, 30); g.lineTo(14, 30); g.lineTo(0, 50); g.fill(); g.restore(); }
  D('#e9b61c', 248, 907, 128, 117); g.save(); g.beginPath(); g.rect(248, 907, 128, 117); g.clip(); g.fillStyle = '#1b1b1c'; for (let i = -1; i < 4; i++) { g.beginPath(); g.moveTo(248 + i * 48, 1024); g.lineTo(248 + i * 48 + 24, 1024); g.lineTo(248 + i * 48 + 24 + 60, 907); g.lineTo(248 + i * 48 + 60, 907); g.fill(); } g.restore();
  D('#d4d2cb', 376, 907, 466, 117); g.font = '900 88px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(60,50,36,0.45)'; g.fillText('AĞRI', 613, 977); g.fillStyle = '#8a7348'; g.fillText('AĞRI', 610, 973);
  D('#ffffff', 842, 907, 182, 117);
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.wrapS = THREE.RepeatWrapping; d.anisotropy = 8; return d;
}

// ================= çizim =================
export function altGecitKur(zemin, { mobil = false, dizin = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'altgecit';
  const Y = altGecitYuzey(zemin, { dizin }), { yer, S, taban, tavan, ust } = Y, renk = new THREE.Color(), kap = () => ({ P: [], N: [], U: [], R: [], I: [] }), A = kap(), B = kap(); // A: dış (gün ışığı), B: tavanın altı (ışığı köşe renginde)
  const rk4 = (k) => { if (Array.isArray(k)) return k; renk.set(k); const q = [renk.r, renk.g, renk.b]; return [q, q, q, q]; };
  const dortgen = (K, a, b, c, d, n, uv, k = '#ffffff') => { // köşeler sırayla; yüz n'e baksın
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], on = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] >= 0, o = K.P.length / 3;
    K.P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) K.N.push(...n); K.U.push(...uv); for (const q of rk4(k)) K.R.push(...q); K.I.push(...(on ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
  };
  const huc = (h, x0 = 0, x1 = 1, y0 = 0, y1 = 1) => { const [a, b] = HUC[h], u = (t) => (a + (b - a) * t) / DB, v = (t) => V(HY[1] + (HY[0] - HY[1]) * t); return [u(x0), v(y0), u(x1), v(y0), u(x1), v(y1), u(x0), v(y1)]; };
  const DUZ = huc('metal'), bv = (b, t) => V(BANT[b][1] + (BANT[b][0] - BANT[b][1]) * t); // banda göre v (0 alt, 1 üst)
  const kv = (dy) => V(Math.min(638, dy * 100)); // karo: duvarın üstünden dy metre aşağısı
  const aralik = (a, b, adim) => { const n = Math.max(1, Math.round((b - a) / adim)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const boru = (K, P, r, n, k) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, dik = Math.abs(t[1]) / l > 0.9, u = dik ? [1, 0, 0] : (() => { const q = Math.hypot(t[0], t[2]); return [-t[2] / q, 0, t[0] / q]; })(), w = [(t[1] * u[2] - t[2] * u[1]) / l, (t[2] * u[0] - t[0] * u[2]) / l, (t[0] * u[1] - t[1] * u[0]) / l]; for (let j = 0; j < n; j++) { const f = (j / n) * 6.2832, g = ((j + 1) / n) * 6.2832, N = (q) => [0, 1, 2].map((e) => u[e] * Math.cos(q) + w[e] * Math.sin(q)), n0 = N(f), n1 = N(g), k0 = (p, m) => p.map((v, e) => v + m[e] * r); dortgen(K, k0(a, n0), k0(a, n1), k0(b, n1), k0(b, n0), N((f + g) / 2), DUZ, k); } } };
  const AD = mobil ? 5 : 3, X = altX, HARP = '#e2dfd8', KOR = '#c3c8cb', kor = [], yolS = (x, z) => yer(x, z) + PAY;

  // ---- rampa duvarları ----
  for (const [z0, z1] of [[ZK, PK], [PG, ZG]]) for (const y of [1, -1]) {
    const Z = aralik(z0, z1, AD), xi = (z) => X(z) + YARI * y, xo = (z) => X(z) + DIS * y, h = (z) => ust(X(z) + (YARI + 0.25) * y, z), hat = [];
    for (let i = 1; i < Z.length; i++) {
      const a = Z[i - 1], b = Z[i], u0 = a / 8, u1 = b / 8, ha = h(a), hb = h(b), ta = taban(xi(a), a) - 0.08, tb = taban(xi(b), b) - 0.08;
      dortgen(A, [xi(a), ta, a], [xi(b), tb, b], [xi(b), hb, b], [xi(a), ha, a], [-y, 0, 0], [u0, kv(ha - ta), u1, kv(hb - tb), u1, kv(0), u0, kv(0)]);
      const la = xi(a) - 0.06 * y, lb = xi(b) - 0.06 * y, oa = xo(a) + 0.06 * y, ob = xo(b) + 0.06 * y, bt = [u0, bv('beton', 0.1), u1, bv('beton', 0.1), u1, bv('beton', 0.9), u0, bv('beton', 0.9)];
      dortgen(A, [la, ha + 0.09, a], [lb, hb + 0.09, b], [ob, hb + 0.09, b], [oa, ha + 0.09, a], [0, 1, 0], bt, HARP);
      dortgen(A, [la, ha - 0.02, a], [lb, hb - 0.02, b], [lb, hb + 0.09, b], [la, ha + 0.09, a], [-y, 0, 0], bt, HARP); dortgen(A, [oa, ha - 0.02, a], [ob, hb - 0.02, b], [ob, hb + 0.09, b], [oa, ha + 0.09, a], [y, 0, 0], bt, HARP);
      const da = yolS(xo(a), a), db = yolS(xo(b), b), pa = xo(a) + 0.34 * y, pb = xo(b) + 0.34 * y;
      dortgen(A, [xo(a), da, a], [xo(b), db, b], [xo(b), hb, b], [xo(a), ha, a], [y, 0, 0], [u0, bv('koyu', 0.05), u1, bv('koyu', 0.05), u1, bv('koyu', 0.9), u0, bv('koyu', 0.9)]);
      dortgen(A, [xo(a), da + 0.12, a], [xo(b), db + 0.12, b], [pb, db + 0.12, b], [pa, da + 0.12, a], [0, 1, 0], bt, '#cfcbc2'); dortgen(A, [pa, da - 0.2, a], [pb, db - 0.2, b], [pb, db + 0.12, b], [pa, da + 0.12, a], [y, 0, 0], bt, '#bdb9b0'); // duvar dibindeki bordür
    }
    for (const z of [z0, z1]) if (z === ZK || z === ZG) { const q = z === ZK ? -1 : 1; dortgen(A, [xi(z), yolS(xi(z), z) - 0.3, z], [xo(z), yolS(xo(z), z) - 0.3, z], [xo(z), h(z) + 0.05, z], [xi(z), h(z) + 0.05, z], [0, 0, q], [0, bv('beton', 0), 0.1, bv('beton', 0), 0.1, bv('beton', 1), 0, bv('beton', 1)], HARP); }
    for (const z of aralik(z0 + (z0 === ZK ? 1.2 : 0.1), z1 - (z1 === ZG ? 1.2 : 0.1), mobil ? 3.8 : 1.9)) hat.push([X(z) + (YARI + 0.25) * y, h(z) + 0.09, z]); kor.push(hat);
  }
  // ---- ağızlar: kiriş yüzü, üstünde parapet ----
  for (const [z, q] of [[PK, -1], [PG, 1]]) {
    const x0 = X(z) - DIS, x1 = X(z) + DIS, zi = z - q * KAL, D = [x0, X(z) - YARI, X(z), X(z) + YARI, x1], h = (x) => ust(x, z), hat = [];
    for (let i = 1; i < D.length; i++) {
      const a = D[i - 1], b = D[i], u0 = a / 8, u1 = b / 8, bt = [u0, bv('beton', 0.1), u1, bv('beton', 0.1), u1, bv('beton', 0.9), u0, bv('beton', 0.9)], yan0 = i === 1 || i === D.length - 1;
      if (!yan0) dortgen(A, [a, tavan(z), z], [b, tavan(z), z], [b, h(b), z], [a, h(a), z], [0, 0, q], bt, '#f1efe9');
      dortgen(A, [a, h(a) + 0.09, z + q * 0.06], [b, h(b) + 0.09, z + q * 0.06], [b, h(b) + 0.09, zi - q * 0.06], [a, h(a) + 0.09, zi - q * 0.06], [0, 1, 0], bt, HARP); dortgen(A, [a, h(a) - 0.02, z + q * 0.06], [b, h(b) - 0.02, z + q * 0.06], [b, h(b) + 0.09, z + q * 0.06], [a, h(a) + 0.09, z + q * 0.06], [0, 0, q], bt, HARP);
      dortgen(A, [a, yolS(a, zi) - 0.1, zi], [b, yolS(b, zi) - 0.1, zi], [b, h(b) + 0.09, zi], [a, h(a) + 0.09, zi], [0, 0, -q], [u0, bv('koyu', 0.05), u1, bv('koyu', 0.05), u1, bv('koyu', 0.95), u0, bv('koyu', 0.95)]);
    }
    for (const y of [-1, 1]) { const x = X(z) + DIS * y; dortgen(A, [x, yolS(x, z) - 0.1, z], [x, yolS(x, z) - 0.1, zi], [x, h(x) + 0.09, zi], [x, h(x) + 0.09, z], [y, 0, 0], [0, bv('koyu', 0.05), 0.06, bv('koyu', 0.05), 0.06, bv('koyu', 0.95), 0, bv('koyu', 0.95)]); }
    for (const x of aralik(x0 + 0.25, x1 - 0.25, mobil ? 3.2 : 1.9)) hat.push([x, h(x) + 0.09, (z + zi) / 2]); kor.push(hat);
    if (q > 0) { const y0 = tavan(z) + 0.42, w = 1.75; dortgen(A, [X(z) - w, y0, z + 0.015], [X(z) + w, y0, z + 0.015], [X(z) + w, y0 + 0.86, z + 0.015], [X(z) - w, y0 + 0.86, z + 0.015], [0, 0, 1], huc('yazi')); }
  }
  for (const h of kor) { boru(A, h.map(([x, y, z]) => [x, y + 0.36, z]), 0.036, mobil ? 3 : 5, KOR); for (const [x, y, z] of h) boru(A, [[x, y, z], [x, y + 0.36, z]], 0.026, mobil ? 3 : 4, KOR); }
  // ---- üstteki adalar ----
  for (const a of ADALAR) {
    const N = mobil ? 7 : 12, M = mobil ? 3 : 5, nk = (i, j) => { let x = 46, z = 0; for (let k = 0; k < 4; k++) { z = a.z0(x) + ((a.z1(x) - a.z0(x)) * i) / N; const b = a.b(z), d = a.d(z); x = b + ((d - b) * j) / M; } return [x, yer(x, z) + PAY + 0.15, z]; };
    const as = ([x, y, z]) => [x, y - 0.3, z], bt = [0, bv('beton', 0), 0.2, bv('beton', 0), 0.2, bv('beton', 1), 0, bv('beton', 1)];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) dortgen(A, nk(i, j), nk(i, j + 1), nk(i + 1, j + 1), nk(i + 1, j), [0, 1, 0], huc('parke'), i === 0 || i === N - 1 || j === 0 || j === M - 1 ? '#cfccc6' : (i + j) % 2 ? '#f4efe4' : '#ffffff');
    for (let i = 0; i < N; i++) for (const [j, n] of [[0, -1], [M, 1]]) { const p = nk(i, j), q = nk(i + 1, j); dortgen(A, as(p), as(q), q, p, [n, 0, 0], bt, '#d5d2ca'); }
    for (let j = 0; j < M; j++) for (const [i, n] of [[0, -1], [N, 1]]) { const p = nk(i, j), q = nk(i, j + 1); dortgen(A, as(p), as(q), q, p, [0, 0, n], bt, '#d5d2ca'); }
  }
  // ---- rampa başındaki levhalar: güneyde doğu, kuzeyde batı duvarın ucunda ----
  for (const [z, q] of [[ZG + 0.5, 1], [ZK - 0.5, -1]]) {
    const x = X(z) + (YARI + 0.25) * q, y0 = yolS(x, z), yuz = z + q * 0.05, l = (d) => x + d * q; boru(A, [[x, y0 - 0.3, z], [x, y0 + 2.1, z]], 0.035, 4, '#a9adb0'); inceEngelEkle(zemin, { daire: [[x, z, 0.25]] });
    dortgen(A, [l(-0.26), y0 + 0.75, yuz], [l(0.26), y0 + 0.75, yuz], [l(0.26), y0 + 1.27, yuz], [l(-0.26), y0 + 1.27, yuz], [0, 0, q], huc('sevron'));
    const m = y0 + 1.68, R = 0.34, n = mobil ? 8 : 14, uv = (f) => { const h = huc('levha', 0.5 + 0.49 * Math.cos(f), 0, 0.5 + 0.49 * Math.sin(f), 0); return [h[0], h[1]]; }, k = (f) => [l(R * Math.cos(f)), m + R * Math.sin(f), yuz];
    for (let i = 0; i < n; i += 2) { const f = [0, 1, 2].map((j) => ((i + j) / n) * 6.2832), o = huc('levha', 0.5, 0, 0.5, 0); dortgen(A, [x, m, yuz], k(f[0]), k(f[1]), k(f[2]), [0, 0, q], [o[0], o[1], ...uv(f[0]), ...uv(f[1]), ...uv(f[2])]); }
  }

  // ---- tavanın altı: ışık köşe renginde hesaplanır (gece gündüz aynı, yeni ışık yok) ----
  const LAMBA = [], LZ = aralik(PK + 2, PG - 2, 4); for (const z of LZ) for (const d of [-2.25, 2.25]) LAMBA.push([X(z) + d, tavan(z) - 0.1, z]);
  const isik = (p, n, alb) => {
    let e = 0.1; for (const l of LAMBA) { const v = [l[0] - p[0], l[1] - p[1], l[2] - p[2]]; if (Math.abs(v[2]) > 9) continue; const u = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 + 0.35, c = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / Math.sqrt(u); if (c > 0) e += (6.2 * c * (0.25 + 0.75 * Math.max(0, v[1] / Math.sqrt(u)))) / u; }
    if (n[1] < -0.5) e += 0.28; const g = Math.min(p[2] - PK, PG - p[2]), gun = 1.5 * Math.exp(-Math.max(0, g) / 4.5) * (n[1] < -0.5 ? 0.3 : 1); return [alb * (e * 1.0 + gun * 0.95), alb * (e * 0.95 + gun), alb * (e * 0.84 + gun * 1.06)];
  };
  const isikli = (a, b, c, d, n, uv, alb) => dortgen(B, a, b, c, d, n, uv, [a, b, c, d].map((p) => isik(p, n, alb)));
  const IZ = aralik(PK, PG, mobil ? 4 : 2), SA = mobil ? 4 : 8;
  for (let i = 1; i < IZ.length; i++) {
    const a = IZ[i - 1], b = IZ[i], ta = tavan(a), tb = tavan(b), u0 = a / 8, u1 = b / 8, bt = [u0, bv('beton', 0.1), u1, bv('beton', 0.1), u1, bv('beton', 0.9), u0, bv('beton', 0.9)];
    for (let j = 0; j < SA; j++) { const d0 = -YARI + (2 * YARI * j) / SA, d1 = d0 + (2 * YARI) / SA, n = (z, d) => [X(z) + d, taban(X(z) + d, z), z], m = (z, d) => [X(z) + d, tavan(z), z]; isikli(n(a, d0), n(b, d0), n(b, d1), n(a, d1), [0, 1, 0], [u0 * 3, bv('beton', 0.1), u1 * 3, bv('beton', 0.1), u1 * 3, bv('beton', 0.9), u0 * 3, bv('beton', 0.9)], 0.17); if (!(j % 2)) { const e1 = d0 + (4 * YARI) / SA; isikli(m(a, d0), m(b, d0), m(b, e1), m(a, e1), [0, -1, 0], bt, 0.5); } }
    for (const y of [1, -1]) { const w = (z, k) => { const x = X(z) + YARI * y, t = taban(x, z) - 0.05; return [x, t + (tavan(z) - t) * k, z]; }, K = [0, 0.22, 0.6, 1]; for (let k = 1; k < K.length; k++) { const p = [w(a, K[k - 1]), w(b, K[k - 1]), w(b, K[k]), w(a, K[k])], alt = k === 1; isikli(...p, [-y, 0, 0], alt ? [u0, bv('koyu', 0.1), u1, bv('koyu', 0.1), u1, bv('koyu', 0.9), u0, bv('koyu', 0.9)] : [u0, kv(5.2 - 4.3 * K[k - 1]), u1, kv(5.2 - 4.3 * K[k - 1]), u1, kv(5.2 - 4.3 * K[k]), u0, kv(5.2 - 4.3 * K[k])], 0.62); } }
    for (const y of [1, -1]) { const p = (z, d) => [X(z) + d * y, taban(X(z) + d * y, z) + 0.012, z]; isikli(p(a, 4.08), p(b, 4.08), p(b, 4.22), p(a, 4.22), [0, 1, 0], DUZ, 0.6); } // kenar çizgisi
  }
  for (const [x, y, z] of LAMBA) { const e = 0.11, L = 0.95, t = y + 0.1, q = (a, b, h) => [x + a * e, h, z + b * L], P = [5.5, 5.2, 4.5], W = [P, P, P, P], G = '#8d9093'; dortgen(B, q(-1, -1, y), q(1, -1, y), q(1, 1, y), q(-1, 1, y), [0, -1, 0], DUZ, W); for (const s of [1, -1]) { dortgen(B, q(s, -1, y), q(s, 1, y), q(s, 1, t), q(s, -1, t), [s, 0, 0], DUZ, W); dortgen(B, q(-1, s, y), q(1, s, y), q(1, s, t), q(-1, s, t), [0, 0, s], DUZ, G); } }
  // ---- ortadaki bordür: rampalarda gün ışığında, içeride B'de ----
  for (const [z0, z1, K] of [[REF0, PK, A], [PK, PG, B], [PG, REF1, A]]) {
    const Z = aralik(z0, z1, mobil ? 4 : 2), y = (z) => taban(X(z), z), h = 0.28;
    for (let i = 1; i < Z.length; i++) {
      const a = Z[i - 1], b = Z[i], uv = [a / 8, bv('bordur', 0.05), b / 8, bv('bordur', 0.05), b / 8, bv('bordur', 0.95), a / 8, bv('bordur', 0.95)], ek = (P, n) => (K === B ? isikli(...P, n, uv, 0.6) : dortgen(A, ...P, n, uv));
      for (const s of [1, -1]) ek([[X(a) + RY * s, y(a) - 0.05, a], [X(b) + RY * s, y(b) - 0.05, b], [X(b) + (RY - 0.04) * s, y(b) + h, b], [X(a) + (RY - 0.04) * s, y(a) + h, a]], [s, 0, 0]);
      ek([[X(a) - RY + 0.04, y(a) + h, a], [X(b) - RY + 0.04, y(b) + h, b], [X(b) + RY - 0.04, y(b) + h, b], [X(a) + RY - 0.04, y(a) + h, a]], [0, 1, 0]);
    }
    for (const [z, q] of [[z0, -1], [z1, 1]]) if (z === REF0 || z === REF1) dortgen(A, [X(z) - RY, y(z) - 0.05, z], [X(z) + RY, y(z) - 0.05, z], [X(z) + RY - 0.04, y(z) + h, z], [X(z) - RY + 0.04, y(z) + h, z], [0, 0, q], [0.13, bv('bordur', 0.05), 0.24, bv('bordur', 0.05), 0.24, bv('bordur', 0.95), 0.13, bv('bordur', 0.95)]);
  }

  // ---- rampa asfaltı: oyunun yol malzemesi ----
  const yolM = AYAR.malzeme?.('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true }), yp = new YolParcalar(4096);
  for (const Z of [[YOL0 - 1.5, ZK - 0.05, ...aralik(ZK, PK, mobil ? 4 : 3)], [...aralik(PG, ZG, mobil ? 4 : 3), ZG + 0.05, YOL1 + 1.5]]) { // duvarın bittiği yerde yan yola kadar genişler
    const t = yp.al(40, 100), D = [-YARI, -2.25, 0, 2.25, YARI], c = PALET.yol.ana; let once = null;
    for (const z of Z) { const g = z < ZK || z > ZG ? 1.2 : 1, s = D.map((d) => t.nokta(X(z) + d * g, taban(X(z) + d * g, z) - (z < YOL0 || z > YOL1 ? 0.012 : 0), z, c, d, z + 300, YOL_TUR.asfaltKenar, YARI)); if (once) for (let j = 1; j < D.length; j++) { t.ucgen(once[j - 1], s[j - 1], once[j]); t.ucgen(once[j], s[j - 1], s[j]); } once = s; }
  }
  const yollar = yp.meshler(yolM, { receiveShadow: true, name: 'altgecit_yol' });

  // ---- alçaltılan arazi ağının yerine: aynı ızgara, aynı renk, rampaların yeri açık ----
  const zeminAg = araziYamasi(zemin, yer);

  const D = typeof document !== 'undefined' ? doku(mobil) : null, m = AYAR.malzeme?.('bina', { vertexColors: true, map: D }, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, map: D }), im = new THREE.MeshBasicMaterial({ vertexColors: true, map: D }); m.userData.outlineParameters = im.userData.outlineParameters = { visible: false };
  const ag = (K, mat, ad) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(K.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.R, 3)); g.setIndex(K.I); g.computeBoundingSphere(); return Object.assign(new THREE.Mesh(g, mat), { name: ad, castShadow: !mobil, receiveShadow: true }); };
  grup.add(ag(A, m, 'altgecit_govde'), ag(B, im, 'altgecit_ic'), ...yollar, zeminAg);
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  const geceAyarla = (g = 0) => im.color.setScalar(1 - 0.18 * g); geceAyarla(0); // gece göz alışır: içerisi biraz kısık
  return { grup, geceAyarla, konum: Y.konum, yuzey: Y, sayi: { cizim: grup.children.length, ucgen: grup.children.reduce((t, o) => t + o.geometry.index.count / 3, 0) } };
}

// Alçalan arazi hücreleri (sehir.araziAlcalt) özgün yükseklikte yeniden çizilir; rampaların açık yerleri kesilir. Köşeler ızgaranın köşeleri: dikiş yok.
function araziYamasi(zemin, yer) {
  const G = zemin.yakin ?? { x0: -5900, z0: -3300, dx: 16, dz: 15.989159891598916 }, { x0, z0, dx, dz } = G, i0 = Math.round((4 - x0) / dx), i1 = Math.round((84 - x0) / dx), j0 = Math.round((-22.2 - z0) / dz), j1 = Math.round((233.6 - z0) / dz);
  const nk = (i, j) => [x0 + i * dx, yer(x0 + i * dx, z0 + j * dz), z0 + j * dz], h = (i, j) => nk(i, j)[1], KN = new Map(), c = new THREE.Color();
  const kose = (i, j) => { const k = i + ',' + j; let q = KN.get(k); if (q) return q; const p = nk(i, j), gx = (h(i + 1, j) - h(i - 1, j)) / (2 * dx), gz = (h(i, j + 1) - h(i, j - 1)) / (2 * dz), l = Math.hypot(gx, 1, gz), tan = Math.hypot(gx, gz), o = G.ortu ? G.ortu[j * G.nx + i] : 50; // renk: sahne.js araziHesap ile aynı girdiler
    if (AYAR.araziRengi) AYAR.araziRengi(p[1], tan, karistir(p[0], p[2], 3), c, o, { kuzey: tan > 0.03 ? sik(gz / tan, -1, 1) * Math.min(1, tan * 3) : 0, cukur: 0 }); else c.copy(PALET.arazi.yerlesim ?? PALET.arazi.bozkir);
    KN.set(k, (q = [...p, -gx / l, 1 / l, -gz / l, c.r, c.g, c.b])); return q; };
  const acik = []; for (const [a, b] of [[ZK + 7, PK], [PG, ZG - 7]]) for (let k = 0, n = 5; k < n; k++) { const p = a + ((b - a) * k) / n, q = a + ((b - a) * (k + 1)) / n, w = DIS - 0.12; acik.push([[altX(p) - w, p], [altX(p) + w, p], [altX(q) + w, q], [altX(q) - w, q]]); }
  const kes = (P, a, b) => { // dışbükey P'yi a→b doğrusuyla böler: [sol (dışarı), sağ (içeri)]
    const s = P.map((p) => (b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), dis = [], ic = []; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, p = P[i], q = P[j]; (s[i] >= 0 ? ic : dis).push(p); if (s[i] === 0) dis.push(p); if (s[i] * s[j] < 0) { const t = s[i] / (s[i] - s[j]), m = p.map((v, e) => v + (q[e] - v) * t); dis.push(m); ic.push(m); } } return [dis, ic]; };
  const K = { P: [], N: [], R: [], I: [] };
  const ekle = (P) => { if (P.length < 3) return; const o = K.P.length / 3; for (const p of P) { K.P.push(p[0], p[1], p[2]); K.N.push(p[3], p[4], p[5]); K.R.push(p[6], p[7], p[8]); } for (let i = 2; i < P.length; i++) { const [a, b, d] = [P[0], P[i - 1], P[i]], y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (Math.abs(y) < 1e-6) continue; K.I.push(...(y > 0 ? [o, o + i - 1, o + i] : [o, o + i, o + i - 1])); } };
  const cikar = (P, n) => { if (n === acik.length) return ekle(P); const Q = acik[n], x = P.map((p) => p[0]), z = P.map((p) => p[2]); if (Math.min(...x) > Math.max(Q[1][0], Q[2][0]) || Math.max(...x) < Math.min(Q[0][0], Q[3][0]) || Math.min(...z) >= Q[2][1] || Math.max(...z) <= Q[0][1]) return cikar(P, n + 1); let k = P; for (let e = 0; e < 4 && k.length > 2; e++) { const [dis, ic] = kes(k, Q[e], Q[(e + 1) % 4]); if (dis.length > 2) cikar(dis, n + 1); k = ic; } };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = kose(i, j), b = kose(i + 1, j), d = kose(i, j + 1), e = kose(i + 1, j + 1); cikar([a, d, b], 0); cikar([b, d, e], 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.R, 3)); g.setIndex(K.I); g.computeBoundingSphere();
  return Object.assign(new THREE.Mesh(g, AYAR.malzeme?.('arazi', { vertexColors: true, flatShading: true }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true })), { name: 'altgecit_zemin', receiveShadow: true });
}
