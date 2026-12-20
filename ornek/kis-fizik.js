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
