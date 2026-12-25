// İlçe seçimi ve hikâyeli giriş (omurga işi 6).
//  - İlçe seçimi: açılış menüsünde "İlçe değiştir"e basınca Ağrı'nın şematik rota haritası (sekiz ilçe merkezi gerçek enlem/boylamla,
//    aralarında ana yollar, Ağrı Dağı) ve yanında ilçe düğmeleri. Sınır çizgisi çizilmez (şema).
//  - Giriş: ilçe ilk kez oynanırken, "Başla"dan sonra canlı sahnenin üstünde sinema şeritli birkaç kart (başlık, kısa
//    cümleler, ilk işler). Okuma süresi dolunca kendiliğinden, tıkla / Enter ile hemen ilerler; son kartta "Yola çık" beklenir.
//    "Geç" ile atlanır; bir kez gösterilir (localStorage). Görünüş: ekran-menu.css.
// GİRİŞ METNİ GEÇİCİDİR: senaryoyu kullanıcı yazacak. Yalnız GIRIS nesnesini değiştirmek yeter (ilçe başına bir kayıt).

import { ILCE } from './ilce.js';
export const ILCE_VARSAYILAN = 'dogubayazit';
// enlem, boylam: ilçe merkezleri. acik: oynanabilir. not: yalnız emin olunan bir özellik (bilinmiyorsa boş)
export const ILCELER = [
  { id: 'eleskirt', ad: 'Eleşkirt', e: 39.80, b: 42.67, acik: true, not: '' },
  { id: 'merkez', ad: 'Ağrı Merkez', e: 39.72, b: 43.05, acik: true, not: 'İl merkezi · Murat Nehri' },
  { id: 'hamur', ad: 'Hamur', e: 39.61, b: 42.99, acik: true, not: '' },
  { id: 'tutak', ad: 'Tutak', e: 39.54, b: 42.78, acik: true, not: 'Murat Nehri kıyısı' },
  { id: 'patnos', ad: 'Patnos', e: 39.23, b: 42.87, acik: true, not: 'Süphan Dağı\'nın eteği' },
  { id: 'taslicay', ad: 'Taşlıçay', e: 39.63, b: 43.38, acik: true, not: 'Balık Gölü · Murat Nehri' },
  { id: 'diyadin', ad: 'Diyadin', e: 39.54, b: 43.67, acik: true, not: 'Kaplıcalar · Murat Kanyonu · Meya Mağaraları' },
  { id: 'dogubayazit', ad: 'Doğubayazıt', e: 39.55, b: 44.08, acik: true, not: 'İshak Paşa Sarayı · Ağrı Dağı · 84 köy' },
];
const YOLLAR = [ // şematik ana yollar (ilçe merkezlerini bağlar)
  { ana: true, n: ['eleskirt', 'merkez', 'taslicay', 'diyadin', 'dogubayazit', [39.40, 44.39]] }, // doğu-batı ana yol, sınır kapısına
  { n: ['merkez', 'hamur', 'tutak', 'patnos'] },
];
const AGRI_DAGI = { e: 39.70, b: 44.30 };

export const GIRIS = {
  dogubayazit: {
    ust: 'Ağrı',
    baslik: 'Doğubayazıt',
    alt: 'Ağrı Dağı\'nın eteğinde, sınırın kıyısında',
    kartlar: [
      'Elinde eski bir taksi var. Cebinde para yok.',
      'Çalış, para biriktir. Her yeni araç yeni bir iş açar.',
      'Taksi, taşıma ve av kendi yerinde başlar. Kurye işini telefondan alırsın.',
    ],
    ilkIsler: [
      ['Taksi durağı', 'Müşteriyi al, istediği yere götür'],
      ['Kurye', 'Telefonu aç, yakındaki paketi adresine götür'],
      ['Köy seferi', 'Taksiyle yakın bir köye yolcu götür'],
    ],
  },
};

const GIRIS_ANAHTAR = 'agrida_giris_v1';
const girisOku = () => { try { return JSON.parse(localStorage.getItem(GIRIS_ANAHTAR) ?? '{}') ?? {}; } catch { return {}; } };
export const girisGorulduMu = (ilce) => !GIRIS[ilce] || !!girisOku()[ilce];
const girisYaz = (ilce) => { try { localStorage.setItem(GIRIS_ANAHTAR, JSON.stringify({ ...girisOku(), [ilce]: true })); } catch {} };

