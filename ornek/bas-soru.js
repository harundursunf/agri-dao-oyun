// Oyun ilk açılınca sorulan ilk soru: "Oyun nereden başlasın?" (Harun, 2026-12-28). Oyun daha yüklenmemiştir: yalnız ilce-sema.js ve
// ilce-kilit.js kullanılır. Seçilen ilçe açık gelir, öbür yedisi kilitlenir. Kayıt varken bir daha sorulmaz (acilis.js). Görünüş: ekran-menu.css #basSor.
//   basSor() → oyuncu seçince çözülen söz (değeri ilçe kimliği)
import { ILCE_UCRET, basSec } from './ilce-kilit.js';
import { ILCELER, enYakinIlce, haritaSvg, ilceBul, tl } from './ilce-sema.js';

export async function basSor() {
  await window.__introBitti; // açılış filmi bitsin ya da geçilsin (index.html)
  const kok = document.documentElement, el = document.createElement('div');
  el.id = 'basSor'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'basSorBaslik');
  let secili = null; try { secili = ilceBul(localStorage.getItem('agrida_ilce_v1'))?.id ?? null; } catch { /* eski kayıt yok */ } // eski oyuncunun son ilçesi seçili gelir
  kok.classList.add('bas-soru'); document.body.appendChild(el);
  return new Promise((bitti) => {
    const ciz = () => {
      const q = secili && ilceBul(secili);
      el.innerHTML = `<div class="bsIc"><h1 id="basSorBaslik">Oyun nereden başlasın?</h1>
        <p>Seçtiğin ilçe açık gelir. Öbür yedisi kilitli, her birini sonra ${tl(ILCE_UCRET)} ödeyip açarsın.</p>
        <div class="ilceSecim">${haritaSvg(secili, { hepsi: true })}<div class="ilceListe">${ILCELER.map((v) => `<button type="button" data-ilce="${v.id}" class="${v.id === secili ? 'etkin' : ''}" aria-pressed="${v.id === secili}"><span>${v.ad}</span></button>`).join('')}</div></div>
        <div class="ilceAlt"><div class="ilceKart${q ? '' : ' kilitli'}"><div><b>${q ? q.ad : 'Bir ilçe seç'}</b><span>${q ? `${q.not} · ${q.koy} köy` : 'Haritaya ya da listeye dokun'}</span></div></div>
        <button type="button" id="basSorBasla" class="basBasla"${q ? '' : ' disabled'}>Buradan başla</button></div></div>`;
    };
    const sec = (id) => { if (!id || id === secili) return; secili = id; ciz(); el.querySelector(`.ilceListe [data-ilce="${id}"]`)?.focus({ preventScroll: true }); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'), svg = e.target.closest('svg');
      if (svg) { sec(enYakinIlce(svg, e)); return; }
      if (b?.dataset.ilce) { sec(b.dataset.ilce); return; }
      if (b?.id !== 'basSorBasla' || !secili) return;
      basSec(secili); el.remove(); kok.classList.remove('bas-soru');
      try { localStorage.setItem('agrida_ilce_v1', secili); } catch { /* ilce.js basIlce() ile bulur */ }
      bitti(secili);
    });
    ciz();
  });
}
