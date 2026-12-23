// Harita (H): yakınlaştırılıp kaydırılabilen ilçe haritası. Yükselti gölgelemesi (kodla, yakınlaşınca görünen alan için yeniden ve
// keskin), vektör yollar (kasaba + ilçe; asfalt / stabilize / toprak), yakında binalar ve köy evleri, köyler, duraklar, benzinlik ve
// adlı yerler (OSM), araçlar ve oyuncu, yol tarifi rotası. Fare tekerleği / + − düğmeleri / sürükleme; telefonda iki parmak.
// Bir yere ya da listedeki öğeye tıklayınca kart: "Yol tarifi" (navigasyon.js) ve uygun yerlerde "Işınlan". Tek arama kutusu
// (köy, durak, adlı yer). Katman menüsü (kayıtlı). Ölçek çubuğu ve pusula. Adlar veriden; uydurma ad yok.
import { DOGU, ILCE_AD, ILCE_KAPI_DURAK, ilceListe, ilceYer } from './ilce.js';
import { DAG_NOKTALAR, AT_YERI } from './dag.js';
import { AGRIDAGI_DURAK } from './agridagi-gorev.js'; // agridagi: Küçük Ağrı zirvesi ve uçurum seyir yeri
import { BALON_ALANI } from './balon.js';
import { SANTIYE_MERKEZ } from './santiye.js';
import { DOGAL_NOKTALAR } from './dogal.js';
import { GALERI, TAKSI_DURAGI } from './galeri.js';
import { AV_BAYI } from './av-torba.js';
import { CAY_OCAGI } from './cay-ocagi.js';
import { NOKTALAR as TENDUREK_NOKTALAR } from './tendurek-yer.js';
import { tema, temaAdi, temaSec, temaDinle, yukRenk, yolRenk, yolGen, kentCiz, mahalleCiz, mahalleListesi, mahalleBul } from './harita-tema.js';

const HARITA_SINIR = ilceYer('sinir') ?? { x0: -39500, x1: 27000, z0: -30000, z1: 24600 }; // bütün ilçe (köyler ve güneyde Tendürek Dağı dahil)

export const HIZLI_DURAKLAR = ilceListe('hizliDuraklar') ?? [
  { id: 'carsi',         ad: 'Doğubayazıt Çarşısı',          x: -3950, z: -2880, yon: 0.9,  arac: true,  not: 'İlçe merkezi (~1.600 m)' },
  { id: 'balon',         ad: 'Balon Alanı',                  x: BALON_ALANI.x - 10, z: BALON_ALANI.z + 10, yon: 0.7, arac: true, not: 'Sıcak hava balonu kalkışı (~1.620 m)' },
  { id: 'saray',         ad: 'İshak Paşa Sarayı',            x: 56,    z: 58,    yon: -2.0, arac: true,  not: 'Doğu girişi önü (~1.935 m)' },
  { id: 'santiye',       ad: 'Şantiye (Kepçe / Dozer)',      x: SANTIYE_MERKEZ.x - 16, z: SANTIYE_MERKEZ.z + 12, yon: 0.7, arac: true, not: 'Ağrı Dağı eteği kazı alanı (~1.955 m)' },
  { id: 'eli',           ad: DAG_NOKTALAR.eli.ad,            x: DAG_NOKTALAR.eli.x,           z: DAG_NOKTALAR.eli.z,           yon: -0.38, arac: true,  not: DAG_NOKTALAR.eli.aciklama + ' · at çiftliği' },
  { id: 'kamp1',         ad: DAG_NOKTALAR.kamp1.ad,          x: DAG_NOKTALAR.kamp1.x,         z: DAG_NOKTALAR.kamp1.z,         yon: -0.38, arac: false, not: DAG_NOKTALAR.kamp1.aciklama },
  { id: 'kamp2',         ad: DAG_NOKTALAR.kamp2.ad,          x: DAG_NOKTALAR.kamp2.x,         z: DAG_NOKTALAR.kamp2.z,         yon: -0.38, arac: false, not: DAG_NOKTALAR.kamp2.aciklama },
  { id: 'zirveYakin',    ad: DAG_NOKTALAR.zirveYakin.ad,     x: DAG_NOKTALAR.zirveYakin.x,    z: DAG_NOKTALAR.zirveYakin.z,    yon: 2.75,  arac: false, not: DAG_NOKTALAR.zirveYakin.aciklama },
  { id: 'kucukAgriEtek', ad: DAG_NOKTALAR.kucukAgriEtek.ad,  x: DAG_NOKTALAR.kucukAgriEtek.x, z: DAG_NOKTALAR.kucukAgriEtek.z, yon: 0.65,  arac: true,  not: DAG_NOKTALAR.kucukAgriEtek.aciklama },
  { id: 'kucukAgriZirve', ...AGRIDAGI_DURAK.kucuk, not: 'İkinci koninin doruğu (3.896 m) · Büyük Ağrı manzarası' }, // agridagi
  { id: 'agriUcurum',    ...AGRIDAGI_DURAK.seyir, not: 'Büyük Ağrı\'nın kuzeydoğusundaki derin vadinin kenarı (~3.300 m)' }, // agridagi
  { id: 'nuh',           ad: "Durupınar (Nuh'un Gemisi)",    x: DOGAL_NOKTALAR.nuh.x + 68,     z: DOGAL_NOKTALAR.nuh.z - 22,     yon: -1.3,  arac: true,  not: 'Telçeker yakını gemi izi (~1.960 m)' },
  { id: 'meteor',        ad: 'Meteor Çukuru',                x: DOGAL_NOKTALAR.meteor.x - 32,  z: DOGAL_NOKTALAR.meteor.z + 6,   yon: 1.5,   arac: true,  not: 'Sarıçavuş / Gürbulak yakını (~1.670 m)' },
  { id: 'cayocagi',      ad: CAY_OCAGI.ad,                   x: CAY_OCAGI.durak.x,            z: CAY_OCAGI.durak.z,            yon: CAY_OCAGI.durak.yon, arac: true, not: 'Iğdır yolu, Ağrı Dağı manzaralı çay ocağı (~1.650 m)' },
  // av sahası (av-saha.js AV_SAHASI: Yiğityatağı dağında, sırta çıkan toprak yolun kenarındaki açıklık; "Ava çık" ile av kipine)
  { id: 'av',            ad: 'Av Sahası',                    x: 10735, z: 11290, yon: -1.6, arac: true, av: true, not: 'Yiğityatağı dağı (~2.150 m) · geyik, tavşan (tüfek), keklik (çifte)' },
  // Tendürek Dağı (tendurek-yer.js NOKTALAR); yükseklikler Copernicus verisinden, zirve MTA
  { id: 'tendurekGol',    ...TENDUREK_NOKTALAR.gol,    not: 'Küçük Tendürek kraterinin kenarı, toprak yolun sonu (~3.280 m)' },
  { id: 'tendurekKrater', ...TENDUREK_NOKTALAR.krater, not: 'Zirvedeki büyük kraterin kenarı (~3.460 m)' },
  { id: 'tendurekZirve',  ...TENDUREK_NOKTALAR.zirve,  not: 'Ağrı–Van il sınırındaki yanardağ (~3.530 m)' },
];

