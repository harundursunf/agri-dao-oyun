// İlçe seçimi ve hikâyeli giriş (omurga işi 6).
//  - İlçe seçimi: açılış menüsünde "Oyna"ya basınca Ağrı'nın şematik rota haritası (sekiz ilçe merkezi gerçek enlem/boylamla,
//    aralarında ana yollar, Ağrı Dağı). Şimdilik yalnız Doğubayazıt açık; öbürleri "yakında". Sınır çizgisi çizilmez (şema).
//  - Giriş: ilçe ilk kez oynanırken, "Başla"dan sonra canlı sahnenin üstünde sinema şeritli birkaç kart (başlık, kısa
//    cümleler, ilk işler). Tıkla / Enter ile ilerler, "Geç" ile atlanır; bir kez gösterilir (localStorage).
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
      'İşler haritada ve telefonda görünür. Almak için yerine gitmen gerekir.',
    ],
    ilkIsler: [
      ['Taksi durağı', 'Müşteriyi al, istediği yere götür'],
      ['Çay ocağı', 'Çarşıdaki dükkânlara çay taşı'],
      ['Köy seferi', 'Taksiyle yakın bir köye yolcu götür'],
    ],
  },
};

const GIRIS_ANAHTAR = 'agrida_giris_v1';
const girisOku = () => { try { return JSON.parse(localStorage.getItem(GIRIS_ANAHTAR) ?? '{}') ?? {}; } catch { return {}; } };
export const girisGorulduMu = (ilce) => !GIRIS[ilce] || !!girisOku()[ilce];
const girisYaz = (ilce) => { try { localStorage.setItem(GIRIS_ANAHTAR, JSON.stringify({ ...girisOku(), [ilce]: true })); } catch {} };

