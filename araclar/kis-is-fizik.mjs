// Kış işlerinin fiziği (tarayıcısız, yapay arazi, sabit adım): 4x4 yükü (erzak.js) ve sarsıntıda kütük düşmesi.
// Kasaba arabalarına (Surus) dokunulmadığını da denetler. Kullanım: node araclar/kis-is-fizik.mjs
import { execSync } from 'node:child_process';
import path from 'node:path';
import { AraziSurus } from '../ornek/surus.js';
import { yukDefteri, sarsintiOlcer, YUKLER } from '../ornek/kis-fizik.js';

const KOK = path.join(import.meta.dirname, '..');
const DT = 1 / 60;
let hata = 0;
const kontrol = (ad, kosul, ayrinti = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(58)} ${ayrinti}`); if (!kosul) hata++; };
const derece = (r) => (r * 57.2958).toFixed(1) + '°';
const kmsa = (v) => (v * 3.6).toFixed(0) + ' km/sa';

function zeminKur({ y = () => 0, tur = 'cayir', camur = 0, kar = 0 } = {}) {
  return { yuzeyY: y, yolY: y, y, zeminTuru: typeof tur === 'function' ? tur : () => tur, camur: typeof camur === 'function' ? camur : () => camur, icinde: () => true, hava: { kar, islaklik: 0 } };
}
const dizin = { icinde: () => false };
function arac(zemin, { hiz = 0, l4 = false, yuk = 0 } = {}) {
  const s = new AraziSurus(zemin, dizin, { x: 0, z: 0, yon: 0 });
  s.oz.R = 0.47; s.l4 = l4;
  const d = yukDefteri(s.oz); if (yuk) d.ayarla('erzak', yuk);
  s.sifirla(); s.hiz = hiz; s.defter = d;
  return s;
}
function sur(s, sn, girdi, her = null) {
  const o = { enYatis: 0, enEgim: 0, hava: 0, enHiz: 0, yol: 0 };
  for (let t = 0; t < sn; t += DT) {
    const x0 = s.x, z0 = s.z;
    s.guncelle(DT, girdi(t, s));
    o.yol += Math.hypot(s.x - x0, s.z - z0);
    o.enYatis = Math.max(o.enYatis, Math.abs(s.yatis)); o.enEgim = Math.max(o.enEgim, Math.abs(s.egim));
    if (s.temas === 0) o.hava += DT;
    o.enHiz = Math.max(o.enHiz, Math.abs(s.hiz));
    her?.(t, s);
    s.darbe = 0;
  }
  return o;
}
const GAZ = () => ({ gaz: true });
const sure50 = (yuk, tur = 'asfalt') => { // 0 → 50 km/sa süresi
  const s = arac(zeminKur({ tur }), { yuk });
  for (let t = 0; t < 40; t += DT) { s.guncelle(DT, { gaz: true }); if (s.hiz >= 50 / 3.6) return t; }
  return 99;
};

console.log('--- 1) yük: hızlanma, tırmanma, denge ---');
{
  const t0 = sure50(0), tE = sure50(YUKLER.erzak.kg), tO = sure50(YUKLER.odun.kg), tI = sure50(YUKLER.ilac.kg);
  console.log(`  0→50 km/sa asfalt: boş ${t0.toFixed(1)} sn · ilaç ${tI.toFixed(1)} · erzak ${tE.toFixed(1)} · odun ${tO.toFixed(1)} sn`);
  kontrol('yük hızlanmayı yavaşlatır, sırayla (boş < erzak < odun)', t0 < tE && tE < tO, `${t0.toFixed(1)} < ${tE.toFixed(1)} < ${tO.toFixed(1)}`);
  kontrol('odun yüküyle 0→50 en çok %45 uzar (sürülebilir kalır)', tO < t0 * 1.45, `×${(tO / t0).toFixed(2)}`);
  kontrol('ilaç (20 kg) hissedilmez (%3 içinde)', Math.abs(tI - t0) < t0 * 0.03, `×${(tI / t0).toFixed(3)}`);
  const kar0 = sure50(0, 'kar'), karO = sure50(YUKLER.odun.kg, 'kar');
  console.log(`  0→50 km/sa karda: boş ${kar0.toFixed(1)} sn · odun ${karO.toFixed(1)} sn`);
  kontrol('karda odun yüküyle 50 km/sa’e çıkar', karO < 30, `${karO.toFixed(1)} sn`);
}
{ // tepe hız: yük güç/kütleyi düşürür ama hava direnci aynı oranda ölçeklenir (surus.js), tepe hız benzer
  const vmax = (yuk) => sur(arac(zeminKur({ tur: 'asfalt' }), { yuk }), 45, GAZ).enHiz;
  const a = vmax(0), b = vmax(YUKLER.odun.kg);
  console.log(`  45 sn tam gaz asfalt: boş ${kmsa(a)} · odun ${kmsa(b)}`);
  kontrol('odun yüküyle tepe hıza yakın (≥ %85)', b > a * 0.85, `${kmsa(b)} / ${kmsa(a)}`);
}
{ // karlı yokuş %22 (12,4°), 4L, odun yükü: durmadan tırmanır
  const yokus = (x, z) => Math.max(0, z - 5) * 0.22;
  for (const yuk of [0, YUKLER.odun.kg]) {
    const s = arac(zeminKur({ y: yokus, tur: 'kar', kar: 1 }), { l4: true, yuk });
    const o = sur(s, 14, GAZ);
    console.log(`  karlı %22 yokuş 4L ${yuk ? 'odunlu' : 'boş   '}: 14 sn'de ${o.yol.toFixed(0)} m · son hız ${kmsa(s.hiz)}`);
    kontrol(`karlı %22 yokuş 4L ${yuk ? 'odunlu' : 'boş'}: tırmanır (≥ 40 m, hız ≥ 8 km/sa)`, o.yol > 40 && s.hiz > 8 / 3.6, `${o.yol.toFixed(0)} m`);
  }
}
{ // 60 km/sa enine sırt ve sert viraj, odun yüklü: devrilmez, sekme boşla benzer
  const sirt = (x, z) => { const u = (z - 60) / 4.5; return 0.45 * Math.exp(-u * u); };
  const b = sur(arac(zeminKur({ y: sirt, tur: 'toprak' }), { hiz: 16.7 }), 6, GAZ), y = sur(arac(zeminKur({ y: sirt, tur: 'toprak' }), { hiz: 16.7, yuk: YUKLER.odun.kg }), 6, GAZ);
  console.log(`  60 km/sa sırt: boş havada ${(b.hava * 1000).toFixed(0)} ms eğim ${derece(b.enEgim)} · odunlu ${(y.hava * 1000).toFixed(0)} ms eğim ${derece(y.enEgim)}`);
  kontrol('odunlu sırt: eğim ≤ 16°, yatış ≤ 5°', y.enEgim < 0.28 && y.enYatis < 0.087, `eğim ${derece(y.enEgim)} · yatış ${derece(y.enYatis)}`);
  const v = sur(arac(zeminKur({ tur: 'cayir' }), { hiz: 16.7, yuk: YUKLER.odun.kg }), 5, (t) => ({ gaz: true, sol: t > 1 }));
  kontrol('odunlu 60 km/sa sert viraj: yatış ≤ 11°', v.enYatis < 0.192, derece(v.enYatis));
}
{ // yük defteri: bırakınca ayarlar tam eski hâline döner
  const s = arac(zeminKur()), once = JSON.stringify([s.oz.guc, s.oz.ilkIvme, s.oz.agirlik]);
  s.defter.ayarla('erzak', 600); const yuklu = s.oz.agirlik; s.defter.ayarla('cekme', 1300); const iki = s.oz.agirlik;
  s.defter.ayarla('erzak', 0); s.defter.ayarla('cekme', 0);
  const sonra = JSON.stringify([s.oz.guc, s.oz.ilkIvme, s.oz.agirlik]);
  kontrol('yük defteri: toplar (2100+600+1300) ve bırakınca aynen döner', yuklu === 2700 && iki === 4000 && once === sonra, `${yuklu} · ${iki} · ${once === sonra ? 'aynı' : once + ' ≠ ' + sonra}`);
}

