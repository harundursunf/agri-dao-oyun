// 6. Reels, hikâye bölümü: r08 dayının eski arabası ve yanında bekleyen Şerif Usta, r09 Dayının Defteri (sekiz söz, sekiz imza).
//   node araclar/reels6-cek.mjs dogubayazit r08,r09 --ek "hikaye"          "hikaye" şart: hikâye deneme tarayıcısında yalnız adreste bu varken kurulur (ornek/hikaye.js)
// Öbür Doğubayazıt sahneleriyle aynı koşuda çekilmesin: hikâye açıkken onların kadrajına hedef halkası girebilir.
// Noktalar arabaya göre [sol, yukarı, ileri] m. Araba oyunun kendi başlangıcında (ornek/avm.js AVM.baslangic), Şerif Usta kaldırımda: arabanın 5,2 m sağı, 1,1 m gerisi.
import { K, git, gizle, golge, hava } from './reels6-ortak.mjs';

const YER = { uzak: [1.8, -36] }; // [sol, ileri]; oyuncu: kameranın tam arkasında (kişi 14 m'den yakındaki oyuncuya döner, 25 m'den yakındakine el sallar), gövdesi gizli
const oyuncuKoy = (c, y) => c.s.evaluate(([sol, il]) => { const S = window.__surus, fx = Math.sin(S.yon), fz = Math.cos(S.yon), x = S.x + fz * sol + fx * il, z = S.z - fx * sol + fz * il; window.__oyun.testGit(x, z, 'yaya', S.yon); }, y);

// araba ve Şerif Usta yerinde, oyuncu görünmez, hedef halkası kapalı
async function sahneKur(c) {
  if (!await c.s.evaluate(() => !!window.__hikaye)) throw new Error('hikâye kurulmamış: reels6-cek.mjs --ek "hikaye" ile çalıştır');
  for (let i = 0; i < 60 && !await c.s.evaluate(() => !!window.__hikaye.motor); i++) { await c.kare(3); await c.bekle(250); }
  const d = await c.s.evaluate(() => { const H = window.__hikaye, E = H.motor?.kayit().etkin; return { motor: !!H.motor, bozuldu: H.bozuldu, gorev: E?.id, adim: E?.adim }; });
  if (!d.motor || d.bozuldu || d.gorev !== 'onsoz-1' || d.adim !== 0) throw new Error('hikâye başlangıçta değil: ' + JSON.stringify(d));
  await hava(c, 'acik', 'yaz', 18.6); // güneş 14° yukarıda, arabanın sağ arkasından; daha geç saatte elektrik direğinin gölgesi Şerif Usta'nın üstüne düşer
  await git(c, await c.s.evaluate(async () => (await import('/avm.js')).AVM.baslangic), 'sedan'); // dayının arabası: oyundaki kendi rengiyle
  await gizle(c, 'hikaye_hedef'); await gizle(c, 'hikaye_nokta'); await gizle(c, 'oyuncu_karakter');
  await oyuncuKoy(c, YER.uzak); // önce 25 m'den uzağa: el sallama sayacı burada kurulur (yakında doğan kişi hiç el sallamıyor, hikaye-kisi.js 70. satır)
  let hazir = false; for (let i = 0; i < 40 && !hazir; i++) { await c.kare(6); await c.bekle(250); hazir = await c.s.evaluate(() => window.__hikaye.kisiler.gorunen().some((k) => k.id === 'serif' && k.klip && k.gor > 0.98)); }
  if (!hazir) throw new Error('Şerif Usta görünmedi: ' + JSON.stringify(await c.s.evaluate(() => window.__hikaye.kisiler.gorunen())));
}

const R08 = { sabit: true, bas: [4.6, 1.25, 8.2], son: [3.7, 1.15, 6.9], bak: [-0.9, 1.1, -0.1], bakSon: [-1.7, 1.05, -1.5], fov: 52, fovSon: 58 }, R08_SAAT = 8.6; // önden: solda Şerif Usta, ortada arabanın yüzü
const r08Kur = async (c) => { await sahneKur(c); await K(c, R08); await oyuncuKoy(c, [5.6, 9.7]); await c.kare(4); };
const r08 = async (c) => { await r08Kur(c); await c.s.evaluate((h) => window.__saat(h), R08_SAAT); await c.kare(24); return c.kayit('r08', 2.6); };