function stil() {
  if (document.getElementById('girisStil')) return;
  const s = document.createElement('style'); s.id = 'girisStil';
  s.textContent = `
#ilceHarita { display: block; width: 100%; height: auto; margin: 2px 0 10px; border-radius: 3px; border: 1px solid rgba(255, 255, 255, 0.1);
  background: radial-gradient(120% 90% at 78% 30%, rgba(245, 176, 65, 0.10), rgba(255, 255, 255, 0.02) 55%), rgba(255, 255, 255, 0.03); }
#ilceHarita .yol { fill: none; stroke: rgba(244, 241, 234, 0.26); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 4; }
#ilceHarita .yol.ana { stroke: rgba(245, 176, 65, 0.6); stroke-width: 2.2; stroke-dasharray: none; }
#ilceHarita .dag { fill: rgba(244, 241, 234, 0.16); stroke: rgba(244, 241, 234, 0.5); stroke-width: 1; stroke-linejoin: round; }
#ilceHarita .dagKar { fill: rgba(255, 255, 255, 0.85); }
#ilceHarita text { font: 600 8.5px var(--yazi); letter-spacing: 0.08em; text-transform: uppercase; fill: rgba(244, 241, 234, 0.55); pointer-events: none; }
#ilceHarita text.kucuk { font-size: 7px; fill: rgba(244, 241, 234, 0.42); }
#ilceHarita .ilce { cursor: pointer; }
#ilceHarita .ilce .dokun { fill: transparent; }
#ilceHarita .ilce .nokta { fill: #70737b; stroke: rgba(0, 0, 0, 0.65); stroke-width: 1; }
#ilceHarita .ilce.acik .nokta { fill: var(--alt); }
#ilceHarita .ilce.acik text { fill: #fff; font-weight: 700; font-size: 10px; }
#ilceHarita .ilce .halka { fill: none; stroke: transparent; stroke-width: 1.4; }
#ilceHarita .ilce.secili .halka { stroke: rgba(244, 241, 234, 0.75); }
#ilceHarita .ilce.secili.acik .halka { stroke: var(--alt); animation: ilceNabiz 1.9s ease-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes ilceNabiz { 0% { transform: scale(0.7); opacity: 1; } 100% { transform: scale(1.9); opacity: 0; } }
.ilceKart { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin: 0 0 12px; padding: 10px 12px; background: rgba(255, 255, 255, 0.05); border-left: 2px solid var(--alt); border-radius: 2px; }
.ilceKart.kilitli { border-left-color: rgba(255, 255, 255, 0.3); }
.ilceKart b { display: block; font: 700 22px var(--yaziDar); letter-spacing: 0.08em; text-transform: uppercase; color: #fff; line-height: 1.1; }
.ilceKart span { display: block; margin-top: 3px; font: 500 12.5px var(--yazi); color: var(--mut); }
.ilceKart i { flex: none; font: 700 10px var(--yazi); font-style: normal; letter-spacing: 0.16em; text-transform: uppercase; padding: 4px 8px; border-radius: 2px; background: var(--alt); color: #15110a; }
.ilceKart.kilitli i { background: rgba(255, 255, 255, 0.14); color: var(--mut); }
.basBasla:disabled { opacity: 0.4; cursor: default; }
@media (max-height: 480px) { /* telefon (yatay): harita kısalır, kart sıkışır; Devam düğmesi kartı örtmesin */
  #ilceHarita { max-height: 31vh; margin-bottom: 7px; } .ilceKart { padding: 6px 10px; margin-bottom: 8px; } .ilceKart b { font-size: 17px; } .ilceKart span { font-size: 11.5px; margin-top: 1px; }
}

#girisPerde { position: fixed; inset: 0; z-index: 400; display: flex; align-items: flex-end; cursor: pointer; user-select: none; -webkit-user-select: none;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.82) 0%, rgba(0, 0, 0, 0.35) 42%, rgba(0, 0, 0, 0.1) 70%); animation: girisAc 0.6s ease-out both; }
#girisPerde::before, #girisPerde::after { content: ''; position: absolute; left: 0; right: 0; height: 9vh; background: #000; }
#girisPerde::before { top: 0; } #girisPerde::after { bottom: 0; }
#girisIc { position: relative; z-index: 1; width: 100%; box-sizing: border-box; padding: 0 7vw 17vh; color: var(--fg); text-shadow: 0 2px 14px rgba(0, 0, 0, 0.8); }
#girisIc.gir { animation: girisKart 0.55s ease-out both; }
@keyframes girisAc { from { opacity: 0; } to { opacity: 1; } }
@keyframes girisKart { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.girisUst { font: 700 clamp(11px, 1.3vw, 15px) var(--yazi); letter-spacing: 0.42em; text-transform: uppercase; color: var(--alt); }
.girisBaslik { margin: 4px 0 0; font: 700 clamp(40px, 8.4vw, 104px) var(--yaziDar); letter-spacing: 0.06em; text-transform: uppercase; line-height: 0.98; color: #fff; }
.girisCizgi { width: clamp(60px, 9vw, 120px); height: 3px; margin: 14px 0 12px; background: var(--alt); }
.girisAlt { font: 500 clamp(14px, 1.9vw, 22px) var(--yazi); letter-spacing: 0.04em; color: var(--mut); }
.girisYazi { max-width: 26em; font: 600 clamp(19px, 2.7vw, 34px) var(--yazi); line-height: 1.3; color: #fff; }
.girisListe { display: grid; gap: 10px; max-width: 34em; margin-top: 12px; }
.girisListe div { display: grid; grid-template-columns: auto 1fr; column-gap: 14px; align-items: center; padding: 10px 14px; background: rgba(8, 9, 12, 0.66); border-left: 2px solid var(--alt); border-radius: 2px; }
.girisListe em { grid-row: span 2; font: 700 clamp(20px, 2.6vw, 30px) var(--yaziDar); font-style: normal; color: var(--alt); }
.girisListe b { font: 700 clamp(14px, 1.7vw, 19px) var(--yaziDar); letter-spacing: 0.1em; text-transform: uppercase; color: #fff; }
.girisListe span { font: 500 clamp(12px, 1.4vw, 15px) var(--yazi); color: var(--mut); }
.girisDugme { display: inline-block; margin-top: 16px; padding: 11px 30px; background: var(--alt); color: #15110a; border: 0; border-radius: 3px; font: 700 clamp(14px, 1.6vw, 18px) var(--yaziDar); letter-spacing: 0.18em; text-transform: uppercase; cursor: pointer; text-shadow: none; }
#girisGec { position: absolute; z-index: 2; top: calc(9vh + 12px); right: 4vw; background: rgba(8, 9, 12, 0.6); color: var(--mut); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 3px; padding: 6px 14px; font: 700 11px var(--yazi); letter-spacing: 0.2em; text-transform: uppercase; cursor: pointer; }
#girisIpucu { position: absolute; z-index: 2; right: 4vw; bottom: calc(9vh + 14px); font: 600 11px var(--yazi); letter-spacing: 0.2em; text-transform: uppercase; color: var(--mut); }
#girisSira { position: absolute; z-index: 2; left: 7vw; bottom: calc(9vh + 16px); display: flex; gap: 6px; }
#girisSira u { width: 22px; height: 3px; background: rgba(255, 255, 255, 0.25); text-decoration: none; }
#girisSira u.dolu { background: var(--alt); }`;
  document.head.appendChild(s);
}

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