console.log('--- 2) sarsıntıda kütük düşmesi (erzak.js eşikleri; 30 ve 60 FPS) ---');
{ // çukurlu köy toprak yolu (sabit tohum, 0,2–0,45 m tümsek ve çukur): yavaş giden kütük düşürmez, hızlı giden düşürür
  let tohum = 7; const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  const T = []; for (let i = 0; i < 70; i++) T.push({ z: 20 + i * 14 + rnd() * 8, x: (rnd() - 0.5) * 2.4, h: (0.2 + rnd() * 0.25) * (rnd() < 0.5 ? -1 : 1), L: 0.6 + rnd() * 1.0 });
  const yol = (x, z) => { let v = 0; for (const t of T) { const u = (z - t.z) / t.L; if (u * u < 9) { const w = (x - t.x) / 1.2; v += t.h * Math.exp(-u * u - w * w); } } return v; };
  for (const fps of [60, 30]) for (const hedef of [25, 40, 65]) {
    const dt = 1 / fps, s = arac(zeminKur({ y: yol, tur: 'toprak' }), { hiz: hedef / 3.6, yuk: YUKLER.odun.kg });
    const olc = sarsintiOlcer(); let dus = 0;
    for (let t = 0; t < 30; t += dt) { s.guncelle(dt, { gaz: s.hiz < hedef / 3.6, fren: s.hiz > hedef / 3.6 + 1.5 }); if (olc.adim(dt, s, s.darbe)) dus++; s.darbe = 0; }
    console.log(`  ${fps} FPS ${String(hedef).padStart(2)} km/sa, 30 sn: ${dus} kütük düşer`);
    if (hedef <= 40) kontrol(`${fps} FPS ${hedef} km/sa (dikkatli) kütük düşürmez`, dus === 0, `${dus}`);
    else kontrol(`${fps} FPS ${hedef} km/sa (hızlı) kütük düşürür`, dus >= 1, `${dus}`);
  }
  { // düz toprak (yalnız pürüz) 70 km/sa: düşmez
    const s = arac(zeminKur({ tur: 'toprak' }), { hiz: 70 / 3.6, yuk: YUKLER.odun.kg }), olc = sarsintiOlcer(); let dus = 0;
    for (let t = 0; t < 20; t += DT) { s.guncelle(DT, { gaz: s.hiz < 70 / 3.6 }); if (olc.adim(DT, s, s.darbe)) dus++; s.darbe = 0; }
    kontrol('düz toprak yolda 70 km/sa kütük düşmez', dus === 0, `${dus}`);
  }
}

console.log('--- 3) kasaba arabaları ---');
{
  const d = execSync('git diff --name-only HEAD -- ornek/surus.js', { cwd: KOK }).toString().trim();
  kontrol('surus.js (Surus, AraziSurus) değişmedi', d === '', d || 'değişiklik yok');
}

console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
