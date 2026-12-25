// Harita (H): yakınlaştırılıp kaydırılabilen ilçe haritası. Yükselti gölgelemesi (kodla, yakınlaşınca görünen alan için yeniden ve keskin),
// vektör yollar (kasaba + ilçe; asfalt / stabilize / toprak), yakında binalar, üstünde simgeler (harita-simge.js) ve yazılar (harita-yazi.js:
// iki yazı üst üste binmez, önemsiz simge küçülür ya da gizlenir, yaklaşınca çıkar). Adlar veriden; uydurma ad yok.
// Dokunma: bir yere ya da boşluğa dokununca hedef iğnesi hemen konur, rota bir sonraki karede hesaplanıp haritada çizilir, harita açık kalır.
//   Kart: "Yola çık" (haritayı kapatır), "Işınlan" (uygunsa), "Vazgeç". "Yola çık" denmediyse (Vazgeç, Kapat, H, Esc) eski durum geri gelir:
//   önceki yol tarifi varsa o, yoksa yol tarifi yok.
// Çizim katmanlı: zemin, yol, bina, simge ve yazı ekrandan biraz büyük bir tuvale (katman) dilim dilim çizilir; sürüklerken yalnız o tuval
//   kaydırılır (telefonda ucuz), parmak durunca yeni katman hazırlanır. Oyuncu oku ve hedef iğnesi her karede üstüne çizilir.
// Üslup: ekran-harita.css. Zemin ve yol renkleri harita-tema.js TEMALAR (gündüz / gece), öbür renkler tema-renk.js.
import { DOGU, ILCE, ILCE_AD, ILCE_MERKEZ, ILCE_KAPI_DURAK, ilceHazir, ilceListe, ilceYer } from './ilce.js';
import { DAG_NOKTALAR, AT_YERI } from './dag.js';
import { AGRIDAGI_DURAK } from './agridagi-gorev.js'; // agridagi: Küçük Ağrı zirvesi ve uçurum seyir yeri
import { BALON_ALANI } from './balon.js';
import { SANTIYE_MERKEZ } from './santiye.js';
import { DOGAL_NOKTALAR } from './dogal.js';
import { GALERI, TAKSI_DURAGI } from './galeri.js';
import { AV_BAYI } from './av-torba.js';
import { BOKS_KAPI } from './boks-kose.js';
import { CAY_OCAGI } from './cay-ocagi.js';
import { NOKTALAR as TENDUREK_NOKTALAR } from './tendurek-yer.js';
import { tema, temaAdi, temaSec, temaDinle, yukRenk, yolRenk, yolGen, kentCiz, mahalleCiz, mahalleListesi, mahalleBul } from './harita-tema.js';
import { temaRenk, temaYazi } from './tema-renk.js';
import { simgeDamga, simgeKutu, simgeRenk, simgeSvg, durakTuru } from './harita-simge.js';
import { simgeYerlestir, yaziYerlestir, egikParcalar } from './harita-yazi.js';

const HARITA_SINIR = ilceYer('sinir') ?? { x0: -39500, x1: 27000, z0: -30000, z1: 24600 }; // bütün ilçe (köyler ve güneyde Tendürek Dağı dahil)

export const HIZLI_DURAKLAR = ilceListe('hizliDuraklar') ?? [
  { id: 'carsi',         ad: 'Doğubayazıt Çarşısı',          x: -3919.8, z: -2856.8, yon: -0.65, arac: true,  not: 'İlçe merkezi (~1.600 m)' },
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

// OSM yer türleri → harita simgesi (harita-simge.js), kategori (katman) ve Türkçe tür adı
const YER_TUR = {
  'hizmet:fuel': ['benzin', 'benzin', 'Benzinlik'], 'hizmet:pharmacy': ['eczane', 'yer', 'Eczane'], 'hizmet:hospital': ['hastane', 'yer', 'Hastane'], 'hizmet:clinic': ['hastane', 'yer', 'Sağlık merkezi'], 'turizm:hotel': ['otel', 'yer', 'Otel'], 'turizm:hostel': ['otel', 'yer', 'Pansiyon'], 'turizm:guest_house': ['otel', 'yer', 'Konukevi'],
  'hizmet:place_of_worship': ['cami', 'yer', 'Cami'], 'hizmet:school': ['okul', 'yer', 'Okul'], 'hizmet:university': ['okul', 'yer', 'Yüksekokul'], 'hizmet:restaurant': ['lokanta', 'yer', 'Lokanta'],
  'hizmet:cafe': ['kafe', 'yer', 'Kafe'], 'hizmet:bus_station': ['otogar', 'yer', 'Otobüs / minibüs durağı'], 'hizmet:taxi': ['taksi', 'yer', 'Taksi durağı'], 'hizmet:post_office': ['ptt', 'yer', 'PTT'], 'hizmet:townhall': ['belediye', 'yer', 'Belediye'], 'hizmet:resmi': ['belediye', 'yer', 'Resmî kurum'], 'hizmet:bank': ['belediye', 'yer', 'Banka'],
  'hizmet:courthouse': ['adliye', 'yer', 'Adliye'], 'hizmet:parking': ['otopark', 'yer', 'Otopark'], 'hizmet:marketplace': ['market', 'yer', 'Pazar yeri'], 'turizm:camp_site': ['kamp', 'yer', 'Kamp yeri'], 'turizm:caravan_site': ['kamp', 'yer', 'Karavan yeri'],
  'turizm:viewpoint': ['seyir', 'yer', 'Seyir noktası'], 'turizm:attraction': ['gezi', 'yer', 'Gezi yeri'], 'tarihi:castle': ['kale', 'yer', 'Kale'], 'tarihi:tomb': ['turbe', 'yer', 'Türbe'], 'tarihi:ruins': ['gezi', 'yer', 'Kalıntı'],
  'bos:stadium': ['stat', 'yer', 'Stat'], 'bos:pitch': ['stat', 'yer', 'Saha'],
};
const yerTur = (t) => YER_TUR[t] ?? (t?.startsWith('dukkan:') ? ['market', 'yer', 'Dükkân'] : t?.startsWith('bos:') ? ['park', 'yer', 'Park / alan'] : t?.startsWith('turizm:') ? ['gezi', 'yer', 'Gezi'] : t?.startsWith('hizmet:') ? ['belediye', 'yer', 'Hizmet'] : t?.startsWith('tarihi:') ? ['gezi', 'yer', 'Tarihî yer'] : null);
const YER_ONEM = { hastane: 0, otogar: 1, belediye: 2, adliye: 2, ptt: 3, otel: 3, cami: 4, okul: 5, eczane: 5 }; // aynı yerde sıkışınca kim kalsın
const KATMAN_VARSAYILAN = { yollar: true, binalar: true, koyler: true, duraklar: true, tarla: true, isler: true, yerler: true, benzin: true, araclar: true };
const KATMAN_AD = { yollar: 'Yollar', binalar: 'Binalar', koyler: 'Köyler', duraklar: 'Duraklar', tarla: 'Tarla işleri', isler: 'İş yerleri', yerler: 'Dükkân, hizmet, gezi', benzin: 'Benzinlik', araclar: 'Araçlarım' };
const KATMAN_SIMGE = { koyler: 'koy', duraklar: 'durak', tarla: 'tarla', isler: 'is', yerler: 'market', benzin: 'benzin', araclar: 'araba' };
const TL = (v) => `${Math.round(v || 0).toLocaleString('tr-TR')} ₺`;
const MESAFE = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);
const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
const kac = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// düğme simgeleri (24×24, çizgi)
const IK = {
  arti: 'M12 5v14M5 12h14', eksi: 'M5 12h14', ben: 'M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10', katman: 'M12 4l8.5 4.6L12 13.2L3.5 8.6zM4 12.6l8 4.4l8-4.4M4 16.4l8 4.4l8-4.4',
  ara: 'M10.5 4.5a6 6 0 1 0 0 12a6 6 0 0 0 0-12M15 15l5 5', kapat: 'M6 6l12 12M18 6L6 18', hepsi: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', tema: 'M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z',
};
const ikon = (ad) => `<svg class="hrIk" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[ad]}"/></svg>`;

