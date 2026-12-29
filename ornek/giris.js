// İlçe seçimi ve hikâyeli giriş (omurga işi 6).
//  - İlçe seçimi: Başla'da ve "İlçe değiştir"de Ağrı'nın şematik rota haritası (ilce-sema.js) ve yanında ilçe düğmeleri. Kilitli ilçe
//    (ilce-kilit.js) aynı ekranda açılır. İlk açılıştaki "Oyun nereden başlasın?" ayrı ekrandır: bas-soru.js.
//  - Giriş: ilçe ilk kez oynanırken, "Başla"dan sonra canlı sahnenin üstünde sinema şeritli birkaç kart (başlık, kısa
//    cümleler, ilk işler). Okuma süresi dolunca kendiliğinden, tıkla / Enter ile hemen ilerler; son kartta "Yola çık" beklenir.
//    "Geç" ile atlanır; bir kez gösterilir (localStorage). Görünüş: ekran-menu.css.
// GİRİŞ METNİ GEÇİCİDİR: senaryoyu kullanıcı yazacak. Yalnız GIRIS nesnesini değiştirmek yeter (ilçe başına bir kayıt).

import { ILCE } from './ilce.js';
import { ILCE_UCRET, ilceAcikMi } from './ilce-kilit.js';
import { ILCELER, KILIT_SIMGE, enYakinIlce, haritaSvg, ilceBul, tl } from './ilce-sema.js';
export { ILCELER }; // harita-il.js konumları buradan alır
export const ILCE_VARSAYILAN = 'dogubayazit';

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

// Menü panelinde ilçe seçimi. sec.ilce yazılır; devam(): seçilen ilçeye git (ya da açık ilçede başla); geri(): menüye dön.
// uyari: yarım kalacak iş varsa kartta yazan cümle. Kilitli ilçe (ilce-kilit.js) burada açılır: para() bakiye, al(id) öder ve açar.
export function ilceSecimCiz(altEl, sec, { devam, geri = null, uyari = '', yeni = false, para = () => 0, al = () => false }) { // yeni: açılıştaki "Başla"nın ilk adımı
  let secili = ilceBul(sec.ilce) ? sec.ilce : ILCE_VARSAYILAN, acildi = null;
  const ciz = () => {
    const q = ilceBul(secili), burada = q.id === ILCE, acik = ilceAcikMi(q.id), eksik = acik ? 0 : Math.max(0, ILCE_UCRET - para());
    const not = acik ? (acildi === q.id ? 'Artık hep açık' : (!burada && uyari) || `${q.not} · ${q.koy} köy`) : eksik ? `${tl(eksik)} daha biriktir` : 'Bir kez ödenir, hep açık kalır';
    altEl.innerHTML = `<div class="menuBaslik">${geri ? '<button type="button" class="menuGeri" id="menuGeri">Geri</button>' : ''}<h3>${yeni ? 'İlçe seç' : 'İlçe değiştir'}</h3></div>`
      + `<div class="ilceSecim">${haritaSvg(secili)}<div class="ilceListe">${ILCELER.map((v) => { const a = ilceAcikMi(v.id); return `<button type="button" data-ilce="${v.id}" class="${v.id === secili ? 'etkin' : ''}${a ? '' : ' kilitli'}"${a ? '' : ` aria-label="${v.ad}, kilitli"`}><span>${v.ad}</span>${a ? '' : KILIT_SIMGE}</button>`; }).join('')}</div></div>`
      + `<div class="ilceAlt"><div class="ilceKart${acik ? '' : ' kilitli'}"><div><b>${q.ad}</b><span>${not}</span></div><i>${!acik ? 'Kilitli' : acildi === q.id ? 'Açıldı' : burada ? (yeni ? 'Hazır' : 'Buradasın') : 'Yüklenecek'}</i></div>`
      + `<button type="button" id="ilceDevam" class="basBasla"${eksik ? ' disabled' : ''}>${!acik ? `Aç · ${tl(ILCE_UCRET)}` : burada || yeni ? 'Devam' : 'Buraya git'}</button></div>`;
    const svg = altEl.querySelector('#ilceHarita');
    svg?.addEventListener('click', (e) => { const id = enYakinIlce(svg, e); if (id && id !== secili) { secili = id; ciz(); } });
    for (const b of altEl.querySelectorAll('.ilceListe button')) b.addEventListener('click', () => { secili = b.dataset.ilce; ciz(); });
    altEl.querySelector('#menuGeri')?.addEventListener('click', geri);
    altEl.querySelector('#ilceDevam')?.addEventListener('click', () => {
      if (!ilceAcikMi(secili)) { if (al(secili)) acildi = secili; ciz(); return; } // önce açılır; gitmek ikinci basış
      sec.ilce = secili; devam();
    });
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