// ---- şematik harita (SVG) ----
const W = 400, H = 226, B0 = 42.42, B1 = 44.5, E0 = 39.08, E1 = 39.98;
const X = (b) => 18 + ((b - B0) / (B1 - B0)) * (W - 36), Y = (e) => H - 22 - ((e - E0) / (E1 - E0)) * (H - 44);
const ilceBul = (id) => ILCELER.find((q) => q.id === id);
function haritaSvg(secili) {
  const nokta = (n) => (typeof n === 'string' ? [X(ilceBul(n).b), Y(ilceBul(n).e)] : [X(n[1]), Y(n[0])]);
  const yollar = YOLLAR.map((y) => `<polyline class="yol${y.ana ? ' ana' : ''}" points="${y.n.map((n) => nokta(n).map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const dx = X(AGRI_DAGI.b), dy = Y(AGRI_DAGI.e);
  const dag = `<polygon class="dag" points="${dx - 20},${dy + 12} ${dx - 3},${dy - 15} ${dx + 5},${dy - 4} ${dx + 11},${dy - 9} ${dx + 22},${dy + 12}"/>`
    + `<polygon class="dagKar" points="${dx - 8.5},${dy - 6} ${dx - 3},${dy - 15} ${dx + 1.5},${dy - 9} ${dx - 2},${dy - 6.5} ${dx - 5},${dy - 8}"/>`
    + `<text class="kucuk" x="${dx}" y="${dy - 20}" text-anchor="middle">Ağrı Dağı · 5.137 m</text>`; // yazı dağın üstünde (altı ilçe adına çarpıyordu)
  const ilceler = ILCELER.map((q) => {
    const x = X(q.b), y = Y(q.e), ustte = q.id === 'hamur' || q.id === 'tutak' ? false : q.e > 39.5;
    return `<g class="ilce${q.acik ? ' acik' : ''}${q.id === secili ? ' secili' : ''}" data-ilce="${q.id}">`
      + `<circle class="dokun" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17"/><circle class="halka" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>`
      + `<circle class="nokta" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${q.acik ? 5.5 : 4}"/>`
      + `<text x="${x.toFixed(1)}" y="${(y + (ustte ? -11 : 16)).toFixed(1)}" text-anchor="middle">${q.ad}</text></g>`;
  }).join('');
  const sx = X(44.39), sy = Y(39.40);
  return `<svg id="ilceHarita" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ağrı ilçeleri">${yollar}${dag}`
    + `<text class="kucuk" x="${(sx - 4).toFixed(1)}" y="${(sy + 12).toFixed(1)}" text-anchor="end">Sınır kapısı</text>${ilceler}</svg>`;
}

// Menü panelinde ilçe seçimi. sec.ilce yazılır; devam(): seçilen ilçeye git (ya da açık ilçede başla); geri(): menüye dön.
// uyari: yarım kalacak iş varsa kartta yazan cümle. Haritada en yakın ilçe seçilir: merkezler sık, parmak tam denk gelmez.
export function ilceSecimCiz(altEl, sec, { devam, geri = null, uyari = '', yeni = false }) { // yeni: açılıştaki "Başla"nın ilk adımı
  let secili = ilceBul(sec.ilce) ? sec.ilce : ILCE_VARSAYILAN;
  const enYakin = (svg, e) => {
    const m = svg.getScreenCTM?.(); if (!m || !e.clientX) return null;
    const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
    let en = null, enD = 42;
    for (const q of ILCELER) { const d = Math.hypot(X(q.b) - x, Y(q.e) - y); if (d < enD) { enD = d; en = q.id; } }
    return en;
  };
  const ciz = () => {
    const q = ilceBul(secili), burada = q.id === ILCE;
    altEl.innerHTML = `<div class="menuBaslik">${geri ? '<button type="button" class="menuGeri" id="menuGeri">Geri</button>' : ''}<h3>${yeni ? 'İlçe seç' : 'İlçe değiştir'}</h3></div>`
      + `<div class="ilceSecim">${haritaSvg(secili)}<div class="ilceListe">${ILCELER.map((v) => `<button type="button" data-ilce="${v.id}" class="${v.id === secili ? 'etkin' : ''}"${v.acik ? '' : ' disabled'}>${v.ad}</button>`).join('')}</div></div>`
      + `<div class="ilceAlt"><div class="ilceKart${q.acik ? '' : ' kilitli'}"><div><b>${q.ad}</b><span>${q.acik ? (!burada && uyari) || q.not : (q.not ? q.not + ' · ' : '') + 'Bu ilçe henüz hazır değil'}</span></div><i>${q.acik ? (burada ? (yeni ? 'Hazır' : 'Buradasın') : 'Yüklenecek') : 'Yakında'}</i></div>`
      + `<button type="button" id="ilceDevam" class="basBasla"${q.acik ? '' : ' disabled'}>${q.acik ? (burada || yeni ? 'Devam' : 'Buraya git') : 'Yakında'}</button></div>`;
    const svg = altEl.querySelector('#ilceHarita');
    svg?.addEventListener('click', (e) => { const id = enYakin(svg, e) ?? e.target.closest?.('.ilce')?.dataset.ilce; if (id && id !== secili) { secili = id; ciz(); } });
    for (const b of altEl.querySelectorAll('.ilceListe button')) b.addEventListener('click', () => { secili = b.dataset.ilce; ciz(); });
    altEl.querySelector('#menuGeri')?.addEventListener('click', geri);
    altEl.querySelector('#ilceDevam')?.addEventListener('click', () => { if (!ilceBul(secili).acik) return; sec.ilce = secili; devam(); });
  };
  ciz();
}