// OSM yer türleri → harita simgesi, kategori (katman) ve Türkçe tür adı
const YER_TUR = {
  'hizmet:fuel': ['⛽', 'benzin', 'Benzinlik'], 'hizmet:pharmacy': ['✚', 'yer', 'Eczane'], 'turizm:hotel': ['🛏', 'yer', 'Otel'], 'turizm:hostel': ['🛏', 'yer', 'Pansiyon'],
  'hizmet:place_of_worship': ['☪', 'yer', 'Cami'], 'hizmet:school': ['✎', 'yer', 'Okul'], 'hizmet:university': ['✎', 'yer', 'Yüksekokul'], 'hizmet:restaurant': ['🍴', 'yer', 'Lokanta'],
  'hizmet:cafe': ['☕', 'yer', 'Kafe'], 'hizmet:bus_station': ['🚌', 'yer', 'Otobüs / minibüs durağı'], 'hizmet:post_office': ['✉', 'yer', 'PTT'], 'hizmet:townhall': ['🏛', 'yer', 'Belediye'],
  'hizmet:courthouse': ['⚖', 'yer', 'Adliye'], 'hizmet:parking': ['P', 'yer', 'Otopark'], 'turizm:camp_site': ['⛺', 'yer', 'Kamp yeri'], 'turizm:caravan_site': ['⛺', 'yer', 'Karavan yeri'],
  'turizm:viewpoint': ['👁', 'yer', 'Seyir noktası'], 'turizm:attraction': ['★', 'yer', 'Gezi yeri'], 'tarihi:castle': ['♜', 'yer', 'Kale'], 'tarihi:tomb': ['◆', 'yer', 'Türbe'], 'tarihi:ruins': ['◆', 'yer', 'Kalıntı'],
};
const yerTur = (t) => YER_TUR[t] ?? (t?.startsWith('dukkan:') ? ['🛒', 'yer', 'Dükkân'] : t?.startsWith('bos:') ? ['🌳', 'yer', 'Park / alan'] : t?.startsWith('turizm:') ? ['★', 'yer', 'Gezi'] : t?.startsWith('hizmet:') ? ['•', 'yer', 'Hizmet'] : null);
const KATMAN_VARSAYILAN = { yollar: true, binalar: true, koyler: true, duraklar: true, tarla: true, isler: true, yerler: true, benzin: true, araclar: true };
const KATMAN_AD = { yollar: 'Yollar', binalar: 'Binalar', koyler: 'Köyler', duraklar: 'Duraklar', tarla: 'Tarla işleri', isler: 'İş yerleri', yerler: 'Dükkân, hizmet, gezi', benzin: 'Benzinlik', araclar: 'Araçlar' };
const TL = (v) => `${Math.round(v || 0).toLocaleString('tr-TR')} ₺`;
const MESAFE = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);
const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

// kabartma gölgeli yükselti resmi: (x0, z0) sol üst, mpp metre/piksel, W×H piksel. satirCb ile parça parça (zaman dilimi) işlenebilir
function kabartmaIs(zemin, x0, z0, mpp, W, H) {
  const T = tema(), RENK = [0, 0, 0];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), D = img.data;
  const adim = mpp > 40 ? 250 : mpp > 12 ? 100 : mpp > 4 ? 50 : 20; // eşyükselti aralığı
  const ust = new Float32Array(W + 2), orta = new Float32Array(W + 2), alt = new Float32Array(W + 2);
  const satirOku = (dz, hedef) => { const z = z0 + dz * mpp; for (let i = -1; i <= W; i++) hedef[i + 1] = zemin.y(x0 + i * mpp, z); };
  satirOku(-1, ust); satirOku(0, orta);
  let j = 0;
  return {
    c, bitti: false,
    calis(butce) { // butce ms
      const t0 = performance.now();
      while (j < H && performance.now() - t0 < butce) {
        satirOku(j + 1, alt);
        for (let i = 0; i < W; i++) {
          const h = orta[i + 1], hx = (orta[i + 2] - orta[i]) / (2 * mpp), hz = (alt[i + 1] - ust[i + 1]) / (2 * mpp);
          const nL = Math.hypot(hx, 1, hz) || 1, isik = Math.max(0.45, Math.min(1.22, 0.55 + ((0.55 * hx + 0.72 + 0.42 * hz) / nL) * 0.72));
          const [r, gg, b] = yukRenk(h, T, RENK), iz = Math.abs((h % adim) / adim - 0.5) > 0.47 ? (T.koyu ? 1.16 : 0.94) : 1.0, k = (j * W + i) * 4;
          D[k] = Math.min(255, r * isik * iz); D[k + 1] = Math.min(255, gg * isik * iz); D[k + 2] = Math.min(255, b * isik * iz); D[k + 3] = 255;
        }
        ust.set(orta); orta.set(alt); j++;
      }
      if (j >= H) { g.putImageData(img, 0, 0); this.bitti = true; }
      return this.bitti;
    },
  };
}

const MOB = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || new URLSearchParams(location.search).has('mobil');

