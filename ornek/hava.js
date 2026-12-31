// Doğubayazıt (~1.600 m yüksek ova) dinamik hava ve mevsim sistemi.
// Sözleşme:
//   export function havaKur(ctx, { mobil } = {}) →
//     { guncelle(dt, kamera), durum() → { tur, yogunluk, islaklik, karKalinlik, ruzgar, ... },
//       ayarla(tur, sec?), mevsimAyarla(mevsim), otomatikAyarla(acik), dispose() }
// Türler: 'acik' | 'bulutlu' | 'yagmur' | 'kar' | 'sis'
// Mevsimler: 'ilkbahar' | 'yaz' | 'sonbahar' | 'kis' (varsayılan: gerçek takvim ayı veya ?mevsim=...)
// Performans: gölgelendirici yeniden derlenmez (tüm kar/ıslaklık/yağış uniform ile); telefonda düşük parçacık sayısı.
import * as THREE from './lib/three.module.js';
import { yagmurYagdir } from './yagmur.js';
import { karYagdir } from './kar.js';
import { koyIslaklikAyarla, koyKarAyarla } from './koy-yapilari.js';
import { bulutGokKur } from './bulut-gok.js';
import { YENI } from './ilce.js';

export const HAVA_TURLERI = ['acik', 'bulutlu', 'yagmur', 'kar', 'sis'];
export const MEVSIMLER = ['ilkbahar', 'yaz', 'sonbahar', 'kis'];

// stiller/ortak.js ile paylaşılan tekil uniform nesnesi (gölgelendiriciler açılışta bir kez derlenir)
const HAVA_U = (globalThis.__agridaHavaU ??= {
  islaklik: { value: 0 },
  kar: { value: 0 },
  zaman: { value: 0 },
});

// Gerçek takvim ayından varsayılan mevsim (Aralık–Şubat: kış, Mart–Mayıs: ilkbahar, Haziran–Ağustos: yaz, Eylül–Kasım: sonbahar)
export function varsayilanMevsim(tarih = new Date()) {
  const ay = tarih.getMonth(); // 0..11
  if (ay === 11 || ay <= 1) return 'kis';
  if (ay <= 4) return 'ilkbahar';
  if (ay <= 7) return 'yaz';
  return 'sonbahar';
}

// Doğubayazıt yüksek ovası genel mevsim eğilimleri (kışlar karlı/soğuk, yazlar kurak/açık, bahar değişken, sabah sisli)
const MEVSIM_AGIRLIK = {
  kis:      { acik: 0.18, bulutlu: 0.24, yagmur: 0.04, kar: 0.42, sis: 0.12 },
  ilkbahar: { acik: 0.36, bulutlu: 0.26, yagmur: 0.24, kar: 0.02, sis: 0.12 },
  yaz:      { acik: 0.68, bulutlu: 0.18, yagmur: 0.10, kar: 0.00, sis: 0.04 },
  sonbahar: { acik: 0.34, bulutlu: 0.28, yagmur: 0.22, kar: 0.04, sis: 0.12 },
};