// İlçenin girişini göster; bitince (ya da atlanınca) bitince() çağrılır. Giriş tanımı yoksa hemen çağrılır.
export function girisGoster(ilce, bitince) {
  const G = GIRIS[ilce];
  if (!G) { bitince(); return; }
  const isler = G.ilkIsler ?? [];
  const sayfalar = [
    `<div class="girisUst">${G.ust}</div><div class="girisBaslik">${G.baslik}</div><div class="girisCizgi"></div><div class="girisAlt">${G.alt}</div>`,
    ...(G.kartlar ?? []).map((k) => `<div class="girisYazi">${k}</div>`),
    ...(isler.length ? [`<div class="girisUst">İlk işlerin</div><div class="girisListe">${isler.map(([ad, ne], i) => `<div><em>${i + 1}</em><b>${ad}</b><span>${ne}</span></div>`).join('')}</div>`] : []),
  ];
  sayfalar[sayfalar.length - 1] += '<button type="button" class="girisDugme">Yola çık</button>';
  const el = document.createElement('div'); el.id = 'girisPerde';
  el.innerHTML = '<button type="button" id="girisGec">Geç</button><div id="girisIc"></div><div id="girisSira"></div><div id="girisIpucu"></div>';
  document.body.appendChild(el);
  const ic = el.querySelector('#girisIc'), sira = el.querySelector('#girisSira'), ipucu = el.querySelector('#girisIpucu');
  let i = 0, bitti = false, sayac = 0;
  const ciz = () => {
    ic.innerHTML = sayfalar[i];
    clearTimeout(sayac); // okuma süresi: 2,2 sn + harf başına 65 ms (yavaş okuyan da yetişsin); son kart bekler
    if (i < sayfalar.length - 1) sayac = setTimeout(ileri, 2200 + (ic.textContent?.length ?? 0) * 65);
    ic.classList.remove('gir'); void ic.offsetWidth; ic.classList.add('gir');
    sira.innerHTML = sayfalar.map((_, k) => `<u class="${k <= i ? 'dolu' : ''}"></u>`).join('');
    ipucu.textContent = i < sayfalar.length - 1 ? (document.documentElement.classList.contains('dok-acik') ? 'Devam: dokun' : 'Devam: tıkla ya da Enter') : '';
  };
  const bitir = () => {
    if (bitti) return; bitti = true; clearTimeout(sayac);
    girisYaz(ilce); removeEventListener('keydown', tus, true); el.remove(); bitince();
  };
  function ileri() { if (i >= sayfalar.length - 1) bitir(); else { i++; ciz(); } }
  function tus(e) { // menünün Enter kısayolundan önce yakalanır
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); ileri(); }
    else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); bitir(); }
  }
  addEventListener('keydown', tus, true);
  el.addEventListener('click', (e) => { if (e.target.closest('#girisGec')) bitir(); else ileri(); });
  ciz();
}