export function haritaSistemiKur(ctx, { isinlan, yerler = [], sehir = null } = {}) {
  const kok = document.getElementById('haritaModal'); if (!DOGU) kok?.querySelector('#haritaNot')?.remove(); // dipnot Ağrı Dağı kamplarını anlatır
  if (!kok) return { acikMi: () => false, acKapa: () => {}, kapat: () => {}, ac: () => {} };
  const cv = document.getElementById('buyukHarita');
  const listeEl = document.getElementById('haritaListe');
  const kipSecEl = document.getElementById('haritaKip');
  const kapatBtn = document.getElementById('haritaKapat');
  const sagEl = document.getElementById('haritaSag');

  // ---- düzen: harita kutusu büyük, tuval kendi kutusunu doldurur; üstünde düğmeler ----
  const stil = document.createElement('style');
  stil.textContent = `
  #haritaKutu{max-width:min(1240px,97vw);width:100%;height:min(880px,92vh);display:flex;flex-direction:column}
  #haritaGovde{flex:1 1 auto;min-height:0;align-items:stretch}
  #haritaCerceve{position:relative;flex:1 1 auto;min-width:0;min-height:0;border-radius:6px;overflow:hidden;border:1px solid var(--bd)}
  #buyukHarita{display:block;width:100%!important;height:100%!important;max-width:none!important;border:0!important;border-radius:0!important;cursor:grab;touch-action:none;flex:none!important}
  #buyukHarita.surukle{cursor:grabbing}
  #haritaSag{flex:0 0 290px;display:flex;flex-direction:column;min-height:0;gap:6px}
  #haritaListe{flex:1 1 auto;max-height:none!important;min-height:0}
  #haritaAra{background:#2c2620;color:var(--fg);border:1px solid var(--bd);border-radius:5px;padding:7px 9px;font:13px system-ui,sans-serif;width:100%;box-sizing:border-box}
  .hrDugmeler{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:2}
  .hrDugmeler button,.hrKatmanBtn{width:36px;height:36px;border-radius:7px;border:1px solid rgba(0,0,0,0.35);background:rgba(255,252,244,0.94);color:#2b211a;font:700 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.25);padding:0}
  .hrKatman{position:absolute;right:54px;top:10px;background:rgba(255,252,244,0.97);color:#2b211a;border-radius:8px;padding:8px 10px;font:600 12.5px system-ui,sans-serif;display:none;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,0.3)}
  .hrKatman label{display:flex;gap:7px;align-items:center;padding:4px 0;cursor:pointer;white-space:nowrap}
  #haritaSecim{display:none;flex-direction:column;gap:6px;padding:8px 10px;background:rgba(255,255,255,0.07);border:1px solid rgba(226,183,74,0.55);border-radius:6px;font:12.5px system-ui,sans-serif}
  #haritaSecim b{color:#ffe7a8;font-size:14px} #haritaSecim small{color:var(--mut)}
  #haritaSecim .hrEylem{display:flex;gap:6px;flex-wrap:wrap}
  #haritaSecim .hrEylem button{flex:1;min-height:34px;border-radius:5px;border:1px solid rgba(226,183,74,0.6);background:#2c2620;color:#ffe7a8;font:700 12.5px system-ui;cursor:pointer}
  #haritaSecim .hrEylem button.ana{background:#1f4f6b;border-color:#32c5ff;color:#eaf8ff}
  #haritaNav{display:none;align-items:center;gap:8px;padding:6px 9px;background:rgba(31,79,107,0.55);border:1px solid #32c5ff;border-radius:6px;font:600 12px system-ui,sans-serif;color:#eaf8ff}
  #haritaNav button{margin-left:auto;background:transparent;color:#9fe3ff;border:1px solid rgba(159,227,255,0.6);border-radius:5px;padding:3px 9px;cursor:pointer;font:600 12px system-ui}
  .hrBaslik{margin:6px 0 2px;font:700 12px system-ui,sans-serif;color:#ffe7a8}
  /* yeni görünüş: koyu lacivert cam, yuvarlak kart ve düğmeler; harita alanı en önde */
  #haritaModal{background:rgba(8,14,22,0.62)!important;backdrop-filter:blur(5px)}
  #haritaKutu{background:linear-gradient(180deg,#16212e,#0f1822)!important;border:1px solid rgba(255,255,255,0.14)!important;border-radius:18px!important;padding:14px!important;box-shadow:0 24px 70px rgba(0,0,0,0.55)}
  #haritaBaslik b{color:#fff!important;font:700 21px var(--yaziDar)!important;letter-spacing:.02em}
  #haritaCerceve{border:0;border-radius:14px;box-shadow:0 0 0 1px rgba(255,255,255,0.12)}
  #haritaKip,#haritaKapat{background:rgba(255,255,255,0.08)!important;border:1px solid rgba(255,255,255,0.16)!important;border-radius:10px!important;padding:7px 12px!important;color:#fff!important}
  #haritaKip option{background:#16212e;color:#fff}
  #haritaAra{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:10px 13px;color:#fff}
  #haritaAra:focus{outline:2px solid #39a7ff;outline-offset:0}
  #haritaListe .durakBtn{background:rgba(255,255,255,0.055);border:1px solid transparent;border-radius:11px;padding:8px 11px}
  #haritaListe .durakBtn:hover{background:rgba(57,167,255,0.2);border-color:#39a7ff}
  #haritaListe .durakBtn b{color:#fff;font-size:13px} #haritaListe .durakBtn small{color:#a9bccd;font-size:11px}
  .hrBaslik{color:#7fd0ff;letter-spacing:.06em;text-transform:uppercase;font-size:11px}
  .hrDugmeler button{width:40px;height:40px;border-radius:12px;border:0;background:#fff;color:#1b2733;box-shadow:0 3px 12px rgba(0,0,0,0.28)}
  .hrDugmeler button:hover{background:#e6f3ff}
  .hrGece .hrDugmeler button{background:#22313f;color:#eaf4ff} .hrGece .hrDugmeler button:hover{background:#2f4457}
  .hrKatman{right:58px;border-radius:14px;padding:10px 14px}
  #haritaSecim{background:rgba(57,167,255,0.14);border:1px solid rgba(57,167,255,0.6);border-radius:14px;padding:11px 13px}
  #haritaSecim b{color:#fff;font-size:15px}
  #haritaSecim .hrEylem button{border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff}
  #haritaSecim .hrEylem button.ana{background:#1487f0;border-color:#1487f0;color:#fff}
  #haritaListe .durakBtn{flex:0 0 auto;height:auto}
  html.dok-acik .hrDugmeler{display:grid;grid-template-columns:1fr 1fr;gap:7px}
  html.dok-acik .hrKatman{right:112px}
  html.dok-acik #haritaKutu{max-width:none;height:100%}
  html.dok-acik #haritaSag{flex:0 0 min(250px,40vw)}
  html.dok-acik .hrDugmeler button,html.dok-acik .hrKatmanBtn{width:44px;height:44px;font-size:21px}
  html.dok-acik #haritaSecim .hrEylem button{min-height:44px}
  html.dok-acik #haritaAra{min-height:40px}`;
  document.head.appendChild(stil);
  const cerceve = document.createElement('div'); cerceve.id = 'haritaCerceve';
  cv.parentElement.insertBefore(cerceve, cv); cerceve.appendChild(cv);
  const dugmeler = document.createElement('div'); dugmeler.className = 'hrDugmeler';
  dugmeler.innerHTML = '<button type="button" data-h="arti" title="Yakınlaştır">+</button><button type="button" data-h="eksi" title="Uzaklaştır">−</button><button type="button" data-h="ben" title="Konumuma git">⌖</button><button type="button" data-h="hepsi" title="Bütün ilçe">⤢</button><button type="button" data-h="katman" title="Katmanlar">≡</button><button type="button" data-h="tema" title="Gündüz / gece teması">☾</button>';
  cerceve.appendChild(dugmeler);
  const katmanEl = document.createElement('div'); katmanEl.className = 'hrKatman'; cerceve.appendChild(katmanEl);
  let katman = { ...KATMAN_VARSAYILAN };
  try { Object.assign(katman, JSON.parse(localStorage.getItem('agrida_harita_katman') ?? '{}')); } catch {}
  katmanEl.innerHTML = Object.keys(KATMAN_VARSAYILAN).map((k) => `<label><input type="checkbox" data-k="${k}" ${katman[k] ? 'checked' : ''}> ${KATMAN_AD[k]}</label>`).join('');
  katmanEl.addEventListener('change', (e) => { const k = e.target.dataset.k; if (!k) return; katman[k] = e.target.checked; try { localStorage.setItem('agrida_harita_katman', JSON.stringify(katman)); } catch {} ciz(); });

  // sağ sütun: arama, yol tarifi durumu, seçim kartı, liste
  const ara = document.createElement('input'); ara.id = 'haritaAra'; ara.type = 'search'; ara.placeholder = 'Ara: köy, durak, tarla, benzinlik, eczane, otel…';
  ara.addEventListener('keydown', (e) => e.stopPropagation());
  const navEl = document.createElement('div'); navEl.id = 'haritaNav';
  const secimEl = document.createElement('div'); secimEl.id = 'haritaSecim';
  sagEl.insertBefore(ara, listeEl); sagEl.insertBefore(navEl, listeEl); sagEl.insertBefore(secimEl, listeEl);

  let acik = false, seciliYontem = 'otomatik', secili = null;
  kipSecEl?.addEventListener('change', () => { seciliYontem = kipSecEl.value; });
  kapatBtn?.addEventListener('click', kapat);
  kok.addEventListener('click', (e) => { if (e.target === kok) kapat(); });

  // ---- görünüm: merkez (cx, cz), metre/piksel (CSS pikseli) ----
  let Wc = 640, Hc = 440, dpr = 1, cx = (HARITA_SINIR.x0 + HARITA_SINIR.x1) / 2, cz = (HARITA_SINIR.z0 + HARITA_SINIR.z1) / 2, mpp = 100;
  const mppTum = () => Math.max((HARITA_SINIR.x1 - HARITA_SINIR.x0) / Wc, (HARITA_SINIR.z1 - HARITA_SINIR.z0) / Hc);
  const MPP_EN_AZ = 0.35;
  const cevir = (x, z) => [(x - cx) / mpp + Wc / 2, (z - cz) / mpp + Hc / 2];
  const geri = (px, py) => [cx + (px - Wc / 2) * mpp, cz + (py - Hc / 2) * mpp];
  const sinirla = () => { mpp = Math.max(MPP_EN_AZ, Math.min(mppTum() * 1.15, mpp)); cx = Math.max(HARITA_SINIR.x0, Math.min(HARITA_SINIR.x1, cx)); cz = Math.max(HARITA_SINIR.z0, Math.min(HARITA_SINIR.z1, cz)); };
  const yakinlas = (oran, px = Wc / 2, py = Hc / 2) => { const [wx, wz] = geri(px, py); mpp /= oran; sinirla(); const [nx, nz] = cevir(wx, wz); cx += (nx - px) * mpp; cz += (nz - py) * mpp; sinirla(); ciz(); ayrintiIste(); };
  const temaDugme = dugmeler.querySelector('[data-h="tema"]'), temaYaz = () => { temaDugme.textContent = tema().koyu ? '☀' : '☾'; kok.classList.toggle('hrGece', tema().koyu); }; temaYaz();
  temaDinle(() => { temaYaz(); taban = tabanIs = ayrinti = ayrintiIs = null; if (acik) { ciz(); ayrintiIste(); } });
  let boyutGecerli = false; // pencere boyutu değişmedikçe yeniden ölçülmez; tuval boyutu değişmedikçe atanmaz (atama belleği sıfırlar, telefonda pahalı)
  function boyutla() {
    if (boyutGecerli) return;
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2);
    Wc = Math.max(200, r.width); Hc = Math.max(160, r.height);
    const w = Math.round(Wc * dpr), h = Math.round(Hc * dpr);
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    boyutGecerli = true;
  }

  // ---- yükselti zemini: bütün ilçe bir kez; yakınlaşınca görünen alan için keskin parça (zaman dilimli) ----
  let taban = null, tabanIs = null, ayrinti = null, ayrintiIs = null, ayrintiZaman = 0, isRaf = 0;
  // bütün ilçe resmi: parça parça (oyun açıldıktan ~8 sn sonra boşta arka planda; harita daha önce açılırsa açıkken sürer)
  function tabanIlerle(butce) {
    if (taban) return true;
    if (!tabanIs) { const W = MOB ? 640 : 1000, H = Math.round((W * (HARITA_SINIR.z1 - HARITA_SINIR.z0)) / (HARITA_SINIR.x1 - HARITA_SINIR.x0)), m = (HARITA_SINIR.x1 - HARITA_SINIR.x0) / W; tabanIs = Object.assign(kabartmaIs(ctx.zemin, HARITA_SINIR.x0, HARITA_SINIR.z0, m, W, H), { mpp: m }); }
    if (tabanIs.calis(butce)) { taban = { c: tabanIs.c, x0: HARITA_SINIR.x0, z0: HARITA_SINIR.z0, mpp: tabanIs.mpp }; tabanIs = null; if (acik) ciz(); return true; }
    return false;
  }
  const bosta = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(() => f({ timeRemaining: () => 6 }), 60));
  let isindi = false;
  const isin = () => { // ilk açılışta pahalı olanlar: yol kutuları ve simge yazı tipi (emoji ilk çizimi yavaş)
    if (isindi || acik) return; isindi = true;
    yollariHazirla();
    const g = document.createElement('canvas').getContext('2d'); g.font = '13px system-ui, "Segoe UI Emoji", sans-serif';
    for (const t of ['⛽', '✚', '🛏', '☪', '✎', '🍴', '☕', '🚌', '✉', '🏛', '⚖', '⛺', '👁', '★', '♜', '◆', '🛒', '🌳', '🚐', '🚗', '🚕', '🚙', '🐎', 'K']) g.fillText(t, 4, 14);
    g.font = '600 11px Barlow SC, system-ui, sans-serif'; g.fillText('Doğubayazıt', 4, 14); g.font = '700 13px Barlow SC, system-ui, sans-serif'; g.fillText('Ağrı', 4, 14);
  };
  const arkaplan = (d) => { if (taban || acik) { if (taban) bosta(isin); return; } tabanIlerle(Math.min(MOB ? 5 : 8, Math.max(2, d?.timeRemaining?.() ?? 5))); bosta(taban ? isin : arkaplan); };
  setTimeout(() => bosta(arkaplan), 8000);
  function ayrintiIste() { ayrintiZaman = performance.now() + 220; if (!isRaf) isRaf = requestAnimationFrame(isDongu); }
  function isDongu() {
    isRaf = 0; if (!acik) return;
    if (!taban) { tabanIlerle(MOB ? 12 : 16); if (!taban) { ciz(); isRaf = requestAnimationFrame(isDongu); return; } }
    const t = performance.now();
    if (t < ayrintiZaman) { isRaf = requestAnimationFrame(isDongu); return; }
    if (!ayrintiIs) {
      if (mpp > taban.mpp * 0.7) { ayrinti = null; return; } // uzakta: bütün ilçe resmi yeter
      const olcek = MOB ? 1 : Math.min(1.5, dpr), W = Math.ceil(Wc * olcek), H = Math.ceil(Hc * olcek), m = mpp / olcek, [x0, z0] = geri(0, 0);
      ayrintiIs = Object.assign(kabartmaIs(ctx.zemin, x0, z0, m, W, H), { x0, z0, mpp: m });
    }
    if (ayrintiIs.calis(MOB ? 10 : 14)) { ayrinti = { c: ayrintiIs.c, x0: ayrintiIs.x0, z0: ayrintiIs.z0, mpp: ayrintiIs.mpp }; ayrintiIs = null; ciz(); return; }
    isRaf = requestAnimationFrame(isDongu);
  }

  // ---- vektör veriler: yollar (yol ağından), binalar (kasaba + köy) için kaba ızgara dizini ----
  let yolSurum = -1, yolKutular = [];
  const yollariHazirla = () => {
    const A = ctx.yolAgi; if (!A || A.surum === yolSurum) return;
    yolSurum = A.surum;
    yolKutular = A.yollar.map((y) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of y.n) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { y, x0, z0, x1, z1, onem: y.kasaba ? (y.tur === 'ana' ? 3 : y.tur === 'ara' ? 2 : 1) : y.tur === 'ana' ? 4 : y.tur === 'ara' ? 3 : y.yuzey === 'asfalt' ? 2 : 1 }; });
    yolKutular.sort((a, b) => a.onem - b.onem);
  };
  const BH = 400; let binaDizin = null, binaKoySay = -1;
  const binalariHazirla = () => {
    const koyN = ctx.koyler?.koyler?.length ?? 0; if (binaDizin && binaKoySay === koyN) return;
    binaKoySay = koyN; binaDizin = new Map();
    const ekle = (p) => { const [x, z] = p[0]; const k = Math.floor(x / BH) + ',' + Math.floor(z / BH); let L = binaDizin.get(k); if (!L) binaDizin.set(k, (L = [])); L.push(p); };
    for (const b of sehir?.binalar ?? []) { const p = []; for (let i = 0; i < b.p.length; i += 2) p.push([b.p[i], b.p[i + 1]]); if (p.length > 2) ekle(p); }
    for (const k of ctx.koyler?.koyler ?? []) for (const b of k.binalar) ekle(b.p);
  };
  const adliYerler = yerler.filter((y) => y.ad && yerTur(y.tur)).map((y) => ({ ...y, s: yerTur(y.tur) }));
  const benzinlikler = yerler.filter((y) => y.tur === 'hizmet:fuel').map((y) => ({ ...y, ad: y.ad || 'Benzinlik', s: YER_TUR['hizmet:fuel'] }));

  // ---- öğeler: duraklar, köyler, yerler ----
  const soforDuragi = () => { const p = ctx.sofor?.durak?.(); return p ? { id: 'sofor', ad: 'Köy minibüs durağı', not: 'Köy şoförlüğü: minibüse bin, durakta dur, sefer seç (1/2/3)', arac: true, sofor: true, ...p } : null; };
  // oto galeri ve taksi durağı (galeri.js): ışınlanma ve yol tarifi tesisin önündeki en yakın yol noktasına
  let tesisler = null;
  const AV_BAYI_D = { x: AV_BAYI.x, z: AV_BAYI.z, yon: Math.atan2(AV_BAYI.ez, -AV_BAYI.ex) }; // av bayii (av-bayii.js): cepheye dik
  const tesisDuraklari = () => tesisler ??= [['galeri', 'Oto Galeri', GALERI, 'Araç satın alma · kasaba'], ['taksi', 'Taksi Durağı', TAKSI_DURAGI, 'Çarşı yakını · taksicilik'], ['avbayi', 'Av Bayii', AV_BAYI_D, 'Avını sat (geyik, domuz, tilki, tavşan, keklik) · fişek al']].filter((t) => DOGU || t[0] !== 'avbayi').map(([id, ad, P, not]) => {
    const yol = ctx.yolAgi?.enYakinYol(P.x, P.z, 80);
    return { id, ad, not, arac: true, tesis: true, x: yol ? yol.x : P.x + Math.sin(P.yon) * 12, z: yol ? yol.z : P.z + Math.cos(P.yon) * 12, yon: P.yon + Math.PI / 2 };
  });
  const tumDuraklar = () => [...tesisDuraklari(), ...HIZLI_DURAKLAR, ...ILCE_KAPI_DURAK];
  const duraklar = () => { const sd = soforDuragi(); return sd ? [sd, ...tumDuraklar()] : tumDuraklar(); };
  const koyDuragi = (k) => ({ id: 'koy:' + k.id, ad: k.ad, koy: true, arac: true, ...k.durak() });

  const araziVar = () => !!ctx.arazi && (!ctx.ekonomi || ctx.ekonomi.sahipMi('kesif')); // 4x4 satın alınmadıysa yolculuk 4x4 ile yapılamaz
  function git(durak) { // ışınlanma (şimdiki gibi): köy, durak, minibüs durağı
    if (durak.sofor && ctx.sofor) {
      if (ctx.ekonomi?.isBildir('yolcu') === false) isinlan(durak, 'yaya'); // minibüs satın alınmadan binilmez: durağa yürüyerek git (fiyat bildirilir)
      else ctx.sofor.minibuseBin();
      kapat(); return;
    }
    if (durak.av) { kapat(); isinlan(durak, 'av'); return; } // av sahası: tüfekle, yürüyerek
    let kip;
    if (!durak.arac || seciliYontem === 'yaya') kip = 'yaya';
    else if (seciliYontem === 'arazi') kip = araziVar() ? 'arazi' : 'arac';
    else if (seciliYontem === 'arac') kip = 'arac';
    else if (durak.koy) kip = araziVar() ? 'arazi' : 'arac';
    else kip = ctx.kip.aktifAd === 'arac' || ctx.kip.aktifAd === 'arazi' ? (ctx.kip.aktifAd === 'arazi' && araziVar() ? 'arazi' : 'arac') : 'yaya';
    isinlan(durak, kip);
    kapat();
  }
  // seçim: { tur: 'durak'|'koy'|'yer'|'nokta', ad, alt, x, z, isinla?: () => void, hedef: {x,z} }
  function sec(s, merkezle = false) {
    secili = s;
    if (!s) { secimEl.style.display = 'none'; ciz(); return; }
    const k = ctx.kip.konum(), kus = Math.hypot(s.x - k.x, s.z - k.z);
    secimEl.innerHTML = `<b>${s.ad}</b><small>${s.alt ?? ''}${s.alt ? ' · ' : ''}kuş uçuşu ${MESAFE(kus)}</small><div class="hrEylem"></div>`;
    const e = secimEl.querySelector('.hrEylem');
    const btn = (yazi, f, ana = false) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = yazi; if (ana) b.className = 'ana'; b.addEventListener('click', f); e.appendChild(b); };
    btn('Yol tarifi', () => yolTarifi(s), true);
    if (s.isinla) btn(s.av ? '🎯 Ava çık' : 'Işınlan', s.isinla, !!s.av);
    btn('✕', () => sec(null));
    secimEl.style.display = 'flex';
    if (merkezle) { cx = s.x; cz = s.z; if (mpp > (s.tur === 'tarla' ? 4 : 40)) mpp = s.tur === 'koy' ? 6 : s.tur === 'yer' ? 2.5 : s.tur === 'tarla' ? 2.2 : 12; sinirla(); ayrintiIste(); }
    ciz();
  }
  function yolTarifi(s) {
    if (!ctx.nav) return;
    const h = s.hedef ?? { x: s.x, z: s.z };
    ctx.nav.hedefAyarla({ x: h.x, z: h.z, ad: s.ad });
    kapat();
  }
  const durakSecim = (d) => ({ tur: 'durak', ad: d.ad, alt: d.not, x: d.x, z: d.z, av: !!d.av, isinla: () => git(d) });
  const isSecim = (n) => { // iş noktası: ücret ve gereken araç özeti; ışınlan → tahtanın önüne yaya
    const y = n.yon ?? 0, ox = n.x + Math.sin(y) * 3.6, oz = n.z + Math.cos(y) * 3.6;
    const alt = ctx.isNoktalari.satirlar(n).map((s) => `${s.ikon} ${s.ad}${s.acik ? '' : s.yakinda ? ' (yakında)' : ' 🔒'}`).join(' · ');
    return { tur: 'is', ad: `📋 ${n.ad}`, alt, x: n.x, z: n.z, hedef: { x: ox, z: oz }, isinla: () => git({ id: 'is:' + n.id, ad: n.ad, x: ox, z: oz, yon: y + Math.PI }) };
  };
  const koySecim = (k) => { const dur = k.durak(); return { tur: 'koy', ad: k.ad, alt: `${k.tur === 'village' ? 'Köy' : 'Mezra'} · ${k.bina} yapı`, x: k.x, z: k.z, hedef: { x: dur.x, z: dur.z }, isinla: () => git(koyDuragi(k)) }; };
  const yerSecim = (y) => ({ tur: 'yer', ad: y.ad, alt: y.s[2], x: y.x, z: y.z });
  // tarla işleri (Gemini'nin tarla modülü: ctx.tarla.isler() → yüklü köylerdeki işler)
  const tarlaIsleri = () => { try { return ctx.tarla?.isler?.() ?? []; } catch { return []; } };
  const TARLA_DURUM = { aniz: 'anız (sürülecek)', surulmus: 'sürülmüş (ekilecek)', ekili: 'ekili', olgun: 'olgun (hasat)', bos: '' };
  const tarlaAlt = (t) => `${t.koyAd ?? ''}${t.koyAd ? ' · ' : ''}${t.donum ?? '?'} dönüm · ödül ${TL(t.odul)}${t.aktif ? ' · şu an yapılıyor' : t.durum && TARLA_DURUM[t.durum] !== '' ? ' · ' + (TARLA_DURUM[t.durum] ?? t.durum) : ''}`;
  const tarlaSecim = (t) => ({ tur: 'tarla', ad: `🌾 ${t.ad ?? 'Tarla'}`, alt: tarlaAlt(t), x: t.x, z: t.z });

  // ---- liste: arama sonuçları ya da varsayılan (duraklar + köyler). Tek seferde HTML, tek tıklama dinleyicisi; değişmediyse kurulmaz ----
  let listeAnahtar = '', listeEylem = [];
  const kac = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function listeKur() {
    const q = kucuk(ara.value.trim()), K = ctx.koyler, sd = soforDuragi();
    const tl = tarlaIsleri(), anahtar = q + '|' + (K?.liste.length ?? 0) + '|' + (sd ? 1 : 0) + '|' + tl.map((t) => t.id + (t.aktif ? '*' : '') + (t.durum ?? '')).join(',');
    if (anahtar === listeAnahtar) return;
    listeAnahtar = anahtar; listeEylem = [];
    const h = [];
    const ekle = (baslik, alt, f, vurgu = false) => { h.push(`<button type="button" class="durakBtn" data-i="${listeEylem.length}"${vurgu ? ' style="border-color:#e2b74a"' : ''}><b>${kac(baslik)}</b><small>${kac(alt)}</small></button>`); listeEylem.push(f); };
    const bas = (y) => h.push(`<div class="hrBaslik">${kac(y)}</div>`);
    const uy = (ad) => !q || kucuk(ad).includes(q);
    if (sd && uy(sd.ad)) ekle(`🚐 ${sd.ad}`, sd.not, () => sec(durakSecim(sd), true), true);
    const dl = tumDuraklar().filter((d) => uy(d.ad) || uy(d.not));
    const avD = dl.find((d) => d.av);
    if (avD) ekle(`🎯 Ava çık · ${avD.ad}`, avD.not, () => sec(durakSecim(avD), true), true);
    if (dl.length) { bas('Duraklar'); for (const d of dl) if (!d.av) ekle(d.ad, `${d.not} · ${d.arac ? 'Araç / Yaya' : 'Yaya'}`, () => sec(durakSecim(d), true)); }
    const tq = tl.filter((t) => !q || uy(t.ad) || uy(t.koyAd) || uy('tarla'));
    if (tq.length) { bas(`Tarla işleri (${tq.length})`); for (const t of tq.slice(0, 40)) ekle(`🌾 ${t.ad ?? 'Tarla'}`, tarlaAlt(t), () => sec(tarlaSecim(t), true)); }
    if (K) { const kl = K.liste.filter((k) => uy(k.ad)); if (kl.length) { bas(`Köyler (${kl.length})`); for (const k of kl.slice(0, q ? 60 : 200)) ekle(k.ad, `${k.tur === 'village' ? 'Köy' : 'Mezra'} · ${k.bina} yapı`, () => sec(koySecim(k), true)); } }
    if (q) {
      const yl = [...benzinlikler.filter((y) => uy(y.ad) || uy('benzinlik') || uy('akaryakıt')), ...adliYerler.filter((y) => uy(y.ad) || uy(y.s[2]))];
      const gor = new Set(); const tek = yl.filter((y) => !gor.has(y.id) && gor.add(y.id));
      if (tek.length) { bas(`Yerler (${tek.length})`); for (const y of tek.slice(0, 60)) ekle(`${y.s[0]} ${y.ad}`, y.s[2], () => sec(yerSecim(y), true)); }
      if (!listeEylem.length) bas('Sonuç yok');
    }
    listeEl.innerHTML = h.join('');
  }
  listeEl.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) listeEylem[+b.dataset.i]?.(); });
  ara.addEventListener('input', listeKur);

  // mahalle adları (ortasında, büyük harf) ve yol boyunca cadde / sokak adları
  function adlariYaz(g, T, kutular, mpp) {
    const cakisir = (k) => kutular.some((b) => !(k[2] < b[0] || k[0] > b[2] || k[3] < b[1] || k[1] > b[3]));
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = T.hale;
    if (mpp > 0.9 && mpp < 22) for (const m of mahalleListesi(sehir)) {
      const [px, py] = cevir(m.x, m.z), boy = mpp < 6 ? 19 : mpp < 12 ? 15 : 11.5; if (px < -80 || py < -20 || px > Wc + 80 || py > Hc + 20) continue;
      g.font = `700 ${boy}px "Barlow SC", system-ui, sans-serif`; const ad = m.ad.toLocaleUpperCase('tr-TR'), w = g.measureText(ad).width / 2, k = [px - w, py - boy * 0.6, px + w, py + boy * 0.6];
      if (cakisir(k)) continue; kutular.push(k); g.lineWidth = 4.5; g.strokeText(ad, px, py); g.fillStyle = T.mahalle; g.fillText(ad, px, py);
    }
    if (katman.yollar && mpp < 3.2) {
      yollariHazirla(); const gorulen = new Map();
      for (let q = yolKutular.length - 1; q >= 0; q--) {
        const y = yolKutular[q].y; if (!y.ad) continue;
        const boy = y.tur === 'ana' ? 13 : 11.5; g.font = `600 ${boy}px "Barlow SC", system-ui, sans-serif`; const w = g.measureText(y.ad).width;
        const P = y.n.map(([x, z]) => cevir(x, z)); let s = 0, hedef = w / 2 + 14;
        for (let i = 1; i < P.length; i++) {
          const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay) || 1;
          while (hedef <= s + L) {
            const t = (hedef - s) / L, px = ax + (bx - ax) * t, py = ay + (by - ay) * t; hedef += Math.max(260, w * 2.4);
            if (px < 0 || py < 0 || px > Wc || py > Hc) continue;
            const onc = gorulen.get(y.ad); if (onc?.some(([a, b]) => Math.hypot(a - px, b - py) < 200)) continue; // gidiş ve geliş kolu ayrı çizgi: ad iki kez yazılmaz
            let aci = Math.atan2(by - ay, bx - ax); if (aci > Math.PI / 2) aci -= Math.PI; else if (aci < -Math.PI / 2) aci += Math.PI;
            const yx = Math.abs(Math.cos(aci)) * w / 2 + 5, yy = Math.abs(Math.sin(aci)) * w / 2 + 7, k = [px - yx, py - yy, px + yx, py + yy];
            if (cakisir(k)) continue; kutular.push(k); if (onc) onc.push([px, py]); else gorulen.set(y.ad, [[px, py]]);
            g.save(); g.translate(px, py); g.rotate(aci); g.lineWidth = 3.6; g.strokeText(y.ad, 0, 0); g.fillStyle = T.cadde; g.fillText(y.ad, 0, 0); g.restore();
          }
          s += L;
        }
      }
    }
    g.restore();
  }

  // agridagi: kesikli tırmanış çizgileri. Patikalar harita ilk çizilince okunur; dosya gelene kadar (ya da yoksa) eskisi gibi Eli → kamplar → zirve düz çizgi
  let dagPatika = null;
  function dagPatikaCiz(g) {
    if (!dagPatika) {
      dagPatika = [[DAG_NOKTALAR.eli, DAG_NOKTALAR.kamp1, DAG_NOKTALAR.kamp2, DAG_NOKTALAR.zirve].map((p) => [p.x, p.z])];
      fetch(new URL('./veri/agridagi-yol.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((j) => { const L = (j?.patikalar ?? []).map((p) => p.n).filter((n) => n?.length > 1); const s = j?.duraklar?.ucurumSeyir, u = HIZLI_DURAKLAR.find((d) => d.id === 'agriUcurum'); if (s && u) Object.assign(u, { x: s.x, z: s.z, yon: s.yon }); if (L.length) { dagPatika = L; ciz(); } }).catch(() => {});
    }
    for (const n of dagPatika) { let ox = 0, oy = 0; n.forEach(([x, z], i) => { const [px, py] = cevir(x, z); if (!i) g.moveTo(px, py); else if (i < n.length - 1 && Math.abs(px - ox) + Math.abs(py - oy) < 3) return; else g.lineTo(px, py); ox = px; oy = py; }); } // 3 pikselden sık köşe atlanır
  }
  // agridagi: seçilen yer dağ adının üstündeyse adı bir satır aşağı yazılır
  const dagAdiPay = (s) => { if (!DOGU) return 0; const [sx, sy] = cevir(s.x, s.z); return [DAG_NOKTALAR.zirve, DAG_NOKTALAR.kucukAgriZirve].some((n) => { const [px, py] = cevir(n.x, n.z); return sx > px - 170 && sx < px + 130 && Math.abs(sy - py) < 15; }) ? 17 : 0; };

  // ---- çizim ----
  function ciz() {
    if (!acik) return;
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const T = tema();
    g.fillStyle = T.bos; g.fillRect(0, 0, Wc, Hc);
    g.imageSmoothingEnabled = true;
    // yükselti: bütün ilçe + varsa keskin görünen alan
    for (const r of [taban, ayrinti]) {
      if (!r) continue;
      const [px, py] = cevir(r.x0, r.z0), s = r.mpp / mpp;
      g.drawImage(r.c, px, py, r.c.width * s, r.c.height * s);
    }
    const [vx0, vz0] = geri(0, 0), [vx1, vz1] = geri(Wc, Hc), pay = 50 * mpp;
    const gorunur = (x0, z0, x1, z1) => !(x1 < vx0 - pay || x0 > vx1 + pay || z1 < vz0 - pay || z0 > vz1 + pay);
    if (sehir && mpp < 45) { kentCiz(g, cevir, mpp, sehir, T); if (mpp < 22) mahalleCiz(g, cevir, sehir, T); }
    if (sehir && mpp < 12) { g.strokeStyle = T.su; g.lineCap = g.lineJoin = 'round'; for (const d of sehir.dereler) { g.lineWidth = Math.max(1.4, d.g / mpp); g.beginPath(); for (let i = 0; i < d.p.length; i += 2) { const [px, py] = cevir(d.p[i], d.p[i + 1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }
    // binalar (yakında)
    if (katman.binalar && mpp < 4.5) {
      binalariHazirla();
      g.fillStyle = T.bina; g.strokeStyle = T.binaKenar; g.lineWidth = 0.8; // her bina ayrı dolgu: hepsi tek yolda olunca 15 kat yavaş (kesişim hesabı)
      for (let a = Math.floor(vx0 / BH) - 1; a <= Math.floor(vx1 / BH) + 1; a++) for (let c = Math.floor(vz0 / BH) - 1; c <= Math.floor(vz1 / BH) + 1; c++) for (const p of binaDizin.get(a + ',' + c) ?? []) {
        g.beginPath(); for (let i = 0; i < p.length; i++) { const [px, py] = cevir(p[i][0], p[i][1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); if (mpp < 2.4) g.stroke();
      }
    }
    // yollar
    if (katman.yollar) {
      yollariHazirla();
      const enAzOnem = mpp > 60 ? 3 : mpp > 25 ? 2 : 1;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const gecis of [0, 1]) for (const r of yolKutular) {
        if (r.onem < enAzOnem || !gorunur(r.x0, r.z0, r.x1, r.z1)) continue;
        const y = r.y, gen = yolGen(y);
        const w = Math.max(r.onem >= 3 ? 1.8 : r.onem === 2 ? 1.3 : 0.9, gen / mpp);
        const [renk, kenar] = yolRenk(T, y);
        if (gecis === 0) { if (w < 1.6) continue; g.strokeStyle = kenar; g.lineWidth = w + 1.8; } else { g.strokeStyle = renk; g.lineWidth = w; }
        g.setLineDash(gecis === 1 && y.yuzey === 'toprak' && mpp < 6 ? [6, 4] : []);
        g.beginPath(); for (let i = 0; i < y.n.length; i++) { const [px, py] = cevir(y.n[i][0], y.n[i][1]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke();
      }
      g.setLineDash([]);
    }
    // dağ rotası ve zirveler
    if (DOGU) {
      g.save(); g.strokeStyle = 'rgba(224, 92, 34, 0.85)'; g.lineWidth = 2.2; g.setLineDash([5, 4]); g.beginPath();
      dagPatikaCiz(g); // agridagi
      g.stroke(); g.restore();
      for (const [etiket, n, dy = 0] of [['Büyük Ağrı (5.137 m)', DAG_NOKTALAR.zirve], ['Küçük Ağrı', DAG_NOKTALAR.kucukAgriZirve], ['Tendürek (3.533 m)', TENDUREK_NOKTALAR.zirve, 14]]) { // dy: ad, aynı yerdeki durak adının altına
        const [px, py] = cevir(n.x, n.z); g.fillStyle = T.yazi; g.beginPath(); g.moveTo(px, py - 6); g.lineTo(px + 5, py + 4); g.lineTo(px - 5, py + 4); g.closePath(); g.fill();
        g.font = '600 11px Barlow SC, system-ui, sans-serif'; g.fillText(etiket, px + 8, py + 4 + dy);
      }
    }
    // yol tarifi rotası
    ctx.nav?.haritaCiz(g, cevir);
    const kutular = [];
    if (secili) { const [px, py] = cevir(secili.x, secili.z); g.font = '700 13px Barlow SC, system-ui, sans-serif'; kutular.push([px - 12, py - 13, px + 16 + g.measureText(secili.ad).width, py + 12 + dagAdiPay(secili)]); } // seçilinin yazısına yer ayır (agridagi: dagAdiPay)
    g.font = '600 11px Barlow SC, system-ui, sans-serif'; if (DOGU) for (const [ad, n] of [['Büyük Ağrı (5.137 m)', DAG_NOKTALAR.zirve], ['Küçük Ağrı', DAG_NOKTALAR.kucukAgriZirve]]) { const [px, py] = cevir(n.x, n.z); kutular.push([px - 5, py - 6, px + 8 + g.measureText(ad).width, py + 7]); } // agridagi: dağ adlarının üstüne durak adı yazılmaz
    const yaziKoy = (ad, px, py, font, renk, zorla = false) => {
      g.font = font; const w = g.measureText(ad).width, kt = [px, py - 10, px + w, py + 3];
      if (!zorla && kutular.some((b) => !(kt[2] < b[0] || kt[0] > b[2] || kt[3] < b[1] || kt[1] > b[3]))) return;
      kutular.push(kt); g.lineJoin = 'round'; g.strokeStyle = T.hale; g.lineWidth = 3.6; g.strokeText(ad, px, py); g.fillStyle = T.koyu ? renk : T.yazi; g.fillText(ad, px, py);
    };
    if (sehir) adlariYaz(g, T, kutular, mpp);
    // duraklar
    if (katman.duraklar) for (const d of duraklar()) {
      const [px, py] = cevir(d.x, d.z); if (px < -20 || py < -20 || px > Wc + 20 || py > Hc + 20) continue;
      g.fillStyle = d.av ? '#3f7a32' : d.sofor ? '#2f8fd6' : d.tesis ? '#7ec850' : d.arac ? '#e2b74a' : '#e05c22'; g.strokeStyle = '#2b211a'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill(); g.stroke();
      yaziKoy((d.sofor ? '🚐 ' : d.av ? '🎯 ' : d.id === 'galeri' ? '🚗 ' : d.id === 'taksi' ? '🚕 ' : d.id === 'avbayi' ? '🦌 ' : '') + d.ad.replace('Ağrı Dağı ', ''), px + 9, py + 4, '600 11px Barlow SC, system-ui, sans-serif', '#fff9ec', !!d.sofor); // çakışan durak adı gizlenir (nokta kalır)
    }
    // iş yerleri (is-noktasi.js): kasabada dört nokta her zaman, köy tahtaları yakınlaşınca; işi açık olmayan soluk
    if (katman.isler && ctx.isNoktalari) for (const n of ctx.isNoktalari.noktalar()) {
      if (n.tur === 'koy' && mpp > 60) continue;
      const [px, py] = cevir(n.x, n.z); if (px < -20 || py < -20 || px > Wc + 20 || py > Hc + 20) continue;
      g.globalAlpha = ctx.isNoktalari.acikMi(n) ? 1 : 0.45;
      g.fillStyle = '#f2c230'; g.strokeStyle = '#2b211a'; g.lineWidth = 2; g.beginPath(); g.rect(px - 5, py - 5, 10, 10); g.fill(); g.stroke();
      if (n.tur === 'kasaba' || mpp < 14) yaziKoy('📋 ' + n.ad, px + 9, py + 4, '600 11px Barlow SC, system-ui, sans-serif', '#fff9ec', n.tur === 'kasaba' && mpp < 2);
      g.globalAlpha = 1;
    }
    // at yeri (Eli at çiftliği) simgesi
    if (DOGU && katman.duraklar) { const [px, py] = cevir(AT_YERI.eliYemlik.x, AT_YERI.eliYemlik.z); if (mpp < 30) yaziKoy('🐎 At çiftliği', px + 8, py + 18, '600 11px Barlow SC, system-ui, sans-serif', '#fff9ec'); }
    // köyler
    const K = ctx.koyler;
    if (katman.koyler && K) {
      for (const k of K.liste) { const [px, py] = cevir(k.x, k.z); if (px < -10 || py < -10 || px > Wc + 10 || py > Hc + 10) continue; g.fillStyle = k.tur === 'village' ? '#fff9ec' : '#d9cdb6'; g.strokeStyle = '#2b211a'; g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, k.tur === 'village' ? 3.4 : 2.6, 0, Math.PI * 2); g.fill(); g.stroke(); }
      const font = mpp < 8 ? '700 13px Barlow SC, system-ui, sans-serif' : '600 10px Barlow SC, system-ui, sans-serif';
      for (const k of [...K.liste].sort((a, b) => b.bina - a.bina)) { const [px, py] = cevir(k.x, k.z); if (px < -60 || py < -20 || px > Wc + 10 || py > Hc + 20) continue; yaziKoy(k.ad, px + 5, py + 2, font, '#f3ead8'); }
    }
    // tarla işleri
    if (katman.tarla && mpp < 80) for (const t of tarlaIsleri()) {
      const [px, py] = cevir(t.x, t.z); if (px < -20 || py < -20 || px > Wc + 20 || py > Hc + 20) continue;
      g.fillStyle = t.aktif ? '#ffd34d' : 'rgba(255,252,244,0.92)'; g.strokeStyle = '#6b8e23'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 10, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = '13px system-ui, "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#2b211a'; g.fillText('🌾', px, py + 4.5); g.textAlign = 'left';
      if (mpp < 14) yaziKoy(`${t.ad ?? 'Tarla'} · ${t.donum ?? '?'} dönüm · ${TL(t.odul)}`, px + 12, py + 4, '600 11px Barlow SC, system-ui, sans-serif', '#eaffc8');
    }
    // benzinlik ve adlı yerler (yakında)
    const yerCiz = (y, ad) => { const [px, py] = cevir(y.x, y.z); if (px < -20 || py < -20 || px > Wc + 20 || py > Hc + 20) return; g.font = '13px system-ui, "Segoe UI Emoji", sans-serif'; g.fillStyle = 'rgba(255,252,244,0.92)'; g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2b211a'; g.textAlign = 'center'; g.fillText(y.s[0], px, py + 4.5); g.textAlign = 'left'; if (ad) yaziKoy(y.ad, px + 11, py + 4, '600 11px Barlow SC, system-ui, sans-serif', '#fff9ec'); };
    if (katman.benzin && mpp < 45) for (const y of benzinlikler) yerCiz(y, mpp < 8);
    if (katman.yerler && mpp < 3.5) for (const y of adliYerler) if (y.tur !== 'hizmet:fuel') yerCiz(y, mpp < 3);
    // araçlar ve oyuncu
    const k = ctx.kip.konum();
    if (katman.araclar) {
      const arac = (x, z, simge, ad) => { const [px, py] = cevir(x, z); g.font = '15px system-ui, "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.fillText(simge, px, py + 5); g.textAlign = 'left'; if (mpp < 6) yaziKoy(ad, px + 10, py + 4, '600 10px Barlow SC, system-ui, sans-serif', '#d8ecff'); };
      if (ctx.kip.aktifAd !== 'arac' && ctx.d?.surus) arac(ctx.d.surus.x, ctx.d.surus.z, '🚗', 'Araban');
      if (ctx.kip.aktifAd !== 'arazi' && ctx.arazi?.surus && araziVar()) arac(ctx.arazi.surus.x, ctx.arazi.surus.z, '🚙', '4x4');
    }
    { // oyuncu: yön oku
      const [px, py] = cevir(k.x, k.z), a = Math.PI - (k.yon ?? 0);
      g.save(); g.translate(px, py); g.rotate(a);
      g.fillStyle = T.vurgu; g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -11); g.lineTo(7.5, 8); g.lineTo(0, 4); g.lineTo(-7.5, 8); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    // seçili
    if (secili) { const [px, py] = cevir(secili.x, secili.z); g.strokeStyle = '#e2b74a'; g.lineWidth = 3; g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2); g.stroke(); yaziKoy(secili.ad, px + 14, py + 4 + dagAdiPay(secili), '700 13px Barlow SC, system-ui, sans-serif', '#ffe7a8', true); }
    // ölçek çubuğu ve pusula
    {
      const hedefPx = 110, m = hedefPx * mpp, us = Math.pow(10, Math.floor(Math.log10(m))), adim = [1, 2, 5, 10].map((v) => v * us).filter((v) => v <= m).pop() ?? us, L = adim / mpp;
      const x0 = 12, y0 = Hc - 16;
      g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.roundRect(x0 - 6, y0 - 18, L + 12 + 44, 28, 8); g.fill();
      g.strokeStyle = '#2b211a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - 5); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.lineTo(x0 + L, y0 - 5); g.stroke();
      g.fillStyle = '#2b211a'; g.font = '600 11px Barlow SC, system-ui, sans-serif'; g.fillText(MESAFE(adim), x0 + L + 6, y0 + 1);
      const px = 26, py = 30; g.fillStyle = 'rgba(255,252,244,0.9)'; g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(px, py - 13); g.lineTo(px + 5, py); g.lineTo(px - 5, py); g.closePath(); g.fill();
      g.fillStyle = '#2b211a'; g.beginPath(); g.moveTo(px, py + 13); g.lineTo(px + 5, py); g.lineTo(px - 5, py); g.closePath(); g.fill();
      g.font = '700 10px Barlow SC, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('K', px, py - 2); g.textAlign = 'left';
    }
  }

  // ---- seçim (tıklama): durak > köy > yer > boş nokta ----
  function tikla(mx, my) {
    let en = null, enD = 16;
    const dene = (x, z, s, r = 16) => { const [px, py] = cevir(x, z), d = Math.hypot(px - mx, py - my); if (d < Math.min(enD, r)) { enD = d; en = s; } };
    if (katman.duraklar) for (const d of duraklar()) dene(d.x, d.z, () => durakSecim(d));
    if (katman.isler && ctx.isNoktalari) for (const n of ctx.isNoktalari.noktalar()) if (n.tur === 'kasaba' || mpp < 60) dene(n.x, n.z, () => isSecim(n), 12);
    if (katman.koyler) for (const k of ctx.koyler?.liste ?? []) dene(k.x, k.z, () => koySecim(k), 12);
    if (katman.tarla && mpp < 80) for (const t of tarlaIsleri()) dene(t.x, t.z, () => tarlaSecim(t), 13);
    if (katman.benzin && mpp < 45) for (const y of benzinlikler) dene(y.x, y.z, () => yerSecim(y), 12);
    if (katman.yerler && mpp < 3.5) for (const y of adliYerler) dene(y.x, y.z, () => yerSecim(y), 11);
    if (en) { sec(en()); return; }
    const [x, z] = geri(mx, my), h = Math.round(ctx.zemin.y(x, z));
    sec({ tur: 'nokta', ad: 'İşaretli nokta', alt: `${sehir && mahalleBul(sehir, x, z) ? mahalleBul(sehir, x, z).tam + ' · ' : ''}rakım ${h.toLocaleString('tr-TR')} m`, x, z });
  }
  // ---- fare, dokunma: sürükle, tekerlek, iki parmak ----
  const imlecler = new Map(); let surukle = null, iki = null, hareket = 0;
  const yerel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    try { cv.setPointerCapture(e.pointerId); } catch {}
    imlecler.set(e.pointerId, yerel(e)); hareket = 0;
    if (imlecler.size === 1) surukle = { p: yerel(e), cx, cz };
    if (imlecler.size === 2) { const [a, b] = [...imlecler.values()]; iki = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mpp, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cx, cz }; surukle = null; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!imlecler.has(e.pointerId)) return;
    imlecler.set(e.pointerId, yerel(e));
    if (iki && imlecler.size >= 2) {
      const [a, b] = [...imlecler.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      cx = iki.cx; cz = iki.cz; mpp = iki.mpp; const [wx, wz] = geri(iki.m[0], iki.m[1]);
      mpp = iki.mpp * (iki.d / Math.max(10, d)); sinirla();
      cx = wx - (m[0] - Wc / 2) * mpp; cz = wz - (m[1] - Hc / 2) * mpp; sinirla(); hareket = 99; ciz(); ayrintiIste(); return;
    }
    if (surukle) {
      const p = yerel(e), dx = p[0] - surukle.p[0], dy = p[1] - surukle.p[1]; hareket = Math.max(hareket, Math.hypot(dx, dy));
      if (hareket > 4) { cv.classList.add('surukle'); cx = surukle.cx - dx * mpp; cz = surukle.cz - dy * mpp; sinirla(); ciz(); ayrintiIste(); }
    }
  });
  const birak = (e) => {
    const p = imlecler.get(e.pointerId); imlecler.delete(e.pointerId); cv.classList.remove('surukle');
    if (imlecler.size < 2) iki = null;
    if (imlecler.size === 0) { if (surukle && hareket <= 4 && p && e.type === 'pointerup') tikla(p[0], p[1]); surukle = null; }
    else if (imlecler.size === 1) { const [q] = [...imlecler.values()]; surukle = { p: q, cx, cz }; }
  };
  cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [px, py] = yerel(e); yakinlas(Math.pow(1.0018, -e.deltaY), px, py); }, { passive: false });
  cv.addEventListener('dblclick', (e) => { const [px, py] = yerel(e); yakinlas(2, px, py); });
  dugmeler.addEventListener('click', (e) => {
    const h = e.target.closest('button')?.dataset.h; if (!h) return;
    if (h === 'arti') yakinlas(1.8); else if (h === 'eksi') yakinlas(1 / 1.8);
    else if (h === 'ben') { const k = ctx.kip.konum(); cx = k.x; cz = k.z; if (mpp > 20) mpp = 8; sinirla(); ciz(); ayrintiIste(); }
    else if (h === 'hepsi') { cx = (HARITA_SINIR.x0 + HARITA_SINIR.x1) / 2; cz = (HARITA_SINIR.z0 + HARITA_SINIR.z1) / 2; mpp = mppTum(); ayrinti = null; ciz(); }
    else if (h === 'tema') temaSec(temaAdi() === 'gece' ? 'gunduz' : 'gece');
    else if (h === 'katman') katmanEl.style.display = katmanEl.style.display === 'block' ? 'none' : 'block';
  });
  const tusDinle = (e) => { if (!acik || document.activeElement === ara) return; if (e.key === '+' || e.key === '=') yakinlas(1.5); else if (e.key === '-') yakinlas(1 / 1.5); };
  addEventListener('keydown', tusDinle);

  function navDurum() {
    const d = ctx.nav?.durum?.();
    if (!d) { navEl.style.display = 'none'; return; }
    navEl.innerHTML = `<span>Yol tarifi: <b>${d.hedef.ad}</b>${d.kalan != null ? ' · ' + MESAFE(d.kalan) : ''}</span><button type="button">Bitir</button>`;
    navEl.querySelector('button').addEventListener('click', () => { ctx.nav.iptal(true); navDurum(); ciz(); });
    navEl.style.display = 'flex';
  }
  let ilkAcilis = true;
  function ac() {
    if (kipSecEl && araziVar() && ![...kipSecEl.options].some((o) => o.value === 'arazi')) kipSecEl.add(new Option('4x4 ile git', 'arazi'));
    const _t0 = performance.now();
    acik = true; kok.style.display = 'flex';
    boyutla(); tabanIlerle(MOB ? 20 : 40);
    if (ilkAcilis) { ilkAcilis = false; const k = ctx.kip.konum(); cx = k.x; cz = k.z; mpp = Math.min(mppTum(), 40); sinirla(); }
    else sinirla();
    listeKur(); navDurum(); ciz(); ayrintiIste();
    window.__haritaSure = Math.round(performance.now() - _t0); // deneme: açılış süresi (ms)
  }
  function kapat() { acik = false; kok.style.display = 'none'; katmanEl.style.display = 'none'; }
  function acKapa() { if (acik) kapat(); else ac(); }
  addEventListener('resize', () => { boyutGecerli = false; if (acik) { boyutla(); ciz(); ayrintiIste(); } });

  // deneme kancası
  window.__harita = {
    gorunum: () => ({ cx, cz, mpp, Wc, Hc }),
    yakinlas: (o, px, py) => yakinlas(o, px, py),
    kaydir: (dx, dy) => { cx += dx * mpp; cz += dy * mpp; sinirla(); ciz(); ayrintiIste(); },
    tikla: (x, z) => { const [px, py] = cevir(x, z); tikla(px, py); return secili; },
    ara: (q) => { ara.value = q; listeKur(); return [...listeEl.querySelectorAll('.durakBtn b')].map((b) => b.textContent); },
    ayrintiHazir: () => !!ayrinti && !ayrintiIs,
  };
  // telefon İşler ekranından: haritayı iş noktasına getirip seçer
  function noktaGoster(id) { const n = ctx.isNoktalari?.bul(id); if (!n) return false; if (!acik) ac(); sec(isSecim(n), true); return true; }
  return { acikMi: () => acik, ac, kapat, acKapa, noktaGoster };
}
