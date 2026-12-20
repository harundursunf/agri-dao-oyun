// Kış işlerinin (erzak.js, kurtarma.js) verisi ve fizik yardımcıları. Tarayıcısız çalışır (three.js yok): araclar/kis-is-fizik.mjs
// bunları AraziSurus ile node'da dener. Fizik sınıflarına (surus.js: Surus, AraziSurus) dokunmaz; yalnız 4x4 örneğinin
// ayarlarını (oz: kütle, güç, ilk ivme) değiştirir. Kasaba arabaları hiç etkilenmez.

// ---- kış erzağı verisi (erzak.js, is-noktasi.js) ----
export const YUKLER = {
  erzak: { ad: 'erzak', uzun: 'un çuvalı ve erzak kolisi', ikon: '🌾', kg: 350, carpan: 1 },
  odun: { ad: 'odun', uzun: 'kütük odun', ikon: '🪵', kg: 600, carpan: 1.2, dusme: true },
  ilac: { ad: 'ilaç', uzun: 'ilaç (soğutucu kutu)', ikon: '💊', kg: 20, carpan: 1, sureli: true },
};
export const yolKm = (ax, az, bx, bz) => (Math.hypot(bx - ax, bz - az) * 1.3) / 1000; // düz uzaklık × 1,3 (tasima.js ile aynı)
export const erzakUcret = (km, tur) => Math.round(((500 + 80 * km) * YUKLER[tur].carpan) / 5) * 5;
export const ilacSuresi = (km) => Math.round(((km / 30) * 60 + 5) * 60); // sn: ortalama 30 km/sa + 5 dk pay
export const ILAC_PRIM = 1.5, ILAC_GEC = 0.5;

// Yükün tabanı: yük yokken 4x4'ün ayarları (bir kez alınır, yük bitince bunlara dönülür)
export const tabanAl = (oz) => ({ guc: oz.guc, ilkIvme: oz.ilkIvme, agirlik: oz.agirlik });

// Yük: kütle artar, güç/kütle ve ilk ivme düşer (tasima.js'teki kamyonet yüküyle aynı formül). kg 0 → tabana döner.
export function yukUygula(oz, taban, kg) {
  const m0 = taban.agirlik ?? 2100, k = Math.max(0, kg || 0), f = m0 / (m0 + k);
  oz.agirlik = m0 + k;
  oz.guc = (taban.guc ?? 62) * f;
  oz.ilkIvme = (taban.ilkIvme ?? 4.0) * Math.pow(f, 0.7);
}

// Birden çok yük kaynağı (erzak, çekilen araba) tek toplamda: kaynak → kg
export function yukDefteri(oz) {
  const taban = tabanAl(oz), yukler = new Map();
  const uygula = () => { let t = 0; for (const v of yukler.values()) t += v; yukUygula(oz, taban, t); return t; };
  return {
    taban,
    ayarla(kaynak, kg) { if (kg > 0) yukler.set(kaynak, kg); else yukler.delete(kaynak); return uygula(); },
    toplam() { let t = 0; for (const v of yukler.values()) t += v; return t; },
  };
}

// Sarsıntı ölçer (yük düşürme): toprakta hızlıyken süspansiyon tampona sert vurunca (AraziSurus.darbe: tampon lastiğine
// vuruş, 0–1) ya da basamağa/engele sert çarpınca (sonDarbe) true döner; ardından bekleme süresi. Tampon vuruşu fiziğin
// kendi değeridir, kare hızından bağımsızdır (araclar/kis-is-fizik.mjs: çukurlu yolda 30 ve 60 FPS'te aynı: 25–40 km/sa
// en çok 0,4; 55 km/sa ve üstü 1,0). Kip her karenin sonunda darbe'yi sıfırladığı için değer kipten okunur (arazi.js tampon).
export function sarsintiOlcer({ tamponEsik = 0.6, hizEsik = 8, darbeEsik = 0.9, bekleme = 2.2 } = {}) {
  let bekle = 0;
  return {
    sifirla() {}, // bekleme sürüyor: yük boşaltılıp yeniden yüklense de hemen düşmez
    adim(dt, s, tampon = s.darbe ?? 0) {
      bekle -= dt;
      const toprakta = (s.zeminTur ?? 'asfalt') !== 'asfalt';
      if (bekle <= 0 && ((toprakta && Math.abs(s.hiz) > hizEsik && tampon > tamponEsik) || (s.sonDarbe ?? 0) > darbeEsik)) { bekle = bekleme; return true; }
      return false;
    },
  };
}

