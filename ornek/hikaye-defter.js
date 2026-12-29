// Hikâyenin ekranı: defter paneli (sekiz ilçe, sekiz söz, imzalar, ilçenin görevleri), telefon konuşması, yolda alt yazı, yedek hedef kartı,
// görev bitti kartı. Oyun kuralı yok: ne gösterileceğini hikaye.js söyler. Görünüş hikaye.css'tedir.
//   defterKur({ veri, komut, klavye }) → { kart, oran, altyazi, telefon, bitti, ac, kapat, acikMi, guncelle, dugmeYerlestir }
//   veri(): motor.defter() + acik(ilce): ilçe oyuncuya açık mı · komut(ad, id): 'birak' | 'dene' | 'ara' | 'surdur' | 'sec'
import { konusmaYuru } from './hikaye-motor.js';

// sekiz söz (defterin sayfası). Kişilerin asıl içeriği hikaye-<ilçe>.js'te; burada yalnız defterde yazan tek satır
export const SOZLER = [
  ['dogubayazit', 'Doğubayazıt', 'Apo', 'Yayladaki sürüye kışlık saman'],
  ['merkez', 'Ağrı Merkez', 'Gülizar Abla', 'Yirmi yıldır bekleyen bavulun sahibi'],
  ['diyadin', 'Diyadin', 'Hıdır Emmi', 'Dizi ağrıyan arkadaşlar kaplıcaya'],
  ['taslicay', 'Taşlıçay', 'Sülo', 'Balık bozulmadan çarşıya'],
  ['eleskirt', 'Eleşkirt', 'Karcı Yusuf', 'Kış gelince kapanan köye erzak'],
  ['hamur', 'Hamur', 'Bese Nine', 'Kilimdeki yerler misafire gösterilecek'],
  ['tutak', 'Tutak', 'Sait Usta', 'Davulcu düğüne vaktinde varacak'],
  ['patnos', 'Patnos', 'Mirza', 'Eksik tartılmış borç kapanacak'],
];
const TEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.6 1.6a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3 6.2 2 2 0 0 1 5 4Z"/></svg>';
const DEFTER = '<svg viewBox="0 0 24 24"><path d="M6 3h12v18H6zM6 7H4M6 12H4M6 17H4M10 8h5M10 12h5"/></svg>';
const TL = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
const el = (ad, ic = {}, ...cocuk) => { const e = document.createElement(ad); for (const k in ic) { if (k === 'sinif') e.className = ic[k]; else if (k === 'yazi') e.textContent = ic[k]; else if (k === 'bas') e.addEventListener('click', ic[k]); else e.setAttribute(k, ic[k]); } e.append(...cocuk.filter(Boolean)); return e; };