// ---- defter: oyunun kendi paneli; yalnız boyutu ve dizilişi dikey kareye uyar, yazıları oyundakiyle aynıdır ----
const IMZA_BAS = 0.95, IMZA_ARA = 0.28, IMZA_SURE = 0.24; // sn: ilk imza, iki imza arası, bir imzanın yazılması → sekizincisi 3,15'te biter
const defterAc = (c) => c.s.evaluate(() => {
  const H = window.__hikaye, S = H.motor.kayit(), W = innerWidth / 1080; window.__defterYedek = JSON.parse(JSON.stringify({ bitti: S.bitti, imza: S.imza, etkin: S.etkin, ertele: S.ertele }));
  for (const id of H.motor.onsozSirasi) S.bitti[id] ??= { t: 1, ilce: 'dogubayazit', odul: 0 }; S.etkin = null; S.ertele = false; S.imza = {}; // sekiz söz önsözden sonra görünür
  const st = document.getElementById('reelsDefter') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'reelsDefter' }));
  st.textContent = `#hkDefter.reelsAcik{align-items:flex-start;padding:${Math.round(innerHeight * 0.128)}px 0 0}
    #hkDefter.reelsAcik .hkSayfa{zoom:${(2.55 * W).toFixed(4)};flex:none;box-sizing:border-box;width:376px;max-width:none;max-height:none;overflow:visible;padding:14px 18px;transform-origin:50% 40%}
    #hkDefter.reelsAcik h2{margin:0;font-size:31px;line-height:1.05} #hkDefter.reelsAcik .hkAcik{margin:0 0 8px;font-size:16px;line-height:1.25}
    #hkDefter.reelsAcik .hkSozler{grid-template-columns:1fr 1fr;gap:7px;margin:0} #hkDefter.reelsAcik .hkSozler li{box-sizing:border-box;min-height:0;height:96px;padding:7px 9px;font-size:15px;line-height:1.2}
    #hkDefter.reelsAcik .hkSozler li b{font-size:17px;line-height:1.2} #hkDefter.reelsAcik .hkSozler li .hkImzaAt{margin-top:1px;font-size:18px;line-height:1.2;width:max-content} #hkDefter.reelsAcik .hkSozler li .hkBurada{margin-top:3px;font-size:13px}
    #hkDefter.reelsAcik .hkKapat,#hkDefter.reelsAcik .hkEtkin,#hkDefter.reelsAcik .hkSozler~*{display:none}`; // sözlerin altındaki "Bu ilçede" listesi kareye girmez
  H.defter.ac(); document.getElementById('hkDefter').classList.add('reelsAcik');
});
const defterKare = (c, sn, sure) => c.s.evaluate(([sn, sure, BAS, ARA, SURE]) => { // sahte saatte CSS geçişi işlemez: imzanın yazılışı ve sayfanın hareketi kare kare verilir
  const H = window.__hikaye, S = H.motor.kayit(), P = document.getElementById('hkDefter'), sayfa = P.querySelector('.hkSayfa'), L = window.__sozler, yum = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  let yeni = false; L.forEach((id, i) => { if (sn >= BAS + i * ARA && !S.imza[id]) { S.imza[id] = true; yeni = true; } }); if (yeni) H.defter.ciz();
  P.querySelectorAll('.hkSozler li').forEach((li, i) => { const e = li.querySelector('.hkImzaAt'); if (e) e.style.clipPath = `inset(-30% ${((1 - yum((sn - BAS - i * ARA) / SURE)) * 104 - 4).toFixed(1)}% -30% -6%)`; });
  const g = 1 - (1 - Math.min(1, (sn + 0.06) / 0.36)) ** 3, u = sn / sure; sayfa.style.transform = `translateY(${((1 - g) * 70).toFixed(2)}px) rotate(${(-1.6 + 1.1 * u).toFixed(3)}deg) scale(${(0.955 + 0.05 * u).toFixed(4)})`; P.style.opacity = Math.min(1, 0.35 + g * 0.65).toFixed(3);
}, [sn, sure, IMZA_BAS, IMZA_ARA, IMZA_SURE]);

const r09 = async (c) => {
  const SURE = 4.8; await r08Kur(c); await c.s.evaluate((h) => window.__saat(h), R08_SAAT); await c.kare(6);
  await c.s.evaluate(async () => { window.__sozler = (await import('/hikaye-defter.js')).SOZLER.map((s) => s[0]); });
  await K(c, { sabit: true, dogrusal: true, bas: R08.son, son: [3.4, 1.15, 6.4], bak: R08.bakSon, fov: R08.fovSon }); // defterin arkasında aynı yer sürer
  await defterAc(c); await c.bekle(400); await defterKare(c, 0, SURE); await c.kare(2);
  try { return await c.kayit('r09', SURE, (f, u, sn) => defterKare(c, sn, SURE)); }
  finally { await c.s.evaluate(() => { const H = window.__hikaye, P = document.getElementById('hkDefter'); H.defter.kapat(); P.classList.remove('reelsAcik'); P.style.opacity = ''; P.querySelector('.hkSayfa').style.transform = ''; Object.assign(H.motor.kayit(), window.__defterYedek); H.motor.tazele(); }); }
};

// gölge denemesi: oyunun ayarı, oyuna önerilecek ayar (aynı harita, aynı yük), çekimin ayarı; sabah ve akşam
const r08x = async (c) => { await r08Kur(c); let n = 0; for (const h of [8.6, 18.2]) for (const g of [[2048, 0.6, -0.0004], [2048, 0.18, -0.00005], []]) { const y = await golge(c, ...g); await c.s.evaluate((h) => window.__saat(h), h); await c.kare(24); await c.foto(`${c.KOK}/ciktilar/reels6/kare/r08x-${++n}.jpg`); console.log(`r08x-${n} saat ${h}: ${y}`); } return 'r08x: 6 kare'; };
export const SAHNELER = { dogubayazit: { r08, r09, r08x } };