// kabartma gölgeli yükselti resmi: (x0, z0) sol üst, mpp metre/piksel, W×H piksel. satirCb ile parça parça (zaman dilimi) işlenebilir
function kabartmaIs(zemin, x0, z0, mpp, W, H, tuval = null) { // tuval: yeniden kullanılacak eski tuval (iOS'ta her seferinde yenisi bellek biriktirir)
  const T = tema(), RENK = [0, 0, 0];
  const c = tuval ?? document.createElement('canvas'); if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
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
  if (!kok) return { acikMi: () => false, acKapa: () => {}, kapat: () => {}, ac: () => {}, noktaGoster: () => false };
  const cv = document.getElementById('buyukHarita');
  const listeEl = document.getElementById('haritaListe');
  const kipSecEl = document.getElementById('haritaKip');
  const kapatBtn = document.getElementById('haritaKapat');
  const sagEl = document.getElementById('haritaSag');
  const kutuEl = document.getElementById('haritaKutu');
  const baslikEl = document.getElementById('haritaBaslik');

  // ---- düzen (üslup ekran-harita.css): harita kutuyu doldurur; düğmeler ve kart haritanın üstünde, arama ve liste sağda (telefonda açılır kapanır) ----
  const yap = (etiket, ozellik = {}, ic = '') => { const e = document.createElement(etiket); Object.assign(e, ozellik); if (ic) e.innerHTML = ic; return e; };
  const dugme = (h, ad, simge) => `<button type="button" data-h="${h}" title="${ad}" aria-label="${ad}">${ikon(simge)}</button>`;
  const cerceve = yap('div', { id: 'haritaCerceve' });
  cv.parentElement.insertBefore(cerceve, cv); cerceve.appendChild(cv);
  const dugmeler = yap('div', { className: 'hrDugmeler' }, dugme('ben', 'Konumum', 'ben') + dugme('arti', 'Yakınlaştır', 'arti') + dugme('eksi', 'Uzaklaştır', 'eksi') + dugme('katman', 'Katmanlar ve görünüm', 'katman'));
  let katman = { ...KATMAN_VARSAYILAN };
  try { Object.assign(katman, JSON.parse(localStorage.getItem('agrida_harita_katman') ?? '{}')); } catch {}
  const katmanEl = yap('div', { className: 'hrKatman' }, `<div class="hrKatmanUst"><button type="button" data-h="hepsi">${ikon('hepsi')}<span>Bütün ilçe</span></button><button type="button" data-h="tema">${ikon('tema')}<span id="hrTemaAd"></span></button></div><div class="hrKatmanlar">`
    + Object.keys(KATMAN_VARSAYILAN).map((k) => `<label><input type="checkbox" data-k="${k}" ${katman[k] ? 'checked' : ''}>${KATMAN_SIMGE[k] ? simgeSvg(KATMAN_SIMGE[k], 20) : ''}<span>${KATMAN_AD[k]}</span></label>`).join('') + '</div>');
  katmanEl.addEventListener('change', (e) => { const k = e.target.dataset.k; if (!k) return; katman[k] = e.target.checked; try { localStorage.setItem('agrida_harita_katman', JSON.stringify(katman)); } catch {} yenile(); });
  const olcekEl = yap('div', { id: 'haritaOlcek' }, '<i></i><span></span>'), olcekCizgi = olcekEl.querySelector('i'), olcekYazi = olcekEl.querySelector('span');
  // seçim kartı: ad, bilgi, yol uzaklığı, düğmeler; ışınlanma kipi (Geçerli kip / Yaya / Araçla / 4x4) yalnız "Işınlan" olan kartta
  const secimEl = yap('div', { id: 'haritaSecim' }, '<div class="hrBilgi"><b></b><small></small><span class="hrYol"></span></div><div class="hrEylem"></div>');
  const [kartAd, kartAlt, kartYol, kartEylem] = ['b', 'small', '.hrYol', '.hrEylem'].map((q) => secimEl.querySelector(q));
  const navEl = yap('div', { id: 'haritaNav' }, '<span></span><button type="button">Bitir</button>'), navYazi = navEl.querySelector('span');
  navEl.querySelector('button').addEventListener('click', () => { ctx.nav?.iptal(true); navDurum(); yenile(); });
  const altEl = yap('div', { id: 'haritaAlt' }); altEl.append(secimEl, navEl);
  cerceve.append(dugmeler, katmanEl, olcekEl, altEl);
  if (kipSecEl) { kipSecEl.title = 'Işınlanınca nasıl gidilsin'; kipSecEl.setAttribute('aria-label', 'Işınlanma kipi'); secimEl.appendChild(kipSecEl); }
  // üst şerit: ilçe / il anahtarı, arama ve liste, kapat
  const gorunumEl = yap('div', { id: 'haritaGorunum' }, `<button type="button" data-g="ilce" class="secili">İlçe</button><button type="button" data-g="il">Tüm ilçeler</button>`); gorunumEl.style.display = 'none';
  const listeBtn = yap('button', { id: 'haritaListeBtn', type: 'button' }, `${ikon('ara')}<span>Ara</span>`);
  baslikEl?.insertBefore(gorunumEl, baslikEl.lastElementChild ?? null);
  if (kapatBtn) { kapatBtn.innerHTML = `${ikon('kapat')}<span>Kapat</span>`; kapatBtn.title = 'Kapat (H)'; kapatBtn.parentElement.insertBefore(listeBtn, kapatBtn); }
  const ilEl = yap('div', { id: 'haritaIl' }); ilEl.style.display = 'none'; cerceve.parentElement.appendChild(ilEl);
  // sağ sütun: arama ve liste
  const ara = yap('input', { id: 'haritaAra', type: 'search', placeholder: 'Ara: köy, durak, benzinlik, eczane…' });
  ara.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') ara.blur(); else if (e.key === 'Enter') { ara.blur(); if (ara.value.trim()) listeEylem[0]?.(); } });
  sagEl.insertBefore(ara, listeEl);
  const dokunmatik = () => MOB || document.documentElement.classList.contains('dok-acik');
  const listeAcikMi = () => !kutuEl.classList.contains('listeKapali');
  const listeAyarla = (acikOlsun) => { kutuEl.classList.toggle('listeKapali', !acikOlsun); listeBtn.classList.toggle('secili', acikOlsun); if (acikOlsun) listeKur(); boyutGecerli = false; kaplama = null; if (acik && !dokunmatik()) { boyutla(); yenile(); } };
  listeBtn.addEventListener('click', () => listeAyarla(!listeAcikMi()));

  let acik = false, seciliYontem = 'otomatik', secili = null;
  kipSecEl?.addEventListener('change', () => { seciliYontem = kipSecEl.value; });
  kapatBtn?.addEventListener('click', kapat);
  kok.addEventListener('click', (e) => { if (e.target === kok) kapat(); });

  // ---- görünüm: merkez (cx, cz), metre/piksel (CSS pikseli) ----
  let Wc = 640, Hc = 440, dpr = 1, cx = (HARITA_SINIR.x0 + HARITA_SINIR.x1) / 2, cz = (HARITA_SINIR.z0 + HARITA_SINIR.z1) / 2, mpp = 100;
  const mppTum = () => Math.max((HARITA_SINIR.x1 - HARITA_SINIR.x0) / Wc, (HARITA_SINIR.z1 - HARITA_SINIR.z0) / Hc);
  const MPP_EN_AZ = 0.35, PAY = MOB ? 64 : 96; // PAY: katmanın ekran dışına taşan kenarı (px); sürüklerken kenar boş kalmasın
  const cevir = (x, z) => [(x - cx) / mpp + Wc / 2, (z - cz) / mpp + Hc / 2];
  const geri = (px, py) => [cx + (px - Wc / 2) * mpp, cz + (py - Hc / 2) * mpp];
  const sinirla = () => { mpp = Math.max(MPP_EN_AZ, Math.min(mppTum() * 1.15, mpp)); cx = Math.max(HARITA_SINIR.x0, Math.min(HARITA_SINIR.x1, cx)); cz = Math.max(HARITA_SINIR.z0, Math.min(HARITA_SINIR.z1, cz)); };
  const yakinlas = (oran, px = Wc / 2, py = Hc / 2) => { const [wx, wz] = geri(px, py); mpp /= oran; sinirla(); const [nx, nz] = cevir(wx, wz); cx += (nx - px) * mpp; cz += (nz - py) * mpp; sinirla(); oynadi(); };
  // verilen noktalar düğme ve kartın altında kalmadan birlikte görünsün
  function sigdir(noktalar, enAz = 1.2) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const p of noktalar) { const x = p.x ?? p[0], z = p.z ?? p[1]; if (!Number.isFinite(x) || x < HARITA_SINIR.x0 - 2e3 || x > HARITA_SINIR.x1 + 2e3 || z < HARITA_SINIR.z0 - 2e3 || z > HARITA_SINIR.z1 + 2e3) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (!(x1 >= x0)) return false;
    const sol = 44, sag = 84, ust = dokunmatik() ? 92 : 64, alt = 96;
    mpp = Math.max(enAz, (x1 - x0) / Math.max(120, Wc - sol - sag), (z1 - z0) / Math.max(90, Hc - ust - alt)); mpp = Math.min(mpp, mppTum() * 1.15);
    cx = (x0 + x1) / 2 + ((sag - sol) / 2) * mpp; cz = (z0 + z1) / 2 + ((alt - ust) / 2) * mpp; sinirla(); oynadi(); return true;
  }
  const temaYaz = () => { const e = katmanEl.querySelector('#hrTemaAd'); if (e) e.textContent = tema().koyu ? 'Gündüz haritası' : 'Gece haritası'; kok.classList.toggle('hrGece', tema().koyu); }; temaYaz();
  temaDinle(() => { temaYaz(); for (const r of [taban, tabanIs, ayrinti, ayrintiIs]) if (r?.c) r.c.width = r.c.height = 0; taban = tabanIs = ayrinti = ayrintiIs = null; if (acik) hemenCiz(); });
  let boyutGecerli = false; // pencere boyutu değişmedikçe yeniden ölçülmez; tuval boyutu değişmedikçe atanmaz (atama belleği sıfırlar, telefonda pahalı)
  function boyutla() {
    if (boyutGecerli) return;
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2);
    Wc = Math.max(200, r.width); Hc = Math.max(160, r.height);
    const w = Math.round(Wc * dpr), h = Math.round(Hc * dpr);
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    boyutGecerli = true; kaplama = null;
  }
  // haritanın üstünde duran düğme ve kartların kutuları (ekran pikseli): altına yazı yazılmaz
  let kaplama = null;
  function kaplananlar() {
    if (kaplama) return kaplama; const r = cv.getBoundingClientRect();
    return (kaplama = [dugmeler, olcekEl, secimEl, navEl, kapatBtn, listeBtn, gorunumEl].filter(Boolean).map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0).map((q) => [q.left - r.left - 3, q.top - r.top - 3, q.right - r.left + 3, q.bottom - r.top + 3]));
  }

  // ---- yükselti zemini: bütün ilçe bir kez; yakınlaşınca görünen alan için keskin parça (zaman dilimli) ----
  let taban = null, tabanIs = null, ayrinti = null, ayrintiIs = null, yedekTuval = null;
  // bütün ilçe resmi: parça parça (oyun açıldıktan ~8 sn sonra boşta arka planda; harita daha önce açılırsa açıkken sürer)
  function tabanIlerle(butce) {
    if (taban) return true;
    if (!tabanIs) { const W = MOB ? 640 : 1000, H = Math.round((W * (HARITA_SINIR.z1 - HARITA_SINIR.z0)) / (HARITA_SINIR.x1 - HARITA_SINIR.x0)), m = (HARITA_SINIR.x1 - HARITA_SINIR.x0) / W; tabanIs = Object.assign(kabartmaIs(ctx.zemin, HARITA_SINIR.x0, HARITA_SINIR.z0, m, W, H), { mpp: m }); }
    if (tabanIs.calis(butce)) { taban = { c: tabanIs.c, x0: HARITA_SINIR.x0, z0: HARITA_SINIR.z0, mpp: tabanIs.mpp }; tabanIs = null; kirli = true; return true; }
    return false;
  }
  const bosta = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(() => f({ timeRemaining: () => 6 }), 60));
  let isindi = false;
  const isin = () => { // ilk açılışta pahalı olanlar önceden: yol kutuları ve yazı tipi
    if (isindi || acik) return; isindi = true;
    yollariHazirla(); yaziTipleri(); olc(F.durak, 'Doğubayazıt'); olc(F.koyYakin, 'Ağrı');
  };
  const arkaplan = (d) => { if (taban || acik) { if (taban) bosta(isin); return; } tabanIlerle(Math.min(MOB ? 5 : 8, Math.max(2, d?.timeRemaining?.() ?? 5))); bosta(taban ? isin : arkaplan); };
  setTimeout(() => bosta(arkaplan), 8000);
  // keskin parça görünen alanı örtüyor mu
  const ortuyor = (r) => !!r && Math.abs(r.gorMpp / mpp - 1) < 0.01 && r.x0 <= cx - (Wc / 2) * mpp + mpp && r.z0 <= cz - (Hc / 2) * mpp + mpp && r.x0 + r.w * r.mpp >= cx + (Wc / 2) * mpp - mpp && r.z0 + r.h * r.mpp >= cz + (Hc / 2) * mpp - mpp;
  const uzaktan = () => !taban || mpp > taban.mpp * 0.7; // uzakta bütün ilçe resmi yeter
  function kabartmaIlerle(butce) { // false: iş kalmadı
    if (!taban) { tabanIlerle(butce); return true; }
    const birak = (r) => { if (r) { if (yedekTuval && yedekTuval !== r.c) yedekTuval.width = yedekTuval.height = 0; yedekTuval = r.c; } }; // en çok bir yedek tuval durur
    if (uzaktan()) { birak(ayrinti); birak(ayrintiIs); ayrinti = ayrintiIs = null; return false; }
    if (ayrintiIs && !ortuyor(ayrintiIs)) { birak(ayrintiIs); ayrintiIs = null; } // görünüm kaydı: eski alan yarım kalsın
    if (!ayrintiIs) {
      if (ortuyor(ayrinti)) return false;
      const olcek = MOB ? 0.8 : Math.min(1.25, dpr), kenar = PAY * 0.75, m = mpp / olcek, w = Math.ceil((Wc + kenar * 2) * olcek), h = Math.ceil((Hc + kenar * 2) * olcek), x0 = cx - (Wc / 2 + kenar) * mpp, z0 = cz - (Hc / 2 + kenar) * mpp;
      ayrintiIs = Object.assign(kabartmaIs(ctx.zemin, x0, z0, m, w, h, yedekTuval), { x0, z0, w, h, mpp: m, gorMpp: mpp }); yedekTuval = null;
    }
    if (ayrintiIs.calis(butce)) { birak(ayrinti); const { c, x0, z0, w, h, mpp: m, gorMpp } = ayrintiIs; ayrinti = { c, x0, z0, w, h, mpp: m, gorMpp }; ayrintiIs = null; kirli = true; }
    return true;
  }

  // ---- vektör veriler: yollar (yol ağından), binalar (kasaba + köy) için kaba ızgara dizini ----
  let yolSurum = -1, yolKutular = [];
  const yollariHazirla = () => {
    const A = ctx.yolAgi; if (!A || A.surum === yolSurum) return;
    yolSurum = A.surum;
    yolKutular = A.yollar.map((y) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of y.n) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      return { y, x0, z0, x1, z1, onem: y.kasaba ? (y.tur === 'ana' ? 3 : y.tur === 'ara' ? 2 : 1) : y.tur === 'ana' ? 4 : y.tur === 'ara' ? 3 : y.yuzey === 'asfalt' ? 2 : 1 };
    });
    yolKutular.sort((a, b) => a.onem - b.onem);
  };
  const BH = 400; let binaDizin = null, binaKoySay = -1;
  const binalariHazirla = () => {
    const koyN = ctx.koyler?.koyler?.length ?? 0; if (binaDizin && binaKoySay === koyN) return;
    binaKoySay = koyN; binaDizin = new Map();
    // taban dizileri kopyalanmaz (telefonda 11–12 MB): kasabanınki düz [x, z, …], köyünki [[x, z], …]; ikisi de olduğu gibi çizilir
    const ekle = (p) => { const [x, z] = p[0].length ? p[0] : p, k = Math.floor(x / BH) + ',' + Math.floor(z / BH); let L = binaDizin.get(k); if (!L) binaDizin.set(k, (L = [])); L.push(p); };
    for (const b of sehir?.binalar ?? []) if (b.p.length > 5) ekle(b.p);
    for (const k of ctx.koyler?.koyler ?? []) for (const b of k.binalar) if (b.p?.length > 2) ekle(b.p);
  };
  const adliYerler = yerler.filter((y) => y.ad && yerTur(y.tur)).map((y) => ({ ...y, s: yerTur(y.tur) }));
  const benzinlikler = yerler.filter((y) => y.tur === 'hizmet:fuel').map((y) => ({ ...y, ad: y.ad || 'Benzinlik', s: YER_TUR['hizmet:fuel'] }));

  // ---- öğeler: duraklar, köyler, yerler ----
  const soforDuragi = () => { const p = ctx.sofor?.durak?.(); return p ? { id: 'sofor', ad: 'Köy minibüs durağı', not: 'Köy şoförlüğü: minibüse bin, durakta dur, sefer seç (1/2/3)', arac: true, sofor: true, ...p } : null; };
  // oto galeri ve taksi durağı (galeri.js): ışınlanma ve yol tarifi tesisin önündeki en yakın yol noktasına
  let tesisler = null;
  const AV_BAYI_D = { x: AV_BAYI.x, z: AV_BAYI.z, yon: Math.atan2(AV_BAYI.ez, -AV_BAYI.ex) }; // av bayii (av-bayii.js): cepheye dik
  const BOKS_D = { x: BOKS_KAPI.x, z: BOKS_KAPI.z, yon: Math.atan2(BOKS_KAPI.nx, BOKS_KAPI.nz) }; // çarşıdaki boks salonu (boks-kose.js)
  const tesisDuraklari = () => tesisler ??= [['galeri', 'Oto Galeri', GALERI, 'Araç satın alma · kasaba'], ['taksi', 'Taksi Durağı', TAKSI_DURAGI, 'Çarşı yakını · taksicilik'], ['avbayi', 'Av Bayii', AV_BAYI_D, 'Avını sat (geyik, domuz, tilki, tavşan, keklik) · fişek al'], ['boks', 'Boks Salonu', BOKS_D, 'Çarşıda · torba antrenmanı, ringde üç rakip']].filter((t) => DOGU || (t[0] !== 'avbayi' && t[0] !== 'boks')).map(([id, ad, P, not]) => {
    const yol = ctx.yolAgi?.enYakinYol(P.x, P.z, 80);
    return { id, ad, not, arac: true, tesis: true, x: yol ? yol.x : P.x + Math.sin(P.yon) * 12, z: yol ? yol.z : P.z + Math.cos(P.yon) * 12, yon: P.yon + Math.PI / 2 };
  });
  const tumDuraklar = () => [...tesisDuraklari(), ...HIZLI_DURAKLAR, ...ILCE_KAPI_DURAK];
  const duraklar = () => { const sd = soforDuragi(); return sd ? [sd, ...tumDuraklar()] : tumDuraklar(); };
  const koyDuragi = (k) => ({ id: 'koy:' + k.id, ad: k.ad, koy: true, arac: true, ...k.durak() });

  const araziVar = () => !!ctx.arazi && (!ctx.ekonomi || ctx.ekonomi.sahipMi('kesif')); // 4x4 satın alınmadıysa yolculuk 4x4 ile yapılamaz
  function git(durak) { // ışınlanma: köy, durak, minibüs durağı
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

  // ---- seçim: { tur, ad, alt, x, z, hedef?: {x, z}, isinla?: () => void, isinAd?, simge } → iğne + kart + geçici yol tarifi ----
  let onizleme = null, hesapSira = 0, navBilgi = null; // onizleme: { onceki: eski hedef ya da null, kuruldu: nav değişti mi }
  const navOku = () => { try { navBilgi = ctx.nav?.durum?.() ?? null; } catch { navBilgi = null; } return navBilgi; };
  const hedefYeri = (s) => s.hedef ?? s;
  const sonraki = (f) => requestAnimationFrame(() => setTimeout(f, 0)); // iğne ekrana çizildikten sonra
  function navKur(h) { try { ctx.nav.hedefAyarla(h); } catch (e) { console.warn('harita: yol tarifi kurulamadı', e); } navOku(); }
  function hedefKoy(s, merkezle = false) {
    if (!ctx.nav) { yolYaz(s); return; }
    const sira = ++hesapSira, h = hedefYeri(s), simdi = navOku()?.hedef;
    if (simdi && Math.hypot(simdi.x - h.x, simdi.z - h.z) < 1) { yolYaz(s); return; } // zaten hedef orası
    onizleme ??= { onceki: simdi ?? null, kuruldu: false };
    kartYol.textContent = 'Yol hesaplanıyor…';
    const bitir = () => { if (sira !== hesapSira || secili !== s) return; navOku(); yolYaz(s); if (merkezle) { const n = ctx.nav.rotaNoktalari?.(); if (n?.length > 2) sigdir([ctx.kip.konum(), s, ...n]); } yenile(); };
    sonraki(() => {
      if (sira !== hesapSira || secili !== s) return;
      if (onizleme) onizleme.kuruldu = true;
      navKur({ x: h.x, z: h.z, ad: s.yerAd ?? s.ad }); bitir();
      if (ctx.yolAgi && !ctx.yolAgi.ilceVar) ctx.yolAgi.ilceYukle?.().then(() => sonraki(bitir)); // köy yolları yeni geldi: rota yenilendi
    });
  }
  function yolYaz(s) {
    const k = ctx.kip.konum(), h = hedefYeri(s), kus = Math.hypot(h.x - k.x, h.z - k.z), d = navBilgi;
    kartYol.textContent = kus < 25 ? 'Buradasın' : d?.kalan != null && (d.nokta ?? 3) > 2 ? `${MESAFE(d.kalan)} yol` : `kuş uçuşu ${MESAFE(kus)}${d ? ' · yol bulunamadı' : ''}`;
  }
  function kartKur(s) {
    kartAd.textContent = s.ad; kartAlt.textContent = s.alt ?? ''; kartAlt.style.display = s.alt ? '' : 'none'; kartEylem.replaceChildren();
    const btn = (yazi, f, sinif = '') => { const b = yap('button', { type: 'button', className: sinif, textContent: yazi }); b.addEventListener('click', f); kartEylem.appendChild(b); };
    btn('Yola çık', yolaCik, 'ana');
    if (s.isinla) btn(s.av ? 'Ava çık' : 'Işınlan', () => { const f = s.isinla; vazgec(); f(); }, s.av ? 'ikinci' : '');
    btn('Vazgeç', vazgec);
    if (kipSecEl) kipSecEl.style.display = s.isinla && s.kipli ? '' : 'none';
    secimEl.style.display = 'flex'; navEl.style.display = 'none'; cerceve.classList.add('kartAcik'); kaplama = null;
  }
  function sec(s, merkezle = false) {
    if (!s) { vazgec(); return; }
    secili = s; kartKur(s); katmanEl.classList.remove('acik');
    if (merkezle) { if (dokunmatik() && listeAcikMi()) listeAyarla(false); sigdir([ctx.kip.konum(), s, hedefYeri(s)]); }
    goster(); yenile(); hedefKoy(s, merkezle); // önce iğne ve kart, sonra (bir sonraki karede) yol
  }
  function kartGizle() { secili = null; hesapSira++; secimEl.style.display = 'none'; cerceve.classList.remove('kartAcik'); kaplama = null; }
  function eskiyeDon() { // seçim kesinleşmedi: önceki yol tarifi geri gelir
    const o = onizleme; onizleme = null; if (!o?.kuruldu) return;
    if (!o.onceki) { ctx.nav.iptal(false); navOku(); return; }
    ctx.nav.iptal(false); sonraki(() => { navKur(o.onceki); if (acik) { navDurum(); yenile(); } });
  }
  function vazgec() { kartGizle(); eskiyeDon(); navDurum(); yenile(); }
  function yolaCik() {
    const s = secili; if (!s) return;
    if (onizleme && !onizleme.kuruldu && ctx.nav) { const h = hedefYeri(s); hesapSira++; navKur({ x: h.x, z: h.z, ad: s.yerAd ?? s.ad }); } // hesap daha başlamadıysa şimdi
    if (!onizleme?.onceki?.gorevYolu) onizleme?.onceki?.iptalde?.(); // yeni yer seçildi: süren ilçeler arası yolculuk biter; görevin yolu bitmez, buraya varınca geri gelir (surus-ekran.js)
    onizleme = null; kapat();
  }
  const durakSecim = (d) => ({ tur: 'durak', simge: durakTuru(d), ad: d.ad, alt: d.not, x: d.x, z: d.z, av: !!d.av, kipli: !!d.arac && !d.sofor && !d.av, isinla: () => git(d) });
  const isSecim = (n) => { // iş noktası: işler ve kilidi; ışınlan → tahtanın önüne yaya
    const y = n.yon ?? 0, ox = n.x + Math.sin(y) * 3.6, oz = n.z + Math.cos(y) * 3.6;
    const alt = ctx.isNoktalari.satirlar(n).map((s) => `${s.ad}${s.acik ? '' : s.yakinda ? ' (yakında)' : ' (kilitli)'}`).join(' · ');
    return { tur: 'is', simge: 'is', ad: n.ad, alt, x: n.x, z: n.z, hedef: { x: ox, z: oz }, isinla: () => git({ id: 'is:' + n.id, ad: n.ad, x: ox, z: oz, yon: y + Math.PI }) };
  };
  const koySecim = (k) => { const dur = k.durak(); return { tur: 'koy', simge: 'koy', ad: k.ad, alt: `${k.tur === 'village' ? 'Köy' : 'Mezra'} · ${k.bina} yapı`, x: k.x, z: k.z, kipli: true, hedef: { x: dur.x, z: dur.z }, isinla: () => git(koyDuragi(k)) }; };
  const yerSecim = (y) => ({ tur: 'yer', simge: y.s[0], ad: y.ad, alt: y.s[2], x: y.x, z: y.z });
  // tarla işleri (tarla.js: ctx.tarla.isler() → yüklü köylerdeki işler)
  const tarlaIsleri = () => { try { return ctx.tarla?.isler?.() ?? []; } catch { return []; } };
  const TARLA_DURUM = { aniz: 'anız (sürülecek)', surulmus: 'sürülmüş (ekilecek)', ekili: 'ekili', olgun: 'olgun (hasat)', bos: '' };
  const tarlaAlt = (t) => `${t.koyAd ?? ''}${t.koyAd ? ' · ' : ''}${t.donum ?? '?'} dönüm · ödül ${TL(t.odul)}${t.aktif ? ' · şu an yapılıyor' : t.durum && TARLA_DURUM[t.durum] !== '' ? ' · ' + (TARLA_DURUM[t.durum] ?? t.durum) : ''}`;
  const tarlaSecim = (t) => ({ tur: 'tarla', simge: 'tarla', ad: t.ad ?? 'Tarla', alt: tarlaAlt(t), x: t.x, z: t.z });
  // etkin görev: hikâye (ctx.hikaye) → görev listesi (ctx.gorevler); hedef başka ilçedeyse oraya giden kapı
  const nokta = (p) => (p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null);
  function gorevBul() {
    try {
      const h = ctx.hikaye?.durum?.();
      if (h) {
        const disarda = h.ilce && h.ilce !== ILCE && ilceHazir(h.ilce);
        const p = nokta(disarda ? ilModul?.sonrakiKapi?.(h.ilce) ?? ILCE_KAPI_DURAK.find((d) => d.ilce === h.ilce) : h.hedef);
        if (p) return { ad: h.ad ?? 'Görev', yer: p.ad ?? h.ad ?? 'Görev hedefi', yazi: h.yazi, x: p.x, z: p.z };
      }
    } catch { /* hikâye hazır değil */ }
    try { const G = ctx.gorevler, p = nokta(G?.hedef?.()); if (p) return { ad: G.aktif?.ad ?? 'Görev', yer: p.ad ?? 'Görev hedefi', yazi: G.bilgi?.(), x: p.x, z: p.z }; } catch { /* görev bitiyor */ }
    return null;
  }
  const gorevSecim = (g) => ({ tur: 'gorev', simge: 'gorev', ad: g.yer, yerAd: g.yer, alt: `Görev: ${g.ad}${g.yazi && g.yazi !== g.yer ? ' · ' + g.yazi : ''}`, x: g.x, z: g.z });
  const isRotasi = () => { try { const r = ctx.etkinRota?.(); return r?.length > 1 ? r : null; } catch { return null; } }; // etkin iş / meslek rotası (oyunUi.etkinRota)

  // ---- liste: arama sonuçları ya da varsayılan (görev + duraklar + köyler). Tek seferde HTML, tek tıklama dinleyicisi; değişmediyse kurulmaz ----
  let listeAnahtar = '', listeEylem = [];
  function listeKur() {
    const q = kucuk(ara.value.trim()), K = ctx.koyler, sd = soforDuragi(), gv = q ? null : gorevBul();
    const tl = tarlaIsleri(), anahtar = q + '|' + (K?.liste.length ?? 0) + '|' + (sd ? 1 : 0) + '|' + (gv ? gv.ad + gv.yer : '') + '|' + tl.map((t) => t.id + (t.aktif ? '*' : '') + (t.durum ?? '')).join(',');
    if (anahtar === listeAnahtar) return;
    listeAnahtar = anahtar; listeEylem = [];
    const h = [];
    const ekle = (simge, baslik, alt, f, vurgu = false) => { h.push(`<button type="button" class="durakBtn${vurgu ? ' vurgu' : ''}" data-i="${listeEylem.length}">${simgeSvg(simge, 26)}<span><b>${kac(baslik)}</b><small>${kac(alt)}</small></span></button>`); listeEylem.push(f); };
    const bas = (y) => h.push(`<div class="hrBaslik">${kac(y)}</div>`);
    const uy = (ad) => !q || kucuk(ad).includes(q);
    if (gv) { bas('Görev'); ekle('gorev', gv.yer, gv.ad, () => { const g = gorevBul(); if (g) sec(gorevSecim(g), true); }, true); }
    if (sd && uy(sd.ad)) ekle('minibus', sd.ad, sd.not, () => sec(durakSecim(sd), true), true);
    const dl = tumDuraklar().filter((d) => uy(d.ad) || uy(d.not));
    const avD = dl.find((d) => d.av);
    if (avD) ekle('av', `Ava çık · ${avD.ad}`, avD.not, () => sec(durakSecim(avD), true), true);
    if (dl.length) { bas('Duraklar'); for (const d of dl) if (!d.av) ekle(durakTuru(d), d.ad, `${d.not} · ${d.arac ? 'Araç / Yaya' : 'Yaya'}`, () => sec(durakSecim(d), true)); }
    const tq = tl.filter((t) => !q || uy(t.ad) || uy(t.koyAd) || uy('tarla'));
    if (tq.length) { bas(`Tarla işleri (${tq.length})`); for (const t of tq.slice(0, 40)) ekle('tarla', t.ad ?? 'Tarla', tarlaAlt(t), () => sec(tarlaSecim(t), true)); }
    if (K) { const kl = K.liste.filter((k) => uy(k.ad)); if (kl.length) { bas(`Köyler (${kl.length})`); for (const k of kl.slice(0, q ? 60 : 200)) ekle('koy', k.ad, `${k.tur === 'village' ? 'Köy' : 'Mezra'} · ${k.bina} yapı`, () => sec(koySecim(k), true)); } }
    if (q) {
      const yl = [...benzinlikler.filter((y) => uy(y.ad) || uy('benzinlik') || uy('akaryakıt')), ...adliYerler.filter((y) => uy(y.ad) || uy(y.s[2]))];
      const gor = new Set(); const tek = yl.filter((y) => !gor.has(y.id) && gor.add(y.id));
      if (tek.length) { bas(`Yerler (${tek.length})`); for (const y of tek.slice(0, 60)) ekle(y.s[0], y.ad, y.s[2], () => sec(yerSecim(y), true)); }
      if (!listeEylem.length) bas('Sonuç yok');
    }
    listeEl.innerHTML = h.join('');
  }
  listeEl.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) listeEylem[+b.dataset.i]?.(); });
  ara.addEventListener('input', listeKur);

  // agridagi: kesikli tırmanış çizgileri. Patikalar harita ilk çizilince okunur; dosya gelene kadar (ya da yoksa) eskisi gibi Eli → kamplar → zirve düz çizgi
  let dagPatika = null;
  function dagPatikaCiz(g, cevirK) {
    if (!dagPatika) {
      dagPatika = [[DAG_NOKTALAR.eli, DAG_NOKTALAR.kamp1, DAG_NOKTALAR.kamp2, DAG_NOKTALAR.zirve].map((p) => [p.x, p.z])];
      fetch(new URL('./veri/agridagi-yol.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((j) => { const L = (j?.patikalar ?? []).map((p) => p.n).filter((n) => n?.length > 1); const s = j?.duraklar?.ucurumSeyir, u = HIZLI_DURAKLAR.find((d) => d.id === 'agriUcurum'); if (s && u) Object.assign(u, { x: s.x, z: s.z, yon: s.yon }); if (L.length) { dagPatika = L; yenile(); } }).catch(() => {});
    }
    for (const n of dagPatika) { let ox = 0, oy = 0; n.forEach(([x, z], i) => { const [px, py] = cevirK(x, z); if (!i) g.moveTo(px, py); else if (i < n.length - 1 && Math.abs(px - ox) + Math.abs(py - oy) < 3) return; else g.lineTo(px, py); ox = px; oy = py; }); } // 3 pikselden sık köşe atlanır
  }

  // ---- yazı tipleri ve ölçüleri (ölçü saklanır: measureText telefonda pahalı) ----
  const F = {}, olculer = new Map();
  function yaziTipleri() {
    const f = (ad, boy, agirlik, dar = false) => { F[ad] = { font: temaYazi(boy, agirlik, dar), boy, h: Math.round(boy * 1.22 * 10) / 10 }; };
    f('gorev', 14, 700); f('sehir', 18, 700, true); f('durak', 12.5, 600); f('koyYakin', 14, 700); f('koy', 12, 600); f('koyUzak', 11.5, 600); f('yer', 12, 600); f('mahB', 19, 700, true); f('mahO', 16, 700, true); f('mahK', 13, 700, true); f('caddeAna', 13, 600); f('cadde', 12, 600);
  }
  const olcTuval = document.createElement('canvas').getContext('2d');
  function olc(f, yazi) { const a = f.font + '\n' + yazi; let w = olculer.get(a); if (w === undefined) { if (olcTuval.font !== f.font) olcTuval.font = f.font; olculer.set(a, (w = olcTuval.measureText(yazi).width)); } return w; }
  document.fonts?.ready?.then?.(() => { olculer.clear(); if (acik) yenile(); }); // yazı tipi inince ölçüler değişir

  // ---- katman: ekrandan PAY kadar taşan, bitmiş harita resmi. Dilim dilim çizilir (üretici işlev), bitince öndekiyle yer değiştirir ----
  let on = null, arka = null, is = null, kirli = false, raf = 0, sonHareket = 0, gosterKirli = false;
  const isBasla = () => {
    const K = arka ?? { c: document.createElement('canvas') }; arka = null;
    K.W = Wc + PAY * 2; K.H = Hc + PAY * 2; const w = Math.round(K.W * dpr), h = Math.round(K.H * dpr);
    if (K.c.width !== w) K.c.width = w; if (K.c.height !== h) K.c.height = h;
    Object.assign(K, { cx, cz, mpp, simgeler: [], yazilar: [] }); kirli = false; is = { K, adim: katmanCiz(K) };
  };
  function isIlerle(butce) { // true: bitti (ya da hata verdi)
    const son = performance.now() + butce;
    try { for (;;) { if (is.adim.next().done) { arka = on; on = is.K; is = null; return true; } if (performance.now() >= son) return false; } } catch (h) { console.error('harita çizilemedi', h); arka = on; on = is.K; is = null; return true; } // yarım katman kalır, her karede yeniden denenmez
  }
  // bitmiş katman şimdiki görünümle aynı mı; kenarı açık kaldı mı
  const katmanFarkli = () => !on || on.cx !== cx || on.cz !== cz || on.mpp !== mpp;
  const kenarAcik = () => { if (!on) return true; const s = on.mpp / mpp, dx = Math.abs((on.cx - cx) / mpp), dy = Math.abs((on.cz - cz) / mpp); return dx + Wc / 2 > (on.W / 2) * s + 1 || dy + Hc / 2 > (on.H / 2) * s + 1; };

  function* katmanCiz(K) {
    const g = K.c.getContext('2d'), { W, H, mpp: m } = K, T = tema(), kx = W / 2 - K.cx / m, ky = H / 2 - K.cz / m;
    const cevirK = (x, z) => [x / m + kx, z / m + ky];
    const vx0 = K.cx - (W / 2) * m, vz0 = K.cz - (H / 2) * m, vx1 = K.cx + (W / 2) * m, vz1 = K.cz + (H / 2) * m, pay = 12 * m;
    const gorunur = (x0, z0, x1, z1) => !(x1 < vx0 - pay || x0 > vx1 + pay || z1 < vz0 - pay || z0 > vz1 + pay);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.lineCap = g.lineJoin = 'round'; g.imageSmoothingEnabled = true;
    g.fillStyle = T.bos; g.fillRect(0, 0, W, H);
    for (const r of [taban, ayrinti]) if (r) { const [px, py] = cevirK(r.x0, r.z0), s = r.mpp / m; g.drawImage(r.c, px, py, r.c.width * s, r.c.height * s); } // yükselti: bütün ilçe + varsa keskin alan
    yield;
    if (sehir && m < 45) { kentCiz(g, cevirK, m, sehir, T); yield; if (m < 22) { mahalleCiz(g, cevirK, sehir, T); yield; } }
    if (sehir?.dereler && m < 12) { g.strokeStyle = T.su; for (const d of sehir.dereler) { g.lineWidth = Math.max(1.4, d.g / m); g.beginPath(); for (let i = 0; i < d.p.length; i += 2) { const px = d.p[i] / m + kx, py = d.p[i + 1] / m + ky; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } yield; }
    // binalar (yakında): her bina ayrı dolgu; hepsi tek yolda olunca 15 kat yavaş (kesişim hesabı)
    if (katman.binalar && m < (MOB ? 3.4 : 4.5)) {
      binalariHazirla(); yield; let n = 0;
      g.fillStyle = T.bina; g.strokeStyle = T.binaKenar; g.lineWidth = 0.8;
      for (let a = Math.floor(vx0 / BH) - 1; a <= Math.floor(vx1 / BH); a++) for (let c = Math.floor(vz0 / BH) - 1; c <= Math.floor(vz1 / BH); c++) for (const p of binaDizin.get(a + ',' + c) ?? []) {
        const cift = !!p[0].length, bx = cift ? p[0][0] : p[0], bz = cift ? p[0][1] : p[1]; if (bx < vx0 - 60 || bx > vx1 + 60 || bz < vz0 - 60 || bz > vz1 + 60) continue;
        g.beginPath(); g.moveTo(bx / m + kx, bz / m + ky); if (cift) for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] / m + kx, p[i][1] / m + ky); else for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] / m + kx, p[i + 1] / m + ky);
        g.closePath(); g.fill(); if (m < 2.4) g.stroke();
        if (++n % 60 === 0) yield;
      }
    }
    // yollar: önce kenar, sonra dolgu; 1,2 pikselden sık köşe atlanır
    if (katman.yollar) {
      yollariHazirla(); yield;
      const enAzOnem = m > 60 ? 3 : m > 25 ? 2 : 1, L = yolKutular.filter((r) => r.onem >= enAzOnem && gorunur(r.x0, r.z0, r.x1, r.z1)); let n = 0, kesik = false;
      for (const gecis of [0, 1]) for (const r of L) {
        const y = r.y, p = y.n, w = Math.max(r.onem >= 3 ? 1.8 : r.onem === 2 ? 1.3 : 0.9, yolGen(y) / m), [renk, kenar] = yolRenk(T, y);
        if (gecis === 0) { if (w < 1.6) continue; g.strokeStyle = kenar; g.lineWidth = w + 1.8; } else { g.strokeStyle = renk; g.lineWidth = w; }
        const k = gecis === 1 && y.yuzey === 'toprak' && m < 6; if (k !== kesik) { g.setLineDash(k ? [6, 4] : []); kesik = k; }
        let ox = p[0][0] / m + kx, oy = p[0][1] / m + ky; g.beginPath(); g.moveTo(ox, oy);
        for (let i = 1; i < p.length; i++) { const px = p[i][0] / m + kx, py = p[i][1] / m + ky; if (i < p.length - 1 && Math.abs(px - ox) + Math.abs(py - oy) < 1.2) continue; g.lineTo(px, py); ox = px; oy = py; }
        g.stroke(); if (++n % 40 === 0) yield;
      }
      g.setLineDash([]); yield;
    }
    if (DOGU) { g.save(); g.strokeStyle = temaRenk('--isRota', '#ff8a1f'); g.globalAlpha = 0.85; g.lineWidth = 2.2; g.setLineDash([5, 4]); g.beginPath(); dagPatikaCiz(g, cevirK); g.stroke(); g.restore(); yield; }
    // etkin işin rotası (turuncu), üstünde yol tarifi
    const ir = isRotasi();
    if (ir) { g.beginPath(); ir.forEach(([x, z], i) => { const px = x / m + kx, py = z / m + ky; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.strokeStyle = temaRenk('--rotaKenar', 'rgba(8,30,44,0.85)'); g.lineWidth = 7; g.stroke(); g.strokeStyle = temaRenk('--isRota', '#ff8a1f'); g.lineWidth = 4; g.stroke(); }
    g.save(); try { ctx.nav?.haritaCiz(g, cevirK, m); } finally { g.restore(); }
    yield;
    // simgeler ve yazılar: önce kimin nereye sığdığı (harita-simge.js, harita-yazi.js), sonra çizim
    const { S, Y } = yerlestir(K, ir, cevirK, gorunur); yield;
    let n = 0;
    for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; if (!s.son || s.gizli) continue; simgeDamga(g, s.tur, s.x, s.y, { boy: s.son, soluk: !!s.soluk, secili: !!s.vurgu }, dpr); if (++n % 25 === 0) yield; }
    g.lineJoin = 'round'; g.strokeStyle = T.hale; g.textBaseline = 'alphabetic'; let font = '';
    for (const y of Y) {
      const a = y.aday, f = a.f; if (f.font !== font) g.font = font = f.font;
      g.fillStyle = a.renk; g.lineWidth = f.boy > 15 ? 4.5 : 3.6;
      if (a.aci !== undefined) { g.save(); g.translate(a.x + PAY, a.y + PAY); g.rotate(a.aci); g.strokeText(a.yazi, -a.w / 2, f.boy * 0.35); g.fillText(a.yazi, -a.w / 2, f.boy * 0.35); g.restore(); }
      else { const x = y.kutu[0] + PAY, z = y.kutu[3] + PAY - f.boy * 0.27; g.strokeText(a.yazi, x, z); g.fillText(a.yazi, x, z); }
      if (++n % 12 === 0) yield;
    }
    K.simgeler = S; K.yazilar = Y;
  }

  // görünen simge ve yazı adayları; onem küçükse yerini o korur
  function yerlestir(K, ir, cevirK, gorunur) {
    const T = tema(), m = K.mpp, uzak = m > 60, orta = m > 22, S = [], A = [], adlar = new Map(); yaziTipleri();
    // o: { tur, x, z (dünya), boy, kucuk, onem, ad?, f?, yonem?, sinif?, renk?, sec?, … }
    const ekle = (o) => {
      if (!gorunur(o.x, o.z, o.x, o.z)) return null; const [x, y] = cevirK(o.x, o.z), s = { ...o, wx: o.x, wz: o.z, x, y };
      s.kutu = (boy) => simgeKutu(s.tur, x, y, boy); S.push(s); return s;
    };
    const g = gorevBul(), nh = secili ?? (navOku()?.hedef || null), k = ctx.kip.konum(), ayni = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;
    // canlı çizilenler (oyuncu oku, hedef iğnesi) burada yalnız yer tutar
    ekle({ tur: 'araba', x: k.x, z: k.z, boy: 22, onem: 1, zorunlu: true, gizli: true });
    if (nh) { const h = secili ? secili : nh; ekle({ tur: 'hedef', x: h.x, z: h.z, boy: 32, onem: 0, zorunlu: true, gizli: true, ad: h.ad, f: F.gorev, yonem: 1, yzorunlu: true }); }
    if (g && !(nh && ayni(g, nh, 25))) ekle({ tur: 'gorev', x: g.x, z: g.z, boy: 32, onem: 0, zorunlu: true, ad: g.yer, f: F.gorev, yonem: 0, yzorunlu: true, sec: () => gorevSecim(g) });
    if (ir) { const [ix, iz] = ir.at(-1), p = { x: ix, z: iz }; if (!ayni(p, g, 60) && !ayni(p, nh, 25)) ekle({ tur: 'is', ...p, boy: 26, onem: 1, zorunlu: true, vurgu: true, ad: 'İş hedefi', f: F.gorev, yonem: 2, yzorunlu: true, sec: () => ({ tur: 'is', simge: 'is', ad: 'İş hedefi', alt: 'Etkin işin son durağı', ...p }) }); }
    if (katman.araclar) {
      if (ctx.kip.aktifAd !== 'arac' && ctx.d?.surus) { const p = ctx.d.surus; ekle({ tur: 'araba', x: p.x, z: p.z, boy: 22, kucuk: 9, onem: 6, ad: m < 30 ? 'Araban' : null, f: F.durak, yonem: 8, sec: () => ({ tur: 'arac', simge: 'araba', ad: 'Araban', alt: 'Bıraktığın yerde', x: p.x, z: p.z }) }); }
      if (ctx.kip.aktifAd !== 'arazi' && ctx.arazi?.surus && araziVar()) { const p = ctx.arazi.surus; ekle({ tur: 'arazi', x: p.x, z: p.z, boy: 22, kucuk: 9, onem: 6, ad: m < 30 ? '4x4' : null, f: F.durak, yonem: 8, sec: () => ({ tur: 'arac', simge: 'arazi', ad: '4x4', alt: 'Bıraktığın yerde', x: p.x, z: p.z }) }); }
    }
    // dağlar: adı ve yüksekliği; aynı yerde durak varsa dokununca o seçilir, durak ayrıca çizilmez
    const dagda = new Set(), DL = duraklar();
    if (DOGU) for (const [ad, n] of [['Büyük Ağrı (5.137 m)', DAG_NOKTALAR.zirve], ['Küçük Ağrı', DAG_NOKTALAR.kucukAgriZirve], ['Tendürek (3.533 m)', TENDUREK_NOKTALAR.zirve]]) {
      const d = DL.find((q) => Math.hypot(q.x - n.x, q.z - n.z) < 120); if (d && katman.duraklar) dagda.add(d);
      ekle({ tur: 'zirve', x: n.x, z: n.z, boy: uzak ? 20 : 24, kucuk: 9, onem: 5, ad, f: F.durak, yonem: 5, sec: d ? () => durakSecim(d) : () => ({ tur: 'dag', simge: 'zirve', ad, x: n.x, z: n.z }) });
    }
    if (katman.duraklar) {
      for (const d of DL) {
        if (dagda.has(d) || !(Math.abs(d.x) < 8e5)) continue;
        const tur = durakTuru(d), ana = d.ilce || d.av || tur === 'kale' || tur === 'zirve', t = d.tesis || d.sofor; if (t && m > 45) continue;
        ekle({ tur, x: d.x, z: d.z, boy: uzak ? (ana ? 20 : 9) : orta ? 20 : 24, kucuk: 9, nokta: t ? 6 : 0, onem: ana ? 9 : t ? 14 : 11, ad: (t && m > 20) || (d.id === 'carsi' && m >= 22) ? null : d.ad.replace('Ağrı Dağı ', ''), f: F.durak, yonem: ana ? 10 : t ? 14 : 12, sinif: 'durak', sec: () => durakSecim(d) });
      }
      if (DOGU && m < 14) ekle({ tur: 'at', x: AT_YERI.eliYemlik.x, z: AT_YERI.eliYemlik.z, boy: 20, kucuk: 0, onem: 24, ad: 'At çiftliği', f: F.durak, yonem: 24, sec: () => ({ tur: 'yer', simge: 'at', ad: 'At çiftliği', alt: 'Atlar burada', x: AT_YERI.eliYemlik.x, z: AT_YERI.eliYemlik.z }) });
    }
    // iş yerleri (is-noktasi.js): kasabadakiler orta yakınlıkta, köy tahtaları yakında; işi açık olmayan soluk
    if (katman.isler && ctx.isNoktalari && m < 45) for (const n of ctx.isNoktalari.noktalar()) {
      const kas = n.tur === 'kasaba'; if ((!kas && m > 14) || !gorunur(n.x, n.z, n.x, n.z)) continue;
      ekle({ tur: 'is', x: n.x, z: n.z, boy: m < 14 ? 22 : 9, kucuk: kas ? 8 : 0, onem: kas ? 16 : 34, soluk: !ctx.isNoktalari.acikMi(n), ad: m < 14 ? n.ad : null, f: F.durak, yonem: kas ? 16 : 34, sec: () => isSecim(n) });
    }
    if (katman.benzin && m < 45) for (const y of benzinlikler) ekle({ tur: 'benzin', x: y.x, z: y.z, boy: m < 20 ? 22 : 9, kucuk: 8, nokta: 6, onem: 12, ad: m < 9 ? y.ad : null, f: F.yer, yonem: 26, sinif: 'yer', sec: () => yerSecim(y) });
    // köyler: uzakta nokta, yakında ev simgesi; büyük köyün adı önce
    if (katman.koyler) for (const q of ctx.koyler?.liste ?? []) { const b = 30 - Math.min(6, q.bina / 60), koy = q.tur === 'village'; ekle({ tur: koy ? 'koy' : 'mezra', x: q.x, z: q.z, boy: m < 14 ? 22 : koy ? 8 : 6.5, kucuk: m < 14 ? 8 : 0, onem: b, ad: q.ad, f: m < 8 ? F.koyYakin : m < 30 ? F.koy : F.koyUzak, renk: uzak ? T.soluk : T.yazi, yonem: b, sinif: 'koy', sec: () => koySecim(q) }); }
    if (katman.tarla && m < 60) for (const t of tarlaIsleri()) ekle({ tur: 'tarla', x: t.x, z: t.z, boy: m < 25 ? 22 : 9, kucuk: 8, onem: t.aktif ? 4 : 36, vurgu: !!t.aktif, ad: m < 14 ? `${t.ad ?? 'Tarla'} · ${t.donum ?? '?'} dönüm` : null, f: F.yer, yonem: t.aktif ? 7 : 36, sec: () => tarlaSecim(t) });
    if (katman.yerler && m < 3.5) for (const y of adliYerler) if (y.tur !== 'hizmet:fuel') { const o = 40 + (YER_ONEM[y.s[0]] ?? 7); ekle({ tur: y.s[0], x: y.x, z: y.z, boy: 20, kucuk: 7, onem: o, ad: m < 3 ? y.ad : null, f: F.yer, yonem: o, sinif: 'yer', sec: () => yerSecim(y) }); }
    simgeYerlestir(S, [], K.W, K.H);
    // yazı adayları ekran karesinde (kenarda yarım yazı kalmasın); gizlenen simgenin adı da yazılmaz
    const E = (b, yumusak) => [b[0] - PAY, b[1] - PAY, b[2] - PAY, b[3] - PAY, yumusak], ekranda = (s) => s.x > PAY - 4 && s.y > PAY - 4 && s.x < PAY + Wc + 4 && s.y < PAY + Hc + 4, engel = kaplananlar().slice();
    for (const s of S) {
      if (!s.son) continue; const kendi = E(s.yer, true); engel.push(kendi);
      if (!s.ad || !ekranda(s)) continue;
      const kd = kucuk(s.ad), es = adlar.get(kd); if (es?.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 150)) continue; if (es) es.push(s); else adlar.set(kd, [s]); // aynı adlı durak ve iş yeri yan yana: ad bir kez
      const f = s.f ?? F.durak; A.push({ yazi: s.ad, f, w: olc(f, s.ad) + 1, h: f.h, x: s.x - PAY, y: s.y - PAY, kutu: kendi, onem: s.yonem, zorunlu: !!s.yzorunlu, sinif: s.sinif, renk: s.renk ?? T.yazi, sec: s.sec });
    }
    if (m >= 22 && ILCE_MERKEZ) { const [x, y] = cevirK(ILCE_MERKEZ[0], ILCE_MERKEZ[1]); A.push({ yazi: ILCE_AD, f: F.sehir, w: olc(F.sehir, ILCE_AD) + 1, h: F.sehir.h, x: x - PAY, y: y - PAY, kutu: [x - PAY - 9, y - PAY - 9, x - PAY + 9, y - PAY + 9], onem: 3, renk: T.yazi }); }
    if (sehir && m > 0.9 && m < 22) for (const q of mahalleListesi(sehir)) { // mahalle adları: sınırının ortasında, büyük harf
      const [x, y] = cevirK(q.x, q.z), f = m < 6 ? F.mahB : m < 12 ? F.mahO : F.mahK; q.buyuk ??= q.ad.toLocaleUpperCase('tr-TR');
      A.push({ yazi: q.buyuk, f, w: olc(f, q.buyuk) + 1, h: f.h, x: x - PAY, y: y - PAY, kutu: [x - PAY - 1, y - PAY - 14, x - PAY + 1, y - PAY + 14], yonler: ['orta', 'alt', 'ust'], onem: m < 8 ? 20 : 13, renk: T.mahalle, sinif: 'mahalle' });
    }
    if (katman.yollar && m < 3.2) caddeAdaylari(K, T, A);
    const Y = yaziYerlestir(A, engel, Wc, Hc, { pay: uzak ? 6 : 4, enCok: Math.max(10, Math.round((Wc * Hc) / (uzak ? 13000 : orta ? 9000 : 5500))) });
    return { S: S.sort((a, b) => a.onem - b.onem), Y };
  }
  // cadde ve sokak adları yol boyunca, eğik; aynı ad 200 pikselden sık yazılmaz (gidiş ve geliş kolu ayrı çizgi)
  function caddeAdaylari(K, T, A) {
    yollariHazirla(); const m = K.mpp, kx = Wc / 2 - K.cx / m, ky = Hc / 2 - K.cz / m, x0 = -kx * m, z0 = -ky * m, x1 = x0 + Wc * m, z1 = z0 + Hc * m; let n = 0;
    for (let q = yolKutular.length - 1; q >= 0 && n < 260; q--) {
      const r = yolKutular[q], y = r.y, p = y.n; if (!y.ad || r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1) continue;
      const f = y.tur === 'ana' ? F.caddeAna : F.cadde, w = olc(f, y.ad) + 4, ara = Math.max(260, w * 2.4); let s = 0, hedef = w / 2 + 14, ax = p[0][0] / m + kx, ay = p[0][1] / m + ky;
      for (let i = 1; i < p.length; i++) {
        const bx = p[i][0] / m + kx, by = p[i][1] / m + ky, L = Math.hypot(bx - ax, by - ay) || 1;
        while (hedef <= s + L) {
          const t = (hedef - s) / L, px = ax + (bx - ax) * t, py = ay + (by - ay) * t; hedef += ara; if (px < 0 || py < 0 || px > Wc || py > Hc) continue;
          let aci = Math.atan2(by - ay, bx - ax); if (aci > Math.PI / 2) aci -= Math.PI; else if (aci < -Math.PI / 2) aci += Math.PI;
          A.push({ yazi: y.ad, f, w: w - 4, aci, x: px, y: py, parcalar: egikParcalar(px, py, aci, w, f.boy * 1.15), grup: y.ad, ara: 200, onem: y.tur === 'ana' ? 38 : y.tur === 'ara' ? 60 : 62, renk: T.cadde, sinif: 'cadde' }); n++;
        }
        s += L; ax = bx; ay = by;
      }
    }
  }

  // ---- ekrana koyma: katman (kaydırılmış / ölçeklenmiş) + canlı oyuncu oku, hedef iğnesi, ekran dışını gösteren oklar ----
  function goster() {
    if (!acik) return; gosterKirli = false;
    const g = cv.getContext('2d'), T = tema(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true;
    if (kenarAcik()) { g.fillStyle = T.bos; g.fillRect(0, 0, Wc, Hc); if (taban) { const [px, py] = cevir(taban.x0, taban.z0), s = taban.mpp / mpp; g.drawImage(taban.c, px, py, taban.c.width * s, taban.c.height * s); } }
    if (on) {
      const s = on.mpp / mpp; let px = (on.cx - cx) / mpp + Wc / 2 - (on.W / 2) * s, py = (on.cz - cz) / mpp + Hc / 2 - (on.H / 2) * s;
      if (s === 1) { px = Math.round(px * dpr) / dpr; py = Math.round(py * dpr) / dpr; } // tam piksele: kayarken yazı bulanmasın
      g.drawImage(on.c, px, py, (on.c.width / dpr) * s, (on.c.height / dpr) * s);
    }
    canliCiz(g, T); olcekYaz();
  }
  function canliCiz(g, T) {
    const k = ctx.kip.konum(), [px, py] = cevir(k.x, k.z), h = secili ?? navBilgi?.hedef ?? null;
    if (h) { const [hx, hy] = cevir(h.x, h.z); if (!kenarOku(g, hx, hy, simgeRenk('hedef'))) simgeDamga(g, 'hedef', hx, hy, { boy: 32, secili: !!secili }, dpr); }
    if (gorevYeri && !(h && Math.hypot(h.x - gorevYeri.x, h.z - gorevYeri.z) < 25)) kenarOku(g, ...cevir(gorevYeri.x, gorevYeri.z), simgeRenk('gorev'));
    if (kenarOku(g, px, py, T.vurgu)) return;
    g.save(); g.translate(px, py); g.rotate(Math.PI - (k.yon ?? 0)); g.lineJoin = 'round'; // oyuncu: yön oku
    g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9.5); g.lineTo(0, 4.5); g.lineTo(-9, 9.5); g.closePath(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fillStyle = T.vurgu; g.fill();
    g.restore();
  }
  // yer ekranın dışındaysa kenarda yönünü gösteren küçük ok (true: çizildi)
  function kenarOku(g, x, y, renk) {
    if (x >= -4 && y >= -4 && x <= Wc + 4 && y <= Hc + 34) return false;
    const dx = x - Wc / 2, dy = y - Hc / 2, s = Math.min((Wc / 2 - 24) / Math.abs(dx || 1e-6), (Hc / 2 - 24) / Math.abs(dy || 1e-6));
    g.save(); g.translate(Wc / 2 + dx * s, Hc / 2 + dy * s); g.rotate(Math.atan2(dy, dx)); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(15, 0); g.lineTo(3, -10); g.arc(0, 0, 10.5, -1.27, 1.27, true); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fillStyle = renk; g.fill(); g.beginPath(); g.arc(0, 0, 3.6, 0, 6.2832); g.fillStyle = '#fff'; g.fill();
    g.restore(); return true;
  }
  let olcekSon = '';
  function olcekYaz() { // ölçek çubuğu: yalnız değer değişince yazılır
    const hedefPx = 96, m = hedefPx * mpp, us = Math.pow(10, Math.floor(Math.log10(m))), adim = [1, 2, 5, 10].map((v) => v * us).filter((v) => v <= m).pop() ?? us, L = Math.round(adim / mpp), a = L + '|' + adim;
    if (a === olcekSon) return; olcekSon = a; olcekCizgi.style.width = L + 'px'; olcekYazi.textContent = MESAFE(adim);
  }

  // ---- döngü: yalnız iş varken çalışır (sürükleme, katman dilimi, kabartma dilimi) ----
  const iste = () => { if (acik && !raf) raf = requestAnimationFrame(dongu); };
  const oynadi = () => { sonHareket = performance.now(); gosterKirli = true; iste(); }; // görünüm değişti
  const yenile = () => { kirli = true; iste(); }; // içerik değişti (seçim, katman, rota)
  let gorevYeri = null;
  function dongu() {
    raf = 0; if (!acik) return;
    const durdu = performance.now() - sonHareket > 90; let surer = !durdu;
    // sürüklerken: önce eldeki katman kaydırılır; yenisi yalnız kenar açılınca ya da çok yakınlaşınca, dilim dilim
    if (!is && (kirli || (katmanFarkli() && (durdu || kenarAcik() || Math.abs(Math.log2(on.mpp / mpp)) > 0.8)))) { gorevYeri = gorevBul(); isBasla(); }
    if (gosterKirli) goster();
    if (is) { surer = true; if (isIlerle(MOB ? 5 : 7)) goster(); }
    else if (durdu && performance.now() - sonHareket > 200 && kabartmaIlerle(MOB ? 10 : 14)) surer = true;
    else if (durdu && (!taban || (!uzaktan() && !ortuyor(ayrinti)))) surer = true;
    if (surer || kirli) iste();
  }
  function hemenCiz(butce = 1e9) { // katmanı beklemeden (ilk açılış, deneme)
    if (!acik) return; if (is) { arka = is.K; is = null; } gorevYeri = gorevBul(); isBasla(); isIlerle(butce); goster(); iste();
  }

  // ---- dokunma: görünen simge ya da yazı → o yer; boşluk → işaretli yer. İki hızlı dokunuş yakınlaştırır (ilk dokunuşun hedefi geri alınır) ----
  function tikla(mx, my, pay = 16) {
    let en = null, enD = Infinity;
    for (const s of on?.simgeler ?? []) { if (!s.son || !s.sec) continue; const [px, py] = cevir(s.wx, s.wz), uc = Math.hypot(px - mx, py - my), d = s.tur === 'gorev' ? Math.min(uc, Math.hypot(px - mx, py - s.son * 0.86 - my)) : uc; if (d < Math.max(pay, s.son / 2 + 4) && d < enD) { enD = d; en = s.sec; } }
    if (!en && on) { // yazıya dokunuldu mu (yazı kutuları katmanın kendi ekranında)
      const [wx, wz] = geri(mx, my), lx = (wx - on.cx) / on.mpp + Wc / 2, ly = (wz - on.cz) / on.mpp + Hc / 2;
      for (const y of on.yazilar) { const q = y.kutu; if (q && y.aday.sec && lx > q[0] - 4 && lx < q[2] + 4 && ly > q[1] - 6 && ly < q[3] + 6) { en = y.aday.sec; break; } }
    }
    if (en) { sec(en()); return; }
    const [x, z] = geri(mx, my), h = Math.round(ctx.zemin.y(x, z)), M = sehir ? mahalleBul(sehir, x, z) : null;
    sec({ tur: 'nokta', simge: 'hedef', ad: 'İşaretli yer', alt: `${M ? M.tam + ' · ' : ''}rakım ${h.toLocaleString('tr-TR')} m`, x, z });
  }
  const imlecler = new Map(); let surukle = null, iki = null, hareket = 0, sonTik = null;
  const yerel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    try { cv.setPointerCapture(e.pointerId); } catch {}
    katmanEl.classList.remove('acik'); if (document.activeElement === ara) ara.blur();
    imlecler.set(e.pointerId, yerel(e)); if (imlecler.size === 1) hareket = 0;
    if (imlecler.size === 1) surukle = { p: yerel(e), cx, cz };
    if (imlecler.size === 2) { const [a, b] = [...imlecler.values()]; iki = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mpp, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cx, cz }; surukle = null; hareket = 99; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!imlecler.has(e.pointerId)) return;
    imlecler.set(e.pointerId, yerel(e));
    if (iki && imlecler.size >= 2) {
      const [a, b] = [...imlecler.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      cx = iki.cx; cz = iki.cz; mpp = iki.mpp; const [wx, wz] = geri(iki.m[0], iki.m[1]);
      mpp = iki.mpp * (iki.d / Math.max(10, d)); sinirla();
      cx = wx - (m[0] - Wc / 2) * mpp; cz = wz - (m[1] - Hc / 2) * mpp; sinirla(); hareket = 99; oynadi(); return;
    }
    if (surukle) {
      const p = yerel(e), dx = p[0] - surukle.p[0], dy = p[1] - surukle.p[1]; hareket = Math.max(hareket, Math.hypot(dx, dy));
      if (hareket > (e.pointerType === 'touch' ? 9 : 4)) { cv.classList.add('surukle'); cx = surukle.cx - dx * mpp; cz = surukle.cz - dy * mpp; sinirla(); oynadi(); }
    }
  });
  const birak = (e) => {
    const p = imlecler.get(e.pointerId); imlecler.delete(e.pointerId); cv.classList.remove('surukle');
    if (imlecler.size < 2) iki = null;
    if (imlecler.size === 0) {
      const parmak = e.pointerType === 'touch';
      if (surukle && hareket <= (parmak ? 9 : 4) && p && e.type === 'pointerup') {
        const t = performance.now();
        if (sonTik && t - sonTik.t < 320 && Math.hypot(sonTik.p[0] - p[0], sonTik.p[1] - p[1]) < 30) { if (sonTik.once) sec(sonTik.once); else vazgec(); sonTik = null; yakinlas(2, p[0], p[1]); }
        else { sonTik = { t, p, once: secili }; tikla(p[0], p[1], parmak ? 26 : 16); }
      }
      surukle = null;
    } else if (imlecler.size === 1) { const [q] = [...imlecler.values()]; surukle = { p: q, cx, cz }; }
  };
  cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [px, py] = yerel(e); yakinlas(Math.pow(1.0018, -e.deltaY), px, py); }, { passive: false });
  const dugmeBas = (e) => {
    const h = e.target.closest('button')?.dataset.h; if (!h) return;
    if (h !== 'katman') katmanEl.classList.remove('acik');
    if (h === 'arti') yakinlas(1.8); else if (h === 'eksi') yakinlas(1 / 1.8);
    else if (h === 'ben') { const k = ctx.kip.konum(); cx = k.x; cz = k.z; if (mpp > 20) mpp = 8; sinirla(); oynadi(); }
    else if (h === 'hepsi') { cx = (HARITA_SINIR.x0 + HARITA_SINIR.x1) / 2; cz = (HARITA_SINIR.z0 + HARITA_SINIR.z1) / 2; mpp = mppTum(); oynadi(); }
    else if (h === 'tema') temaSec(temaAdi() === 'gece' ? 'gunduz' : 'gece');
    else if (h === 'katman') katmanEl.classList.toggle('acik');
  };
  dugmeler.addEventListener('click', dugmeBas); katmanEl.addEventListener('click', dugmeBas);
  const tusDinle = (e) => { if (!acik || document.activeElement === ara) return; if (e.key === '+' || e.key === '=') yakinlas(1.5); else if (e.key === '-') yakinlas(1 / 1.5); };
  addEventListener('keydown', tusDinle);

  // etkin yol tarifi (kart kapalıyken aynı yerde): adı, kalan yol, "Bitir"
  function navDurum() {
    const d = navOku(); kaplama = null;
    if (!d || secili) { navEl.style.display = 'none'; return; }
    navYazi.textContent = `Yol tarifi: ${d.hedef.ad}${d.kalan != null ? ' · ' + MESAFE(d.kalan) : ''}`; navEl.style.display = 'flex';
  }

  // ---- ilçe / Ağrı ili anahtarı: il haritası (harita-il.js) ayrı dosyada; yüklenemezse anahtar görünmez ----
  let ilModul = null, ilSozu = null, ilHarita = null, ilceBaslik = null;
  const ilYukle = () => (ilSozu ??= import('./harita-il.js').then((m) => { if (typeof m.ilHaritasiKur !== 'function') throw new Error('ilHaritasiKur yok'); ilModul = m; gorunumEl.style.display = ''; kaplama = null; if (acik) yenile(); }).catch(() => { gorunumEl.style.display = 'none'; }));
  // il haritasından seçim: ilçe kimliği, kapı durağı ya da {x, z, ad} → ilçe haritasında o yere (kapıya) hedef
  const ilSec = (h) => {
    const p = typeof h === 'string' ? ilModul?.sonrakiKapi?.(h) ?? ILCE_KAPI_DURAK.find((d) => d.ilce === h) : h; gorunumSec('ilce');
    if (nokta(p)) sec(p.id ? durakSecim(p) : { tur: 'nokta', simge: 'kapi', ad: p.ad ?? 'İlçe kapısı', alt: p.not, x: p.x, z: p.z }, true);
  };
  function gorunumSec(ad) {
    const il = ad === 'il' && !!ilModul; if (il) { katmanEl.classList.remove('acik'); if (secili) vazgec(); }
    kutuEl.classList.toggle('ilGorunum', il); for (const b of gorunumEl.querySelectorAll('button')) b.classList.toggle('secili', (b.dataset.g === 'il') === il);
    ilEl.style.display = il ? 'block' : 'none'; const bas = baslikEl?.querySelector('b'); if (bas) { ilceBaslik ??= bas.textContent; bas.textContent = il ? "Ağrı'nın ilçeleri" : ilceBaslik; }
    try { if (il) { ilHarita ??= ilModul.ilHaritasiKur(ilEl, { ctx, sec: ilSec }); ilHarita?.ciz?.(); } else ilHarita?.kapat?.(); } catch (h) { console.warn('il haritası açılamadı', h); ilModul = null; gorunumEl.style.display = 'none'; if (il) gorunumSec('ilce'); return; }
    if (!il && acik) { navDurum(); yenile(); } // il haritası yol tarifi kurmuş olabilir
  }
  gorunumEl.addEventListener('click', (e) => { const g = e.target.closest('button')?.dataset.g; if (g) gorunumSec(g); });

  // ---- açılış: oyuncu ve hedef (yol tarifi, yoksa görev, yoksa iş) birlikte görünür; hedef yoksa oyuncunun çevresi ----
  let ilkAcilis = true, ilkAc = true;
  function acilisGorunumu() {
    const k = ctx.kip.konum(), ir = isRotasi(), h = navBilgi?.hedef ?? gorevYeri ?? (ir ? { x: ir.at(-1)[0], z: ir.at(-1)[1] } : null);
    if (h && sigdir([k, h])) { ilkAcilis = false; return; }
    const [px, py] = cevir(k.x, k.z), gorunen = px > 40 && py > 40 && px < Wc - 70 && py < Hc - 60;
    if (ilkAcilis || !gorunen) { cx = k.x; cz = k.z; mpp = Math.min(mppTum(), ilkAcilis ? (MOB ? 14 : 18) : mpp); }
    ilkAcilis = false; sinirla();
  }
  function ac() {
    if (kipSecEl && araziVar() && ![...kipSecEl.options].some((o) => o.value === 'arazi')) kipSecEl.add(new Option('4x4 ile git', 'arazi'));
    const _t0 = performance.now();
    acik = true; kok.style.display = 'flex'; ilYukle();
    if (ilkAc || dokunmatik() !== kok.classList.contains('hrDok')) { ilkAc = false; kok.classList.toggle('hrDok', dokunmatik()); listeAyarla(!dokunmatik()); } // telefonda liste kapalı başlar
    boyutla(); tabanIlerle(MOB ? 20 : 40);
    gorevYeri = gorevBul(); secimEl.style.display = 'none'; navDurum(); acilisGorunumu();
    if (listeAcikMi()) listeKur();
    hemenCiz(MOB ? 30 : 80);
    window.__haritaSure = Math.round(performance.now() - _t0); // deneme: açılış süresi (ms)
  }
  function kapat() {
    if (!acik) return;
    kartGizle(); eskiyeDon(); // "Yola çık" denmediyse seçim geçicidir (yolaCik önce onizleme'yi siler)
    if (kutuEl.classList.contains('ilGorunum')) gorunumSec('ilce');
    acik = false; kok.style.display = 'none'; katmanEl.classList.remove('acik'); if (raf) { cancelAnimationFrame(raf); raf = 0; }
    // bellek: büyük tuvaller harita kapalıyken durmasın (bütün ilçenin küçük resmi kalır, açılış onunla hemen görünür)
    for (const c of [cv, on?.c, arka?.c, is?.K.c, ayrinti?.c, ayrintiIs?.c, yedekTuval]) if (c) c.width = c.height = 0;
    on = arka = is = ayrinti = ayrintiIs = yedekTuval = null; boyutGecerli = false;
  }
  function acKapa() { if (acik) kapat(); else ac(); }
  addEventListener('resize', () => { boyutGecerli = false; if (acik) { boyutla(); sinirla(); if (is) { arka = is.K; is = null; } goster(); yenile(); } });

  // deneme kancası
  window.__harita = {
    gorunum: () => ({ cx, cz, mpp, Wc, Hc }),
    yakinlas: (o, px, py) => { yakinlas(o, px, py); goster(); },
    kaydir: (dx, dy) => { cx += dx * mpp; cz += dy * mpp; sinirla(); oynadi(); goster(); },
    tikla: (x, z) => { if (kirli || katmanFarkli() || is) hemenCiz(); const [px, py] = cevir(x, z); tikla(px, py); return secili; },
    ara: (q) => { ara.value = q; listeKur(); return [...listeEl.querySelectorAll('.durakBtn b')].map((b) => b.textContent); },
    ayrintiHazir: () => !!ayrinti && !ayrintiIs && ortuyor(ayrinti) && !is && !kirli,
    ciz: () => { const t = performance.now(); hemenCiz(); return performance.now() - t; }, // katmanın tamamı, tek seferde (ms)
    yerlesim: () => (on ? { mpp: on.mpp, pay: PAY, simgeler: on.simgeler, yazilar: on.yazilar } : null),
    sigdir, secili: () => secili, listeAyarla,
  };
  // telefon İşler ekranından: haritayı iş noktasına getirip seçer
  function noktaGoster(id) { const n = ctx.isNoktalari?.bul(id); if (!n) return false; if (!acik) ac(); sec(isSecim(n), true); return true; }
  return { acikMi: () => acik, ac, kapat, acKapa, noktaGoster };
}