// Açılış menüsünün yan panelinde ilçe seçimi. sec.ilce yazılır; devam(): sonraki adım (gün saati, mevsim…)
export function ilceSecimCiz(altEl, sec, { devam }) {
  stil();
  let secili = ilceBul(sec.ilce) ? sec.ilce : ILCE_VARSAYILAN;
  const ciz = () => {
    const q = ilceBul(secili);
    altEl.innerHTML = '<h3>İlçeni seç</h3>' + haritaSvg(secili)
      + `<div class="ilceKart${q.acik ? '' : ' kilitli'}"><div><b>${q.ad}</b><span>${q.acik ? q.not : (q.not ? q.not + ' · ' : '') + 'Bu ilçe henüz hazır değil'}</span></div><i>${q.acik ? (q.id === ILCE ? 'Açık' : 'Yüklenecek') : 'Yakında'}</i></div>`
      + `<button type="button" id="ilceDevam" class="basBasla"${q.acik ? '' : ' disabled'}>${q.acik ? 'Devam' : 'Yakında'}</button>`;
    for (const g of altEl.querySelectorAll('#ilceHarita .ilce')) g.addEventListener('click', () => { secili = g.dataset.ilce; ciz(); });
    altEl.querySelector('#ilceDevam')?.addEventListener('click', () => { if (!ilceBul(secili).acik) return; sec.ilce = secili; devam(); });
  };
  ciz();
}

// İlçenin girişini göster; bitince (ya da atlanınca) bitince() çağrılır. Giriş tanımı yoksa hemen çağrılır.
export function girisGoster(ilce, bitince) {
  const G = GIRIS[ilce];
  if (!G) { bitince(); return; }
  stil();
  const sayfalar = [
    `<div class="girisUst">${G.ust}</div><div class="girisBaslik">${G.baslik}</div><div class="girisCizgi"></div><div class="girisAlt">${G.alt}</div>`,
    ...G.kartlar.map((k) => `<div class="girisYazi">${k}</div>`),
    `<div class="girisUst">İlk işlerin</div><div class="girisListe">${G.ilkIsler.map(([ad, ne], i) => `<div><em>${i + 1}</em><b>${ad}</b><span>${ne}</span></div>`).join('')}</div><button type="button" class="girisDugme">Yola çık</button>`,
  ];
  const el = document.createElement('div'); el.id = 'girisPerde';
  el.innerHTML = '<button type="button" id="girisGec">Geç</button><div id="girisIc"></div><div id="girisSira"></div><div id="girisIpucu"></div>';
  document.body.appendChild(el);
  const ic = el.querySelector('#girisIc'), sira = el.querySelector('#girisSira'), ipucu = el.querySelector('#girisIpucu');
  let i = 0, bitti = false;
  const ciz = () => {
    ic.innerHTML = sayfalar[i];
    ic.classList.remove('gir'); void ic.offsetWidth; ic.classList.add('gir');
    sira.innerHTML = sayfalar.map((_, k) => `<u class="${k <= i ? 'dolu' : ''}"></u>`).join('');
    ipucu.textContent = i < sayfalar.length - 1 ? 'Devam: dokun ya da Enter' : '';
  };
  const bitir = () => {
    if (bitti) return; bitti = true;
    girisYaz(ilce); removeEventListener('keydown', tus, true); el.remove(); bitince();
  };
  const ileri = () => { if (i >= sayfalar.length - 1) bitir(); else { i++; ciz(); } };
  function tus(e) { // menünün Enter kısayolundan önce yakalanır
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); ileri(); }
    else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); bitir(); }
  }
  addEventListener('keydown', tus, true);
  el.addEventListener('click', (e) => { if (e.target.closest('#girisGec')) bitir(); else ileri(); });
  ciz();
}
