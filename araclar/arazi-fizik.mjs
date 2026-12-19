// 4x4 fiziği sabit adımlı ölçüm (tarayıcısız, yapay arazi): yüksek hızda tümsek, sırt, viraj, kaya, kar/çamur/buz tutunması,
// 4L yokuş tırmanma ve kontrollü iniş. Çıktı: sayılar + sınır denetimleri. Kullanım: node araclar/arazi-fizik.mjs
import { AraziSurus, puruz } from '../ornek/surus.js';

const DT = 1 / 60;
let hata = 0;
const kontrol = (ad, kosul, ayrinti = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(52)} ${ayrinti}`); if (!kosul) hata++; };
const derece = (r) => (r * 57.2958).toFixed(1) + '°';

// yapay zemin: y(x, z) + tür + çamur + hava
function zeminKur({ y = () => 0, tur = 'cayir', camur = 0, kar = 0, islak = 0 } = {}) {
  return {
    yuzeyY: y, yolY: y, y,
    zeminTuru: typeof tur === 'function' ? tur : () => tur,
    camur: typeof camur === 'function' ? camur : () => camur,
    icinde: () => true, hava: { kar, islaklik: islak },
  };
}
const dizin = { icinde: () => false };
function arac(zemin, hiz = 0, l4 = false) {
  const s = new AraziSurus(zemin, dizin, { x: 0, z: 0, yon: 0 });
  s.oz.R = 0.47; s.l4 = l4; s.sifirla(); s.hiz = hiz;
  return s;
}
// sür: girdi(t, s) → tuşlar; her adımda ölç
function sur(s, sn, girdi) {
  const o = { enYatis: 0, enEgim: 0, hava: 0, enHava: 0, enYuk: 0, enDarbe: 0, enHiz: 0, yol: 0, tekerOyna: [1e9, -1e9] };
  let havaSure = 0;
  for (let t = 0; t < sn; t += DT) {
    const x0 = s.x, z0 = s.z;
    s.guncelle(DT, girdi(t, s));
    o.yol += Math.hypot(s.x - x0, s.z - z0);
    o.enYatis = Math.max(o.enYatis, Math.abs(s.yatis)); o.enEgim = Math.max(o.enEgim, Math.abs(s.egim));
    if (s.temas === 0) { havaSure += DT; o.hava += DT; } else { o.enHava = Math.max(o.enHava, havaSure); havaSure = 0; }
    o.enYuk = Math.max(o.enYuk, s.y - s.zemin.yuzeyY(s.x, s.z));
    o.enDarbe = Math.max(o.enDarbe, s.darbe); s.darbe = 0;
    o.enHiz = Math.max(o.enHiz, Math.abs(s.hiz));
    o.tekerOyna[0] = Math.min(o.tekerOyna[0], s.tk[0].yt); o.tekerOyna[1] = Math.max(o.tekerOyna[1], s.tk[0].yt);
  }
  o.enHava = Math.max(o.enHava, havaSure);
  return o;
}
const GAZ = () => ({ gaz: true });

// 1) 80 km/sa, çayır pürüzü + tek yanda küçük tümsek (0,22 m yüksek, 5 m uzun; sol tekerlerin altında)
{
  const tumsek = (x, z) => { const u = (z - 60) / 2.5, w = (x - 0.8) / 1.1; return 0.22 * Math.exp(-u * u) * Math.exp(-w * w); };
  const s = arac(zeminKur({ y: tumsek, tur: 'cayir' }), 22.2);
  const o = sur(s, 6, GAZ);
  console.log(`1) 80 km/sa tek yan tümsek   yatış ${derece(o.enYatis)} · eğim ${derece(o.enEgim)} · havada ${(o.hava * 1000).toFixed(0)} ms (en uzun ${(o.enHava * 1000).toFixed(0)} ms) · en yüksek ${(o.enYuk * 100).toFixed(0)} cm · darbe ${o.enDarbe.toFixed(2)}`);
  kontrol('80 km/sa tek yan tümsek: yatış ≤ 9°, kısa sekme', o.enYatis < 0.157 && o.enHava < 0.45, `yatış ${derece(o.enYatis)} · en uzun havada ${(o.enHava * 1000).toFixed(0)} ms`);
}
// 2) 80 km/sa, yalnız pürüz (çayır, toprak): araç havalanmamalı, yatış küçük
for (const tur of ['cayir', 'toprak']) {
  const s = arac(zeminKur({ tur }), 22.2);
  const o = sur(s, 8, GAZ);
  console.log(`2) 80 km/sa düz ${tur.padEnd(7)}      yatış ${derece(o.enYatis)} · eğim ${derece(o.enEgim)} · havada ${(o.hava * 1000).toFixed(0)} ms · gövde en yüksek ${(o.enYuk * 100).toFixed(0)} cm`);
  kontrol(`80 km/sa düz ${tur}: havalanmaz, yatış ≤ 5°`, o.hava < 0.12 && o.enYatis < 0.087, `havada ${(o.hava * 1000).toFixed(0)} ms · yatış ${derece(o.enYatis)}`);
}
// 3) 80 km/sa, enine sırt (0,45 m, 9 m): sekme olsun (havada 80–700 ms) ama düz insin
{
  const sirt = (x, z) => { const u = (z - 70) / 4.5; return 0.45 * Math.exp(-u * u); };
  const s = arac(zeminKur({ y: sirt, tur: 'cayir' }), 22.2);
  const o = sur(s, 6, GAZ);
  console.log(`3) 80 km/sa enine sırt       yatış ${derece(o.enYatis)} · eğim ${derece(o.enEgim)} · havada ${(o.hava * 1000).toFixed(0)} ms (en uzun ${(o.enHava * 1000).toFixed(0)} ms) · darbe ${o.enDarbe.toFixed(2)}`);
  kontrol('80 km/sa sırt: sekme var, eğim ≤ 14°, yatış ≤ 5°', o.enHava > 0.05 && o.enHava < 0.8 && o.enEgim < 0.245 && o.enYatis < 0.087, `en uzun havada ${(o.enHava * 1000).toFixed(0)} ms · eğim ${derece(o.enEgim)}`);
}
// 4) 60 km/sa'te sert viraj (çayır): yatış ≤ 10°, devrilmez
{
  const s = arac(zeminKur({ tur: 'cayir' }), 16.7);
  const o = sur(s, 5, (t) => ({ gaz: true, sol: t > 1 }));
  console.log(`4) 60 km/sa sert viraj       yatış ${derece(o.enYatis)}`);
  kontrol('60 km/sa sert viraj: yatış 2–10°', o.enYatis > 0.035 && o.enYatis < 0.175, derece(o.enYatis));
}
// 5) kaya, yavaş: tekerler ayrı ayrı inip kalkar (süspansiyon çalışır)
{
  const s = arac(zeminKur({ tur: 'kaya' }), 0);
  const o = sur(s, 6, GAZ);
  const oyna = o.tekerOyna[1] - o.tekerOyna[0];
  console.log(`5) kayada kalkış             teker oynama ${(oyna * 100).toFixed(1)} cm · en hız ${(o.enHiz * 3.6).toFixed(0)} km/sa`);
  kontrol('kayada teker oynaması ≥ 6 cm', oyna > 0.06, `${(oyna * 100).toFixed(1)} cm`);
}
// 6) tutunma: kuru çayır, kar, buz (kar + ıslak asfalt benzeri: tur 'buz'), çamur — 50 km/sa'ten fren mesafesi ve viraj yarıçapı
{
  const olc = (ad, z, l4 = false) => {
    let s = arac(z, 13.9, l4); let yol = 0, t = 0;
    while (Math.abs(s.hiz) > 0.3 && t < 30) { const x0 = s.x, z0 = s.z; s.guncelle(DT, { fren: true }); yol += Math.hypot(s.x - x0, s.z - z0); t += DT; }
    s = arac(z, 8.3, l4); // 30 km/sa sabit hız, tam sola: yarıçap = hız / dönme hızı
    let yawT = 0, n = 0;
    for (let q = 0; q < 6; q += DT) { s.guncelle(DT, { gaz: Math.abs(s.hiz) < 8.3, sol: true }); if (q > 3) { yawT += Math.abs(s.yawHiz) / Math.max(0.5, Math.abs(s.hiz)); n++; } }
    const yaricap = n ? 1 / (yawT / n) : Infinity;
    s = arac(z, 0, l4); const o = sur(s, 4, GAZ); // kalkış: 4 sn'de ulaşılan hız
    console.log(`6) ${ad.padEnd(14)} fren 50→0: ${yol.toFixed(1)} m · 30 km/sa viraj yarıçapı ${yaricap.toFixed(1)} m · 4 sn'de ${(o.enHiz * 3.6).toFixed(0)} km/sa · mu ${s.mu.toFixed(2)}`);
    return { yol, yaricap, hiz4: o.enHiz };
  };
  const kuru = olc('kuru toprak', zeminKur({ tur: 'toprak' }));
  const kar = olc('kar', zeminKur({ tur: 'cayir', kar: 1 }));
  const buz = olc('buz', zeminKur({ tur: 'buz', kar: 1 }));
  const camur = olc('çamur', zeminKur({ tur: 'camur', camur: 1 }));
  kontrol('fren mesafesi: kuru < kar < buz', kuru.yol < kar.yol * 0.85 && kar.yol < buz.yol * 0.8, `${kuru.yol.toFixed(1)} / ${kar.yol.toFixed(1)} / ${buz.yol.toFixed(1)} m`);
  kontrol('viraj yarıçapı: kuru < kar < buz', kuru.yaricap < kar.yaricap * 0.9 && kar.yaricap < buz.yaricap * 0.8, `${kuru.yaricap.toFixed(1)} / ${kar.yaricap.toFixed(1)} / ${buz.yaricap.toFixed(1)} m`);
  kontrol('çamurda kalkış en yavaş', camur.hiz4 < kar.hiz4 && camur.hiz4 < kuru.hiz4 * 0.5, `çamur ${(camur.hiz4 * 3.6).toFixed(0)} · kar ${(kar.hiz4 * 3.6).toFixed(0)} · kuru ${(kuru.hiz4 * 3.6).toFixed(0)} km/sa`);
}
// 2b) 80 km/sa, dalgalı arazi: 60 m'lik ±0,9 m dalgalar + %12 yan eğim + 7 m'lik ±10 cm tümsekler (çapraz) + pürüz.
//     Süspansiyon tümsekleri yutar; kısa sekmeler olur ama gövde zemine göre yan yatıp kalmaz
{
  const dalga = (x, z) => 0.9 * Math.sin(z / 9.5) * Math.cos(x / 14) + 0.12 * x + 0.10 * Math.sin(z / 1.1 + x * 0.5);
  const s = arac(zeminKur({ y: dalga, tur: 'cayir' }), 22.2);
  let enFark = 0, enHava = 0, hv = 0;
  for (let t = 0; t < 12; t += DT) {
    s.guncelle(DT, { gaz: true });
    const zy = s.tk.map((q) => q.zY), zYat = Math.atan2((zy[0] + zy[2] - zy[1] - zy[3]) / 2, 1.6);
    if (s.temas > 0) enFark = Math.max(enFark, Math.abs(s.yatis - zYat));
    if (s.temas === 0) { hv += DT; enHava = Math.max(enHava, hv); } else hv = 0;
  }
  console.log(`2b) 80 km/sa dalgalı arazi   zemine göre en büyük yatış farkı ${derece(enFark)} · en uzun havada ${(enHava * 1000).toFixed(0)} ms · hız ${(s.hiz * 3.6).toFixed(0)} km/sa`);
  kontrol('80 km/sa dalgalı arazi: zemine göre yatış ≤ 10°, uçuş ≤ 0,6 sn', enFark < 0.175 && enHava < 0.6, `${derece(enFark)} · ${(enHava * 1000).toFixed(0)} ms`);
}
// 7) 4L: karda %45 eğimli (24°) yokuş. 4H'nin torku yetmez, 4L çıkar; inişte pedalsız 4L hızı sınırlı (kontrollü iniş)
{
  const EGIM = 0.45, yokus = (x, z) => Math.max(0, z + 6) * EGIM; // araç yokuşun üstünde, duruştan kalkar
  const cik = (l4) => { const s = arac(zeminKur({ y: yokus, tur: 'toprak', kar: 1 }), 0, l4); const o = sur(s, 14, GAZ); return { z: s.z, hiz: Math.abs(s.hiz), pat: s.patinaj }; };
  const h = cik(false), l = cik(true);
  console.log(`7) karda %45 yokuş (14 sn)   4H: ${h.z.toFixed(0)} m, ${(h.hiz * 3.6).toFixed(0)} km/sa, patinaj ${h.pat.toFixed(2)} · 4L: ${l.z.toFixed(0)} m, ${(l.hiz * 3.6).toFixed(0)} km/sa, patinaj ${l.pat.toFixed(2)}`);
  kontrol('karda %45 yokuş: 4L çıkar (≥ 40 m), 4H çıkamaz', l.z > 40 && h.z < l.z * 0.6, `4L ${l.z.toFixed(0)} m · 4H ${h.z.toFixed(0)} m`);
  const inis = (x, z) => -z * 0.32; // %32 iniş (araç yokuşun üstünde başlar)
  const in_ = (l4, zemin) => { const s = arac(zemin, 2, l4); sur(s, 12, () => ({})); return Math.abs(s.hiz); };
  const iH = in_(false, zeminKur({ y: inis, tur: 'toprak', kar: 1 })), iL = in_(true, zeminKur({ y: inis, tur: 'toprak', kar: 1 })), iB = in_(true, zeminKur({ y: inis, tur: 'buz', kar: 1 }));
  console.log(`   %32 iniş, pedalsız (12 sn)  karda 4H: ${(iH * 3.6).toFixed(0)} km/sa · karda 4L: ${(iL * 3.6).toFixed(0)} km/sa · buzda 4L: ${(iB * 3.6).toFixed(0)} km/sa`);
  kontrol('4L kontrollü iniş: karda 4–10 km/sa (durmaz), 4H hızlanır, buzda tutamaz', iL * 3.6 >= 4 && iL * 3.6 <= 10 && iH > iL * 2 && iB > iL * 1.5, `4L ${(iL * 3.6).toFixed(0)} · 4H ${(iH * 3.6).toFixed(0)} · buzda ${(iB * 3.6).toFixed(0)} km/sa`);
}
// 10) Keskin basamak (kasaba: bordür 0,15 m; yol kenarı ~0,42 m; kaldırımın dış kenarı ~0,61 m). Araç kenara çarpınca havaya
//     fırlamamalı: gövde kenarın üst düzeyinden en çok bir karış yükselir, yüksek kenarda hız keser; alçak bordürde hız kaybı yok.
{
  const basamak = (h, kmh, aci = 0) => { // sürücü gazı bırakmaz: kenara sabit hızla gelir, çıktıktan sonra da aynı hızı arar
    const y = (x, z) => (z >= 20 ? h : 0);
    const s = new AraziSurus(zeminKur({ y, tur: 'asfalt' }), dizin, { x: 0, z: 0, yon: aci });
    s.oz.R = 0.47; s.sifirla(); s.hiz = kmh / 3.6;
    let enYuk = 0, hava = 0, enDusuk = 1e9;
    for (let t = 0; t < 9; t += DT) {
      s.guncelle(DT, { gaz: s.hiz < kmh / 3.6 });
      if (s.z > 14) { enYuk = Math.max(enYuk, s.y - h); if (s.temas === 0) hava += DT; }
      if (s.z > 17 && s.z < 27) enDusuk = Math.min(enDusuk, s.hiz * 3.6);
    }
    return { enYuk, hava, enDusuk, cikti: s.z > 27 };
  };
  for (const [h, kmh, aci, enYukSinir, hizAlt, hizUst] of [
    [0.15, 40, 0, 0.05, 36, 40], [0.15, 70, 0.5, 0.05, 63, 70],          // bordür: hız kaybı yok denecek kadar
    [0.42, 40, 0, 0.16, 14, 36], [0.42, 70, 0.5, 0.36, 25, 66],          // yol kenarı: sarsar, hız keser
    [0.61, 20, 0, 0.10, 1, 12], [0.61, 40, 0, 0.10, 1, 22], [0.61, 70, 0, 0.12, 2, 38], [0.61, 70, 0.6, 0.16, 2, 45], // kaldırımın dış kenarı: çarpma (ama çıkar)
  ]) {
    const o = basamak(h, kmh, aci);
    const ad = `basamak ${(h * 100).toFixed(0)} cm · ${kmh} km/sa${aci ? ' çapraz' : ''}: fırlamaz, çıkar`;
    kontrol(ad, o.cikti && o.enYuk <= enYukSinir && o.hava <= 0.35 && o.enDusuk >= hizAlt && o.enDusuk <= hizUst,
      `gövde +${(o.enYuk * 100).toFixed(0)} cm (≤ ${(enYukSinir * 100).toFixed(0)}) · havada ${(o.hava * 1000).toFixed(0)} ms · en düşük hız ${o.enDusuk.toFixed(0)} km/sa${o.cikti ? '' : ' · ÇIKAMADI'}`);
  }
  // kenardan aşağı düşüş (0,61 m): yere oturur, geri sekmez
  {
    const y = (x, z) => (z >= 20 ? -0.61 : 0);
    const s = new AraziSurus(zeminKur({ y, tur: 'asfalt' }), dizin, { x: 0, z: 0, yon: 0 });
    s.oz.R = 0.47; s.sifirla(); s.hiz = 40 / 3.6;
    let indi = false, sekme = 0;
    for (let t = 0; t < 6; t += DT) {
      s.guncelle(DT, {});
      if (s.z > 24 && s.temas > 0) indi = true;
      if (indi) sekme = Math.max(sekme, s.y + 0.61);
    }
    kontrol('0,61 m kenardan iniş: yere oturur (sekme ≤ 8 cm)', indi && sekme <= 0.08, `sekme ${(sekme * 100).toFixed(0)} cm · hız ${(s.hiz * 3.6).toFixed(0)} km/sa`);
  }
}
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