// Her hava türünün hedef atmosfer parametreleri
const HAVA_HEDEF = {
  acik:    { bulut: 0.00, yagmur: 0.00, kar: 0.00, sis: 0.00, ruzgar: 0.22, gunesCarp: 1.00, ortamCarp: 1.00, pozCarp: 1.00, sisYogun: 2.6e-5, gokRenk: '#b8cde0', sisRenk: '#c6d3de' },
  bulutlu: { bulut: 0.72, yagmur: 0.00, kar: 0.00, sis: YENI ? 0.03 : 0.15 /* Doğubayazıt'ta hava kapalıyken dağlar berrak görünür (video v05); uzaklık pusu ayrıca pus.js'te */, ruzgar: 0.46, gunesCarp: 0.48, ortamCarp: 0.85, pozCarp: 0.88, sisYogun: 4.8e-5, gokRenk: '#9ba5b0', sisRenk: '#9fa9b4' },
  yagmur:  { bulut: 0.96, yagmur: 1.00, kar: 0.00, sis: 0.35, ruzgar: 0.88, gunesCarp: 0.26, ortamCarp: 0.72, pozCarp: 0.76, sisYogun: 9.5e-5, gokRenk: '#6f7b88', sisRenk: '#7c8692' },
  kar:     { bulut: 0.78, yagmur: 0.00, kar: 1.00, sis: 0.12, ruzgar: 0.72, gunesCarp: 0.68, ortamCarp: 1.25, pozCarp: 0.96, sisYogun: 1.4e-4, gokRenk: '#cfd7e0', sisRenk: '#d4dce4' },
  sis:     { bulut: 0.65, yagmur: 0.00, kar: 0.00, sis: 1.00, ruzgar: 0.14, gunesCarp: 0.52, ortamCarp: 0.92, pozCarp: 0.92, sisYogun: 1.15e-2, gokRenk: '#d3dbe2', sisRenk: '#d5dde4' },
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _cGok = new THREE.Color();
const _cGece = new THREE.Color('#131b2b');
const _gunesYon = new THREE.Vector3();

function urlOku(ad) {
  if (typeof location === 'undefined') return null;
  try { return new URLSearchParams(location.search).get(ad); } catch { return null; }
}

function mevsimdenHavaSec(mevsim, saat = 12, suAn = 'acik') {
  const ag = { ...(MEVSIM_AGIRLIK[mevsim] ?? MEVSIM_AGIRLIK.yaz) };
  // Sabah erken (05:30–09:00) sis olasılığı belirginleşir
  if (saat >= 5.5 && saat <= 9.0) ag.sis = (ag.sis ?? 0.05) + 0.22;
  // Aynı hava art arda gelmesin diye mevcut türün ağırlığını hafif azalt
  if (ag[suAn] !== undefined) ag[suAn] *= 0.55;
  let top = 0;
  for (const k of HAVA_TURLERI) top += ag[k] ?? 0;
  let r = Math.random() * (top || 1);
  for (const k of HAVA_TURLERI) {
    r -= ag[k] ?? 0;
    if (r <= 0) return k;
  }
  return 'acik';
}

export function havaKur(ctx = {}, sec = {}) {
  const o = sec.o ?? ctx?.o ?? {};
  const sahne = sec.sahne ?? ctx?.sahne ?? o?.sahne ?? null;
  const kamera = sec.kamera ?? ctx?.kamera ?? o?.kamera ?? null;
  const renderer = sec.renderer ?? o?.renderer ?? null;
  const gunes = sec.gunes ?? o?.gunes ?? null;
  const mobil = !!(sec.mobil ?? ctx?.mobil);
  // Hava, saatin akışına uyar (zaman.js hiz: 1 sn = kaç oyun dakikası). "Gerçek" akışta hava 45–90 dakikada bir değişir ve değişmesi
  // ~15 dakika sürer; "Normal"de 6–12 dakikada bir, ~2,5 dakikada. "Durgun"da kendiliğinden değişmez.
  const sabitGecis = Number(sec.gecisSn) > 0 ? Math.max(5, Number(sec.gecisSn)) : 0;
  const aralik = () => { const h = o?.zaman?.hiz ?? 0.5; return h > 0 ? Math.min(2700, Math.max(210, 180 / h)) : Infinity; }; // sn
  let hizliGecis = 0; // hikâye ve "Oto" düğmesi: bu geçişe özel süre (sn); hava yerine oturunca sıfırlanır
  const gecisSuresi = () => hizliGecis || sabitGecis || Math.min(1200, Math.max(150, aralik() / 3));

  // Başlangıç mevsimi ve havası (?mevsim= / ?hava= varsa ona uyar, yoksa gerçek ay)
  const urlMevsim = urlOku('mevsim');
  const urlHava = urlOku('hava');
  let mevsim = MEVSIMLER.includes(sec.mevsim)
    ? sec.mevsim
    : (MEVSIMLER.includes(urlMevsim) ? urlMevsim : varsayilanMevsim());

  let hedefTur = HAVA_TURLERI.includes(sec.tur)
    ? sec.tur
    : (HAVA_TURLERI.includes(urlHava) ? urlHava : (mevsim === 'kis' ? 'kar' : 'acik'));
  let aktifTur = hedefTur;
  let otomatik = sec.otomatik !== false && !urlHava && !urlMevsim;
  let kalanAralik = 1 + Math.random(); // doğal değişime kaç aralık kaldı (saat hızı değişince süre kendiliğinden uyar)

  // Sürekli durum değişkenleri (0..1)
  const bas = HAVA_HEDEF[hedefTur] ?? HAVA_HEDEF.acik;
  let bulut = bas.bulut;
  let yagmurY = bas.yagmur;
  let karY = bas.kar;
  let sisY = bas.sis;
  let yogunluk = hedefTur === 'acik' ? 0 : 1;
  let islaklik = hedefTur === 'yagmur' ? 1 : 0;
  let karKalinlik = (hedefTur === 'kar' || mevsim === 'kis') ? (hedefTur === 'kar' ? 1 : 0.75) : 0;
  let ruzgar = bas.ruzgar;
  let sisYogunluk = bas.sisYogun;
  let simsek = 0;
  let simsekBekle = 14 + Math.random() * 18;
  let sonKamera = kamera;

  // İlk referans atmosfer değerleri: gündüz tabanı zaman.js'in kurulurken sakladığı değerlerden (z.ilk). Eskiden o anki
  // değerler alınıyordu: oyun gece saatinde açılınca taban gece değerleri oluyor, gece karartması ikinci kez uygulanıyor,
  // oturum boyunca (gündüz bile) her şey simsiyah/sönük kalıyordu.
  const ilk = o?.zaman?.ilk;
  const bazGunes = ilk?.gunes || gunes?.intensity || 3.2;
  const bazOrtam = ilk?.ortam ?? sahne?.environmentIntensity ?? 0.4;
  const bazPoz = ilk?.pozlama ?? renderer?.toneMappingExposure ?? 1.0;

  // Yağış ağları (tek çizim/tür; yoğunluk 0 iken visible=false → 0 çizim maliyeti; telefonda az parçacık!)
  // Eğer canli.js ?hava=yagmur / ?mevsim=kis ile zaten eklediyse aynısını kullan, çiftleme!
  const mevcutYagmur = sahne?.getObjectByName?.('hava_yagmur') ?? null;
  const mevcutKar = sahne?.getObjectByName?.('hava_kar') ?? null;
  const yagmurMesh = mevcutYagmur ?? yagmurYagdir(sahne, kamera, {
    adet: mobil ? 1400 : 5800,
    kutu: mobil ? 48 : 62,
    yogunluk: yagmurY,
    ruzgar,
  });
  const karMesh = mevcutKar ?? karYagdir(sahne, kamera, {
    adet: mobil ? 1800 : 6000, // seyrek ve küçük taneler (kar.js): ekranı beyaz toplar kaplamaz
    kutu: mobil ? 44 : 50,
    yogunluk: karY,
    ruzgar,
  });

  // Kapalı havada bulutlu gök kubbesi (düz renkli arka plan yerine; bulut-gok.js)
  const bulutGok = sahne ? bulutGokKur({ mobil }) : null;
  if (bulutGok) sahne.add(bulutGok.mesh);
  const gokSira = o?.gokMesh?.renderOrder ?? 0;

  function uniformlariYaz(dt) {
    HAVA_U.islaklik.value = islaklik;
    HAVA_U.kar.value = karKalinlik;
    HAVA_U.zaman.value += dt;
    koyKarAyarla(karKalinlik);
    koyIslaklikAyarla(islaklik);
    yagmurMesh?.userData?.ayarla?.(yagmurY, ruzgar);
    karMesh?.userData?.ayarla?.(karY, ruzgar);
  }

  function atmosferUygula() {
    if (!sahne) return;
    const gece = Math.max(0, Math.min(1, o?.zaman?.gece ?? 0));
    karMesh?.userData?.isikAyarla?.(1 - 0.72 * gece); // gece taneler parlamaz
    const kapali = Math.max(bulut, sisY * 0.85, yagmurY, karY);
    (HAVA_U.gunesYok ??= { value: 0 }).value = kapali * (1 - gece); // ıslak yerde güneş parlaması (stiller/ortak.js)
    { // araç boyasının yansıma ortamı (arac-ortam.js) bu durumu okur: gök kapalılığı, gece, yerdeki kar, güneş ışığı
      const hv = (sahne.userData.hava ??= {});
      hv.kapali = kapali; hv.gece = gece; hv.kar = HAVA_U.kar.value; hv.gunes = gunes; hv.yagmur = yagmurY; // yagmur: ortam ışığı (zaman.js)
    }

    // Hedef sis yoğunluğu ve rengi (açık → bulutlu → yağmur/kar → yoğun sabah sisi ~110 m görüş)
    let hedefSis = 2.6e-5;
    hedefSis += bulut * 2.4e-5;
    hedefSis += yagmurY * 6.5e-4;
    hedefSis += karY * 2.4e-4; // kar yağışı: yakın çevre puslu, tepeler seçilir (dağlar ayrıca sisin üstüne çıkar: stiller/ortak.js arazi sisi)
    hedefSis += sisY * sisY * 1.15e-2; // yoğun sabah sisi (görüş ~85–140 m!)
    sisYogunluk = hedefSis;

    _cA.set('#c6d3de');
    if (bulut > 0.01) _cA.lerp(_cB.set('#9ba5b0'), bulut * 0.75);
    if (yagmurY > 0.01) _cA.lerp(_cB.set('#7a8592'), yagmurY * 0.85);
    if (karY > 0.01) _cA.lerp(_cB.set('#d2dae2'), karY * 0.90);
    if (sisY > 0.01) _cA.lerp(_cB.set('#d5dde4'), sisY * 0.94);
    if (gece > 0.01) _cA.lerp(_cGece, gece * 0.88);

    if (sahne.fog) {
      sahne.fog.color.copy(_cA);
      if ('density' in sahne.fog) sahne.fog.density = sisYogunluk;
    }

    // Gök: açıkta fiziksel Sky görünür, kapalı/yağmur/kar/siste yumuşak kapalı gök + şimşek parıltısı
    _cGok.copy(_cA);
    if (simsek > 0.01) _cGok.lerp(_cB.set('#eef4ff'), simsek * 0.72);
    // Gök kapanırken bulut örtüsü açık göğün üstünde belirir; tam örtünce açık gök çizilmez. Eskiden 0,55'te bir karede değişiyordu
    const q = Math.min(1, Math.max(0, (kapali - 0.15) / 0.4)), ort = q * q * (3 - 2 * q), gokAcik = ort < 1;
    if (o?.gokMesh) {
      o.gokMesh.visible = gokAcik;
      o.gokMesh.renderOrder = ort > 0 && gokAcik ? -1001 : gokSira; // geçişte örtünün altına (yalnız o sırada en önce çizilir)
      if (gokAcik && o.gokMesh.material?.uniforms?.turbidity) {
        o.gokMesh.material.uniforms.turbidity.value = 2.4 + kapali * 8.0;
      }
      if (!gokAcik) {
        if (!sahne.background || !sahne.background.isColor) sahne.background = _cGok.clone();
        else sahne.background.copy(_cGok);
      } else if (sahne.background?.isColor) {
        sahne.background.copy(_cGok);
      }
    } else if (sahne.background?.isColor) {
      sahne.background.copy(_cGok);
    }
    if (bulutGok) { // kapalı gök: bulut örtüsü (kapalılık arttıkça belirir; yoğun siste düz renk kalır)
      const gokKapali = ort > 0.002;
      if (gokKapali && gunes) _gunesYon.copy(gunes.position).sub(gunes.target.position).normalize();
      bulutGok.ayarla(gokKapali, {
        sis: _cGok, gunes: gunes ? _gunesYon : null,
        kontrast: Math.max(0, 1 - sisY * 1.3), parlak: 1 - gece, ort,
      });
    }

    // Güneş, ortam ışığı ve pozlama (yağmurda kapalı dramatik gök). Yerde kar varken kamera karı patlatmasın: gerçek bir fotoğraf
    // makinesi gibi pozlama kısılır (kar açık gri-beyaz, gölge ve doku seçilir; eskiden karda ışık artırılıyordu, her yer bembeyazdı)
    const yerKar = HAVA_U.kar.value;
    const gunesCarp = Math.max(0.32, 1.0 - bulut * 0.32 - yagmurY * 0.36 - sisY * 0.24 + karY * 0.04);
    if (gunes) {
      const taban = o?.zaman?.hiz !== undefined && gece > 0.02
        ? bazGunes * (0.2 + 0.8 * (1 - gece)) // gece ay ışığı: kırda yol ve arazi seçilsin (simsiyah olmasın)
        : bazGunes;
      gunes.intensity = Math.min(bazGunes * 1.4, taban * gunesCarp + simsek * 2.8);
    }
    if (renderer) {
      const pozCarp = 1.0 - yagmurY * 0.16 - bulut * 0.05 - sisY * 0.06 - yerKar * 0.16 + simsek * 0.22;
      renderer.toneMappingExposure = bazPoz * pozCarp * (0.86 + 0.14 * (1 - gece));
    }
    sahne.environmentIntensity = bazOrtam * (1.0 - yagmurY * 0.20 + karY * 0.08);
  }

  function ayarla(tur, secenek = {}) {
    if (!HAVA_TURLERI.includes(tur)) return durum();
    if (secenek.mevsim && MEVSIMLER.includes(secenek.mevsim)) mevsim = secenek.mevsim;
    hedefTur = tur;
    hizliGecis = !secenek.aninda && secenek.sure > 0 ? Math.max(5, secenek.sure) : 0; // sure (sn): bir anda değil ama bekletmeden
    if (secenek.otomatik !== undefined) otomatik = !!secenek.otomatik;
    if (secenek.aninda) {
      const h = HAVA_HEDEF[tur];
      aktifTur = tur;
      bulut = h.bulut;
      yagmurY = h.yagmur;
      karY = h.kar;
      sisY = h.sis;
      yogunluk = tur === 'acik' ? 0 : 1;
      islaklik = tur === 'yagmur' ? 1 : (tur === 'sis' ? 0.18 : 0);
      karKalinlik = tur === 'kar' ? 1 : (mevsim === 'kis' && tur !== 'yagmur' ? 0.82 : 0);
      ruzgar = h.ruzgar;
      simsek = 0;
      uniformlariYaz(0);
      atmosferUygula();
    }
    return durum();
  }

  function mevsimAyarla(yeniMevsim, secenek = {}) {
    if (!MEVSIMLER.includes(yeniMevsim)) return mevsim;
    mevsim = yeniMevsim;
    if (secenek.aninda) {
      if (mevsim === 'kis' && karKalinlik < 0.7) {
        ayarla('kar', { aninda: true });
      } else if (mevsim === 'yaz' && hedefTur === 'kar') {
        ayarla('acik', { aninda: true });
      }
    }
    return mevsim;
  }

  function otomatikAyarla(acik) {
    if (acik && !otomatik) { hedefTur = mevsimdenHavaSec(mevsim, o?.zaman?.saat ?? 12, hedefTur); kalanAralik = 1 + Math.random(); hizliGecis = 60; } // elle seçilen hava bir sonraki değişime kadar kalmasın
    otomatik = !!acik;
  }

  function guncelle(dt, kam) {
    const dtC = Math.min(Math.max(dt || 0.016, 0), 0.5);
    if (kam && kam !== sonKamera) {
      sonKamera = kam;
      yagmurMesh?.userData?.kameraAyarla?.(kam);
      karMesh?.userData?.kameraAyarla?.(kam);
    }

    // Doğal hava döngüsü (isteğe bağlı, saatin akışına göre arada bir, mevsim eğilimine göre yumuşak geçiş)
    if (otomatik) {
      kalanAralik -= dtC / aralik();
      if (kalanAralik <= 0) {
        const saat = o?.zaman?.saat ?? 12;
        hedefTur = mevsimdenHavaSec(mevsim, saat, hedefTur);
        kalanAralik = 1 + Math.random(); hizliGecis = 0;
      }
    }

    const h = HAVA_HEDEF[hedefTur] ?? HAVA_HEDEF.acik;
    const sure = gecisSuresi(), agir = Math.min(8, Math.max(1, sure / 120)); // agir: uzun geçişte yer de ağır ağır ıslanır, karlanır
    const hiz = Math.min(1, dtC / (sure * 0.25)); // üstel yumuşak geçiş (süre bitince tam oturur)
    bulut += (h.bulut - bulut) * hiz;
    yagmurY += (h.yagmur - yagmurY) * hiz;
    karY += (h.kar - karY) * hiz;
    sisY += (h.sis - sisY) * hiz;
    ruzgar += (h.ruzgar - ruzgar) * hiz;

    // Islaklık: yağmurda ıslanır (~30 sn), kurak havada yavaşça kurur (~90 sn); ağır geçişte daha uzun
    const hedefIslak = yagmurY > 0.1 ? Math.min(1, yagmurY * 1.15) : (sisY * 0.2);
    const islakHiz = hedefIslak > islaklik ? dtC / (28 * Math.min(3, agir)) : dtC / (85 * Math.min(3, agir));
    islaklik += (hedefIslak - islaklik) * Math.min(1, islakHiz);
    if (Math.abs(hedefIslak - islaklik) < 0.002) islaklik = hedefIslak;

    // Kar birikimi: karda birikir (~45 sn; "Gerçek" akışta ~6 dk), yağmurda veya sıcak mevsimde yavaşça erir
    const hedefKar = karY > 0.1 ? 1.0 : (mevsim === 'kis' && yagmurY < 0.2 ? Math.max(0.7, karKalinlik) : 0.0);
    const karHiz = (hedefKar > karKalinlik ? dtC / 45 : (hizliGecis ? dtC / 30 : yagmurY > 0.2 ? dtC / 35 : dtC / 110)) / agir;
    karKalinlik += (hedefKar - karKalinlik) * Math.min(1, karHiz);
    if (Math.abs(hedefKar - karKalinlik) < 0.002) karKalinlik = hedefKar;
    if (hizliGecis && Math.max(Math.abs(h.bulut - bulut), Math.abs(h.yagmur - yagmurY), Math.abs(h.kar - karY), Math.abs(h.sis - sisY), Math.abs(hedefKar - karKalinlik)) < 0.02) hizliGecis = 0;

    // Baskın tür ve genel yoğunluk (0..1)
    yogunluk = Math.max(yagmurY, karY, sisY, bulut * 0.65);
    if (yagmurY > 0.35) aktifTur = 'yagmur';
    else if (karY > 0.35) aktifTur = 'kar';
    else if (sisY > 0.35) aktifTur = 'sis';
    else if (bulut > 0.35) aktifTur = 'bulutlu';
    else aktifTur = 'acik';

    // İsteğe bağlı şimşek (yalnız şiddetli yağmurda arada bir kısa parıltı)
    if (simsek > 0) simsek = Math.max(0, simsek - dtC * 4.5);
    if (yagmurY > 0.72) {
      simsekBekle -= dtC;
      if (simsekBekle <= 0) {
        simsek = 0.85;
        simsekBekle = 16 + Math.random() * 24;
      }
    }

    // Rüzgâr sesi uyumu (ses.js varsa)
    if (ctx?.ses?.ruzgarGuncelle && sonKamera?.position) {
      const ekRuzgar = Math.max(0, (ruzgar - 0.3) * 0.65);
      if (ekRuzgar > 0.05) ctx.ses.ruzgarGuncelle(sonKamera.position.y, ekRuzgar);
    }

    uniformlariYaz(dtC);
    atmosferUygula();
    bulutGok?.guncelle(dtC, sonKamera, ruzgar);
  }

  function durum() {
    return {
      tur: aktifTur,
      hedefTur,
      mevsim,
      yogunluk: Math.round(yogunluk * 1000) / 1000,
      islaklik: Math.round(islaklik * 1000) / 1000,
      karKalinlik: Math.round(karKalinlik * 1000) / 1000,
      ruzgar: Math.round(ruzgar * 1000) / 1000,
      bulutluluk: Math.round(bulut * 1000) / 1000,
      sisYogunluk,
      simsek: Math.round(simsek * 100) / 100,
    };
  }

  function dispose() {
    if (yagmurMesh && yagmurMesh !== mevcutYagmur) {
      sahne?.remove?.(yagmurMesh);
      yagmurMesh.geometry?.dispose();
      yagmurMesh.material?.dispose();
    }
    if (karMesh && karMesh !== mevcutKar) {
      sahne?.remove?.(karMesh);
      karMesh.geometry?.dispose();
      karMesh.material?.dispose();
    }
    bulutGok?.dispose();
    HAVA_U.islaklik.value = 0;
    HAVA_U.kar.value = 0;
    koyKarAyarla(0);
    koyIslaklikAyarla(0);
  }

  // Başlangıç uniform durumunu uygula
  uniformlariYaz(0);
  atmosferUygula();

  return {
    guncelle,
    durum,
    ayarla,
    mevsimAyarla,
    otomatikAyarla,
    dispose,
  };
}