// ---- vinç ve çeki halatı (kurtarma.js) ----
// Saplanan araba (kar, çamur, şarampol) 4x4'ün ön vinciyle yola çekilir. Arabayı oynatmak için gereken kuvvet duruma göre
// (çıktıkça azalır); 4x4 bu kuvvete ancak el freniyle (tekerler kilitli, zemin tutunmasıyla) karşı koyar, yoksa kendisi
// arabaya doğru kayar. Halat arabanın ekseniyle aciSinir'dan büyük açı yapıyorsa araba yandan çekilir, çıkmaz.
export const VINC = {
  menzil: 25,                       // halat boyu (m)
  sarHiz: 0.45,                     // yük altında sarma hızı (m/sn; oyun için gerçeğinin ~3 katı)
  bosHiz: 1.4,                      // gevşek halatı toplama hızı (m/sn)
  aciSinir: (45 * Math.PI) / 180,   // halat ile arabanın ekseni arasındaki en büyük açı (kıvrımlı köy yolunda 35° dar geldi)
  enYakin: 3,                       // vinç ucu ile kanca arasında en az bu kadar halat kalır (4x4 arabaya dayanmasın)
  direnc: { kar: 9000, camur: 11000, sarampol: 13000 }, // arabayı oynatmak için gereken kuvvet (N, çıktıkça %55'e iner)
  cikis: { kar: 3.5, camur: 4.0, sarampol: 5.0 },        // yola çıkana dek çekilecek yol (m)
};
// el frenli 4x4'ün tutması: kilitli dört teker × zemin tutunması (karda ve çamurda da kara saplanan arabayı tutar; çamurda
// çamura saplananı, karda şarampole kayanı tutmaz: sağlam zemine geçmek gerekir)
const TUTUNMA = { asfalt: 1, stabilize: 0.9, toprak: 0.85, kaya: 0.9, cayir: 0.8, kar: 0.65, camur: 0.6, buz: 0.3 };
export const tutmaKuvveti = (m, elFreni, zeminTur) => (elFreni ? 0.85 * (TUTUNMA[zeminTur] ?? 0.8) : 0.06) * m * 9.81;
export const vincDirenc = (durum, ilerleme) => VINC.direnc[durum] * (1 - 0.55 * Math.min(1, ilerleme / VINC.cikis[durum]));

// Bir vinç adımı. v: { durum, ilerleme (m), L (halat boyu), H: [x, z] arabadaki kanca, eksen: [ex, ez] kancalı ucun yönü }.
// W: 4x4'teki vinç ucu [x, z]. Dönüş: { araba: arabanın kanca ucu yönünde gideceği yol (m), dort: 4x4'ün arabaya doğru
// kayacağı yol (m), durum: 'gevsek' | 'gergin' | 'cekiyor' | 'kayiyor' | 'aci' | 'yakin' | 'bitti', d: kanca–vinç uzaklığı }
export function vincAdim(v, W, dt, { sar = false, elFreni = false, m = 2100, zeminTur = 'toprak' } = {}) {
  const dx = W[0] - v.H[0], dz = W[1] - v.H[1], d = Math.hypot(dx, dz) || 1e-6;
  const sonuc = (araba, dort, durum) => ({ araba, dort, durum, d });
  if (v.ilerleme >= VINC.cikis[v.durum]) return sonuc(0, 0, 'bitti');
  const gevsek = d < v.L - 0.05;
  if (!sar) return sonuc(0, 0, gevsek ? 'gevsek' : 'gergin');
  if (gevsek) { v.L = Math.max(d, v.L - VINC.bosHiz * dt); return sonuc(0, 0, 'gevsek'); }
  if (d < VINC.enYakin) return sonuc(0, 0, 'yakin'); // 4x4 arabaya dayandı
  if ((dx * v.eksen[0] + dz * v.eksen[1]) / d < Math.cos(VINC.aciSinir)) return sonuc(0, 0, 'aci');
  const dL = VINC.sarHiz * dt;
  v.L = Math.max(0.5, d - dL);
  if (tutmaKuvveti(m, elFreni, zeminTur) >= vincDirenc(v.durum, v.ilerleme)) { v.ilerleme = Math.min(VINC.cikis[v.durum], v.ilerleme + dL); return sonuc(dL, 0, 'cekiyor'); }
  return sonuc(0, dL, 'kayiyor');
}

// Çeki halatı: çekilen arabanın ön kancası F ve arka dingili R (aralarındaki uzaklık A sabit), çekicinin (4x4 arka çeki
// demiri) ucu P. Halat gerginse F, P'den L uzakta tutulur; gevşekse araba kendi ekseninde yuvarlanır (hızı söner). Arka dingil
// ön kancayı römork gibi izler (R, F'ye bakan doğrultuda A uzakta kalır). F, P'ye enYakin'dan çok yaklaşamaz (çarpmasın).
// c: { Fx, Fz, Rx, Rz, A, v } → { gergin }. Hız v: ön kancanın eksen boyunca hızı (m/sn).
export function cekiAdim(c, P, dt, L, { enYakin = 1.2, sonum = 1.4 } = {}) {
  const ex0 = c.Fx - c.Rx, ez0 = c.Fz - c.Rz, E0 = Math.hypot(ex0, ez0) || 1, ux = ex0 / E0, uz = ez0 / E0;
  const Fx0 = c.Fx, Fz0 = c.Fz;
  let dx = c.Fx - P[0], dz = c.Fz - P[1], d = Math.hypot(dx, dz) || 1e-6, gergin = false;
  if (d > L) { c.Fx = P[0] + (dx / d) * L; c.Fz = P[1] + (dz / d) * L; gergin = true; }
  else {
    c.v *= Math.exp(-sonum * dt);
    c.Fx += ux * c.v * dt; c.Fz += uz * c.v * dt;
    dx = c.Fx - P[0]; dz = c.Fz - P[1]; d = Math.hypot(dx, dz) || 1e-6;
    if (d < enYakin) { c.Fx = P[0] + (dx / d) * enYakin; c.Fz = P[1] + (dz / d) * enYakin; c.v = 0; }
  }
  // arka dingil izler
  const ex = c.Fx - c.Rx, ez = c.Fz - c.Rz, E = Math.hypot(ex, ez) || 1;
  c.Rx = c.Fx - (ex / E) * c.A; c.Rz = c.Fz - (ez / E) * c.A;
  if (gergin) c.v = ((c.Fx - Fx0) * ux + (c.Fz - Fz0) * uz) / Math.max(dt, 1e-4);
  return { gergin };
}