export function defterKur({ veri, komut, klavye = () => true } = {}) {
  if (!document.getElementById('hikayeCss')) document.head.appendChild(el('link', { id: 'hikayeCss', rel: 'stylesheet', href: new URL('./hikaye.css', import.meta.url).href }));
  const B = document.body, yaz = (e, y) => { if (e.textContent !== y) e.textContent = y; }, sinif = (e, ad, v) => { if (e.classList.contains(ad) !== !!v) e.classList.toggle(ad, !!v); };

  // ---- yedek hedef kartı ve işlem çubuğu ----
  const kAd = el('span'), kSure = el('span', { sinif: 'hkSure' }), kYazi = el('b'), kartEl = el('div', { id: 'hkKart' }, el('small', {}, kAd, kSure), kYazi), oranI = el('i'), oranEl = el('div', { id: 'hkOran' }, oranI);
  B.append(kartEl, oranEl);
  const sureYaz = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function kart(d, goster) {
    sinif(kartEl, 'gor', !!d && goster); if (!d || !goster) return;
    yaz(kAd, d.adimSayisi ? `${d.ad} · ${d.adim}/${d.adimSayisi}` : d.ad); yaz(kYazi, d.yazi); yaz(kSure, d.kalanSure === null || d.kalanSure === undefined ? '' : sureYaz(d.kalanSure)); sinif(kSure, 'az', d.kalanSure !== null && d.kalanSure < 30);
  }
  function oran(v) { sinif(oranEl, 'gor', v !== null && v !== undefined); if (v !== null && v !== undefined) oranI.style.transform = `scaleX(${Math.min(1, Math.max(0, v)).toFixed(3)})`; }

  // ---- alt yazı ----
  const aAd = el('b'), aYazi = el('span'), altEl = el('div', { id: 'hkAlt', role: 'status' }, aAd, aYazi); B.append(altEl); let altT = 0;
  function altyazi(s) { aAd.textContent = s.kim === 'sen' ? '' : `${s.ad}:`; aAd.style.display = s.kim === 'sen' ? 'none' : ''; aAd.style.color = s.renk; aYazi.textContent = s.yazi; altT = 2.2 + s.yazi.length * 0.07; sinif(altEl, 'gor', true); }

  // ---- telefon ----
  const tAd = el('div', { sinif: 'hkAd' }), tAc = el('button', { type: 'button', sinif: 'hkAc', yazi: 'Aç' }), tGec = el('button', { type: 'button', yazi: 'Geç' }), sKim = el('b'), sYazi = el('span'), tSoz = el('div', { sinif: 'hkSoz' }, sKim, sYazi), tSec = el('div', { sinif: 'hkSec' }), yuz = el('div', { sinif: 'hkYuz' }); yuz.innerHTML = TEL;
  const telEl = el('div', { id: 'hkTel', role: 'dialog', 'aria-label': 'Telefon konuşması' }, el('div', { sinif: 'hkUst' }, yuz, tAd, tAc, tGec), tSoz, tSec); B.append(telEl);
  let gorusme = null, calan = null; // gorusme: { y (yürütücü), kisiler, bitti, t, secimler }
  const telBaslik = (ad, alt) => { if (tAd.dataset.a === ad + alt) return; tAd.dataset.a = ad + alt; tAd.textContent = ad; tAd.append(el('small', { yazi: alt })); };
  function cal(t) { // { kisi, ac } | null
    calan = t; if (gorusme) return; if (t) { sinif(telEl, 'caliyor', true); telBaslik(t.kisi, 'Arıyor'); tAc.style.display = ''; tGec.style.display = 'none'; } telGor(!!t);
  }
  const telGor = (v) => { sinif(telEl, 'gor', v); sinif(document.documentElement, 'hk-telefon', v); }, sustur = () => { altT = 0; sinif(altEl, 'gor', false); }; // hk-telefon: ipucu kutusu telefonun arkasında kalmasın (hikaye.css)
  function telefonBasla({ kisi, kisiler, satirlar, bayrak }, bitti) {
    if (gorusme) return false; gorusme = { y: konusmaYuru(satirlar, bayrak), kisiler, bitti, t: 0, sn: 0, secimler: [] };
    sustur(); bittiT = 0; sinif(bittiEl, 'gor', false); sinif(telEl, 'caliyor', false); telGor(true); telBaslik(kisiler[kisi]?.ad ?? 'Telefon', 'Telefonda'); tAc.style.display = 'none'; tGec.style.display = ''; satirKur(); return true;
  }
  function satirKur() {
    const g = gorusme, s = g?.y.simdi; if (!g) return; if (!s) { kapatTel(); return; }
    tSec.textContent = ''; sinif(tSec, 'gor', s.tur === 'sec'); g.t = 0;
    if (s.tur === 'sec') { sKim.textContent = ''; yaz(sYazi, 'Ne diyorsun?'); s.secenekler.forEach((y, i) => tSec.append(el('button', { type: 'button', bas: () => secTel(i) }, el('kbd', { yazi: String(i + 1) }), document.createTextNode(y)))); return; }
    const k = g.kisiler[s.kim]; sKim.textContent = k?.ad ?? ''; sKim.style.color = k?.renk ?? ''; sYazi.textContent = s.yazi; g.sn = Math.max(1.8, s.yazi.length * 0.06) + 0.7;
  }
  function ilerle() { if (gorusme?.y.simdi?.tur === 'satir') { gorusme.y.ilerle(); satirKur(); } }
  function secTel(i) { const g = gorusme; if (g?.y.simdi?.tur !== 'sec' || i < 0 || i >= g.y.simdi.secenekler.length) return; g.secimler.push(i); g.y.sec(i); satirKur(); }
  function kapatTel() { const g = gorusme; if (!g) return; gorusme = null; telGor(false); sinif(tSec, 'gor', false); g.bitti(g.secimler); }
  tAc.addEventListener('click', () => calan?.ac?.()); tGec.addEventListener('click', kapatTel); tSoz.addEventListener('click', ilerle);
  for (const o of ['pointerdown', 'touchstart']) telEl.addEventListener(o, (e) => e.stopPropagation()); // telefon kartına dokunuş kamerayı çevirmesin
  addEventListener('keydown', (e) => { // telefon açıkken F satır ilerletir (arabadan indirmez), 1–3 seçer
    if (acik) { const kap = e.code === 'Escape' || (e.code === 'KeyZ' && !e.repeat); if (kap || e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); } if (kap) kapat(); return; } // defterin arkasında F arabadan indirmez
    const c = document.documentElement.classList; if (!gorusme || c.contains('menu-acik') || c.contains('ekran-ortulu') || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return; const n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code), sec = gorusme.y.simdi?.tur === 'sec';
    if (e.code === 'KeyF' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) ilerle(); } else if (sec && n) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) secTel(Number(n[1]) - 1); }
  }, true);

  // ---- "Yolu kısalt": üst ortadaki sırada küçük düğme (surus-ekran.js #ustOrta; yoksa ekranın üstünde kendi yerinde) ve karartma ----
  const kisaltK = el('kbd', { yazi: 'U' }), kisaltBtn = el('button', { type: 'button', id: 'hkKisalt', bas: () => komut('kisalt') }, el('span', { yazi: 'Yolu kısalt' }), kisaltK), perdeEl = el('div', { id: 'hkPerde', role: 'status' }), perdeY = el('span'); perdeEl.append(perdeY); B.append(perdeEl);
  for (const o of ['pointerdown', 'touchstart']) for (const e of [kisaltBtn, perdeEl]) e.addEventListener(o, (q) => q.stopPropagation());
  function kisalt(v) {
    if (v) { const ev = document.getElementById('ustOrta') ?? B; if (kisaltBtn.parentElement !== ev) ev.append(kisaltBtn); kisaltK.style.display = klavye() ? '' : 'none'; } sinif(kisaltBtn, 'gor', v);
  }
  let perdeVar = false; const perde = (yazi) => { perdeVar = !!yazi; if (yazi) perdeY.textContent = yazi; sinif(perdeEl, 'gor', perdeVar); if (perdeVar) sinif(kisaltBtn, 'gor', false); };
  addEventListener('keydown', (e) => { if (perdeVar) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // kararmışken harita, telefon açılmasın

  // ---- görev bitti ----
  const bittiEl = el('div', { id: 'hkBitti', role: 'status' }); B.append(bittiEl); let bittiT = 0;
  function bitti({ ad, odul, imza, neden, kisi }) {
    bittiEl.textContent = ''; bittiEl.append(...[el('small', { yazi: imza ? 'Söz tutuldu' : 'Görev tamam' }), el('b', { yazi: ad }), odul > 0 ? el('div', { sinif: 'hkPara', yazi: `+${TL(odul)}` }) : null, neden ? el('p', { yazi: neden }) : null, imza ? el('p', { sinif: 'hkImza', yazi: `${kisi || 'Defter'} defteri imzaladı` }) : null].filter(Boolean));
    bittiT = imza ? 7 : 4.5; sinif(bittiEl, 'gor', true);
  }

  // ---- defter paneli ----
  const sayfa = el('div', { sinif: 'hkSayfa' }), panel = el('div', { id: 'hkDefter', role: 'dialog', 'aria-label': 'Dayının Defteri' }, sayfa); B.append(panel); let acik = false;
  panel.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === panel) kapat(); });
  const dugme = (yazi, fn, ana = false) => el('button', { type: 'button', yazi, bas: fn, ...(ana ? { sinif: 'ana' } : {}) });
  function ciz() {
    const v = veri(); if (!v) return; const yap = (k, id) => () => { komut(k, id); if (k === 'ara' || k === 'birak') ciz(); else kapat(); }, imzaSay = Object.keys(v.imza).length, E = v.etkin; sayfa.textContent = '';
    sayfa.append(el('button', { type: 'button', sinif: 'hkKapat', 'aria-label': 'Kapat', yazi: '×', bas: kapat }), el('h2', { yazi: 'Dayının Defteri' }), el('p', { sinif: 'hkAcik', yazi: v.onsozBitti ? `Sekiz ilçede sekiz söz. Tutulan: ${imzaSay}` : 'Rıza Dayı kırk yıl boyunca verdiği sözleri buraya yazmış.' }));
    if (E) sayfa.append(el('div', { sinif: 'hkEtkin' }, el('div', {}, el('b', { yazi: E.ad }), el('span', { yazi: v.ertele ? 'Ara verildi, kaldığı yerde bekliyor' : E.kaldi ? 'Süre doldu, yeniden denenebilir' : `${E.ozet} (${E.adim}/${E.adimSayisi})` })), v.ertele ? dugme('Sürdür', yap('surdur'), true) : E.kaldi ? dugme('Yeniden dene', yap('dene'), true) : E.kaynak === 'yan' ? null : dugme('Ara ver', yap('ara')), dugme(E.kaynak === 'yan' ? 'Bırak' : 'Bırak, baştan al', yap('birak')))); // yan: telefondan başlayan ilçe görevi, bırakılınca hikâye sürer
    else if (v.ertele) sayfa.append(el('div', { sinif: 'hkEtkin' }, el('div', {}, el('b', { yazi: 'Hikâyeye ara verdin' }), el('span', { yazi: 'İstediğin zaman sürdür.' })), dugme('Sürdür', yap('surdur'), true)));
    if (v.onsozBitti) sayfa.append(el('ul', { sinif: 'hkSozler' }, ...SOZLER.map(([id, ilce, kisi, soz]) => el('li', { sinif: `${v.imza[id] ? 'imzali' : ''} ${id === v.ilce ? 'burada' : ''}`.trim() }, el('b', { yazi: ilce }), document.createTextNode(soz), v.imza[id] ? el('span', { sinif: 'hkImzaAt', yazi: kisi }) : id === v.ilce ? el('small', { sinif: 'hkBurada', yazi: 'Şimdi buradasın' }) : v.acik?.(id) === false ? el('small', { sinif: 'hkBurada', yazi: 'Kilitli ilçe' }) : null))));
    const L = v.gorevler.filter((g) => (v.onsozBitti ? g.kaynak === 'ilce' || (g.kaynak === 'ana' && g.durum !== 'bitti') : g.kaynak === 'onsoz') && g.durum !== 'kapali'), kalan = v.gorevler.filter((g) => g.kaynak === 'ilce' && g.durum === 'kapali').length; // ana: ilçeler arası görev, bitince bu ilçenin listesinde durmaz
    if (L.length) sayfa.append(el('h3', { yazi: v.onsozBitti ? 'Bu ilçede' : 'İlk işler' }), el('ul', { sinif: 'hkIsler' }, ...L.map((g) => el('li', { sinif: g.durum }, el('div', {}, document.createTextNode(g.ad), el('small', { yazi: g.durum === 'bitti' ? 'Tamam' : g.veren ? `${g.ozet} (${g.veren})` : g.ozet })), el('em', { yazi: g.durum === 'bitti' ? '✓' : TL(g.odul) }), g.durum === 'acik' && !E && v.onsozBitti ? dugme('Yol göster', yap('sec', g.id)) : null))));
    if (v.onsozBitti && !E && !L.some((g) => g.durum === 'acik')) sayfa.append(el('p', { yazi: imzaSay >= SOZLER.length && v.gorevler.every((g) => g.durum === 'bitti') ? 'Defter doldu, bekleyen söz kalmadı. Yol yine senin.' : SOZLER.some(([i]) => !v.imza[i] && i !== v.ilce && v.acik?.(i) !== false) ? 'Bu ilçede bekleyen söz yok. Haritadan başka ilçeye geçebilirsin.' : 'Bu ilçede bekleyen söz yok. Haritadan yeni bir ilçe açabilirsin.' })); else if (v.onsozBitti && kalan) sayfa.append(el('p', { sinif: 'hkAcik', yazi: `Bu ilçede ${kalan} iş daha var, sırası gelince açılır.` }));
    if (v.bekleyen.length) sayfa.append(el('p', { sinif: 'hkAcik', yazi: `Yarım kalan iş: ${v.bekleyen.map((i) => SOZLER.find((s) => s[0] === i)?.[1] ?? i).join(', ')}` }));
  }
  function ac() { if (acik) return; acik = true; ciz(); sinif(panel, 'gor', true); sayfa.scrollTop = 0; }
  function kapat() { if (!acik) return; acik = false; sinif(panel, 'gor', false); }

  // ---- defter düğmesi: bilgisayarda sağ üstteki düğmelerin altında, telefonda "Daha" kutusunda ----
  const btn = el('button', { type: 'button', id: 'defterBtn', bas: () => (acik ? kapat() : ac()) });
  function dugmeYerlestir() {
    const dok = document.documentElement.classList.contains('dok-acik'), ev = (dok && document.getElementById('sagAyar')) || document.getElementById('sagDugmeler'); if (!ev || (btn.parentElement === ev && btn.dataset.d === String(dok))) return;
    btn.dataset.d = String(dok); btn.innerHTML = dok ? `${DEFTER}<span>Defter</span>` : 'Defter <kbd>Z</kbd>'; btn.style.flexBasis = dok ? '' : '100%'; ev.append(btn);
  }

  return {
    kart, oran, altyazi, cal, telefonBasla, bitti, ac, kapat, kisalt, perde, ciz: () => { if (acik) ciz(); }, dugmeYerlestir,
    acikMi: () => acik, gorusuyor: () => !!gorusme, telefonKapat: kapatTel, ekran: () => (gorusme ? { satir: sYazi.textContent, secenekler: gorusme.y.simdi?.secenekler ?? null } : null), telSec: secTel, telIlerle: ilerle,
    guncelle(dt) { // oyun dururken (menü, harita) çağrılmaz: konuşma da bekler
      if (gorusme?.y.simdi?.tur === 'satir' && (gorusme.t += dt) > gorusme.sn) ilerle();
      if (altT > 0 && (altT -= dt) <= 0) sinif(altEl, 'gor', false); if (bittiT > 0 && (bittiT -= dt) <= 0) sinif(bittiEl, 'gor', false);
    },
    sustur, yaziVar: () => altT > 0 || bittiT > 0,
  };
}
