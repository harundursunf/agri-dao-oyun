// Hava saatin akışına uyuyor mu, hiçbir şey bir karede değişiyor mu? Tarayıcısız, birkaç saniye.
//   node araclar/hava-akis-dene.mjs
// Bakılanlar: iki değişim arası süre ve geçiş süresi (Gerçek, Normal, Çok hızlı, Durgun), kare başına en büyük sıçrama (gök örtüsü,
// sis, ışık, yerdeki kar), hikâyenin havası (~1 dakika), elle seçilen hava (hemen), kayıtlı mevsimle açılış.
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('../ornek/lib/three.module.js', import.meta.url).href, shortCircuit: true } : n(s, c)) });
const THREE = await import('../ornek/lib/three.module.js'), { havaKur } = await import('../ornek/hava.js');

let kusur = 0;
const bak = (ad, tamam, ek = '') => { if (!tamam) kusur++; console.log(`  ${tamam ? 'tamam' : 'KUSUR'}  ${ad}${ek !== '' ? `  (${ek})` : ''}`); };
const dk = (s) => (s / 60).toFixed(1) + ' dk';

function kur(hiz, sec = {}) {
  const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(60, 1.77, 0.1, 5000), gunes = new THREE.DirectionalLight('#fff0d8', 3.4);
  sahne.fog = new THREE.FogExp2('#c6d3de', 2.6e-5);
  const gokMesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.ShaderMaterial({ uniforms: { turbidity: { value: 2 } } })); sahne.add(gokMesh);
  const o = { sahne, kamera, gunes, gokMesh, renderer: { toneMappingExposure: 1 }, zaman: { saat: 14, gece: 0, hiz } };
  return { h: havaKur({ sahne, kamera, o }, { mevsim: 'yaz', ...sec }), sahne, gunes, gokMesh, o, bulut: sahne.getObjectByName('bulut_gok') };
}
const ort = (O) => (O.bulut.visible ? O.bulut.material.uniforms.uOrt.value : 0);
// O'yu sn saniye yürütür (30 kare/sn); değişim anlarını ve kare başına en büyük sıçramaları döndürür
function yurut(O, sn, kare = 1 / 30) {
  const olay = [], en = { ort: 0, sis: 0, isik: 0, kar: 0 }; let e = null, tur = O.h.durum().hedefTur, t = 0;
  while (t < sn) {
    O.h.guncelle(kare, null); t += kare; const d = O.h.durum();
    if (d.hedefTur !== tur) { olay.push(t); tur = d.hedefTur; }
    const s = { ort: ort(O), sis: O.sahne.fog.color.r, isik: d.simsek ? null : O.gunes.intensity / 3.4, kar: d.karKalinlik }; // şimşek bilerek ani
    if (e) for (const k in s) if (s[k] !== null && e[k] !== null) en[k] = Math.max(en[k], Math.abs(s[k] - e[k])); e = s;
    if (O.gokMesh.visible !== ort(O) < 1) throw new Error('açık gök ve örtü çelişkili');
  }
  return { olay, en };
}
const araliklar = (L) => L.map((v, i) => v - (L[i - 1] ?? 0));

console.log('SÜRE: hava kaç dakikada bir değişiyor');
for (const [ad, hiz, enAz, enCok, saat] of [['Gerçek', 0.0166667, 45, 90, 40], ['Yavaş', 0.2, 15, 30, 14], ['Normal', 0.5, 6, 12, 6], ['Çok hızlı', 4, 3.5, 7, 3]]) {
  const a = araliklar(yurut(kur(hiz), saat * 3600, 0.25).olay), k = Math.min(...a), b = Math.max(...a);
  // aynı hava yeniden seçilebilir: aralık en çok iki katına, üç katına uzar; alt sınır kesin
  bak(`${ad}: en az ${enAz} dk`, a.length > 3 && k >= enAz * 60 - 1, `${a.length} değişim, ${dk(k)} … ${dk(b)}`);
}
bak('Durgun: kendiliğinden değişmiyor', !yurut(kur(0), 6 * 3600, 0.25).olay.length);

console.log('GEÇİŞ: açıktan yağmura, hiçbir karede sıçrama yok (30 kare/sn)');
for (const [ad, hiz, enAz] of [['Gerçek', 0.0166667, 300], ['Normal', 0.5, 60]]) {
  const O = kur(hiz); O.h.ayarla('yagmur', { otomatik: false }); let t10 = 0, t90 = 0, t = 0; const en = { ort: 0, sis: 0, isik: 0, kar: 0 };
  while (t < 3600 && !t90) { const r = yurut(O, 1).en; for (const k in en) en[k] = Math.max(en[k], r[k]); t++; const y = O.h.durum().bulutluluk / 0.96; if (y > 0.1 && !t10) t10 = t; if (y > 0.9) t90 = t; }
  bak(`${ad}: geçiş en az ${enAz} sn`, t90 - t10 >= enAz, `${t90 - t10} sn`);
  bak(`${ad}: kare başına en çok %1 değişim`, Object.values(en).every((v) => v < 0.01), Object.entries(en).map(([k, v]) => `${k} %${(v * 100).toFixed(2)}`).join(' · '));
}

console.log('HİKÂYE VE DÜĞME');
{ const O = kur(0.0166667); O.h.mevsimAyarla('kis', { sure: 60 }); O.h.ayarla('kar', { sure: 60, otomatik: false, mevsim: 'kis' }); const r = yurut(O, 1).en, once = O.h.durum().tur; const r2 = yurut(O, 89).en, d = O.h.durum();
  bak('hikâye karı: ilk saniyede yok, 90 sn sonra yağıyor', once === 'acik' && d.tur === 'kar' && d.karKalinlik > 0.7, `90 sn sonra yerde kar ${d.karKalinlik}`);
  bak('hikâye karı: sıçrama yok', [...Object.values(r), ...Object.values(r2)].every((v) => v < 0.012), Object.entries(r2).map(([k, v]) => `${k} %${(v * 100).toFixed(2)}`).join(' · '));
  O.h.mevsimAyarla('yaz', { sure: 60 }); O.h.ayarla('acik', { sure: 60, otomatik: true, mevsim: 'yaz' }); yurut(O, 240); bak('bitince eski hava dönüyor, kar 4 dakikada eriyor', O.h.durum().karKalinlik < 0.1 && ort(O) === 0, `yerde kar ${O.h.durum().karKalinlik}`); }
{ const O = kur(0.0166667); O.h.ayarla('sis', { aninda: true, otomatik: false }); bak('düğmeyle seçilen hava hemen gelir', O.h.durum().tur === 'sis' && ort(O) === 1);
  const r = Math.random; Math.random = () => 0.3; O.h.otomatikAyarla(true); Math.random = r; /* 0,3: açık hava seçilir */ yurut(O, 150); bak('"Oto" sisi bekletmiyor', O.h.durum().tur !== 'sis', O.h.durum().tur); }
{ const O = kur(0.0166667, { mevsim: 'kis' }); const d = O.h.durum(); bak('kış kayıtlıysa oyun karla açılır', d.mevsim === 'kis' && d.karKalinlik > 0.7 && ort(O) === 1, `kar ${d.karKalinlik}`); }

console.log(kusur ? `\n${kusur} KUSUR` : '\nhepsi tamam'); process.exit(kusur ? 1 : 0);
