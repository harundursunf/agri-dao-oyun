// Dokunmatik kontroller (telefon/tablet): kipe göre değişen düzen.
//   araç, 4x4 ve minibüs (html.dok-surus): görünüşü oyuncunun Ayarlar'dan seçtiği ekran (html[data-ekran], telefon-ekran.js, ekran-telefon.css):
//     direksiyon iki yana birer buçuk tur döner, bırakınca toplanır; göbeği kornadır ("Boş ekran"da ayrı düğme). Arabadan inme kapısı yalnız durunca çıkar.
//   iş makinesi: solda direksiyon, sağda pedal, altta makinenin düğmeleri · yürüyüş: solda joystick; koş (aç/kapa), zıpla
//   diğer (at, kayak, balon): solda joystick; ata koş ve zıpla, kayağa zıpla, balona brülör
//   her kipte: bağlama göre yazısı değişen eylem düğmesi (F: Bin / İn / Kullan…), kamera
//   araç yolda kalınca "Yola dön" (ctx.yolaDon) · sağ üstte telefon ve menü (garaj, far, hava, ses, grafik, duraklat); harita küçük haritaya dokununca
// Ayrıca: dikey tutulunca "yan çevir" uyarısı, tarayıcıda ilk dokunuşta tam ekran + yatay kilit, kısa titreşim geri bildirimi.
// Basılı parmaklar tek defterdedir (parmak): kalkınca, iptal olunca, sekme ya da panel değişince bırakılır; gaz takılı kalmaz.
// Klavye harfi hiçbir düğmede yazmaz. Yerler ve dokunma payları mobil.css ile ekran-telefon.css'te.
// Deneme: node araclar/ekran-yerlesim.mjs (yerleşim) ve ... dokun (davranış).
import { ekranAl, ekranDinle, TUR_SON, BOSLUK, dirOran, toplanma, direksiyonResmi } from './telefon-ekran.js';
const yakala = (el, id) => { try { el.setPointerCapture(id); } catch {} }; // bazı tarayıcılar/yapay dokunuşlar reddeder: düğme yine çalışsın
// Dolu simgeler (24×24, renk currentColor); karda da seçilsin diye koyu kenarlı. svg: dolu biçim · cizgi: kalın çizgi (altında koyusu) + dolu parça (ic)
// Görünüş index.html'de (svg.dk). SVG başka dosyaların eklediği çizgi simgelerden bu sınıfla ayrılır.
const svg = (d) => `<svg class="dk" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
const cizgi = (d, ic = '', w = 2.4) => `<svg class="dk" viewBox="0 0 24 24" aria-hidden="true"><path class="alt" d="${d}" stroke-width="${w + 1.7}"/>${ic ? `<path d="${ic}"/>` : ''}<path class="cz" d="${d}" stroke-width="${w}"/></svg>`;
const IKON = {
  sol: svg('M11.5 3.5 2 12l9.5 8.5v-5H22v-7H11.5z'),
  sag: svg('M12.5 3.5 22 12l-9.5 8.5v-5H2v-7h10.5z'),
  far: svg('M14 4.5c5 0 9 3.2 9 7.5s-4 7.5-9 7.5c-1.2 0-1.8-.8-1.8-1.8V6.3c0-1 .6-1.8 1.8-1.8zM1.5 5.2l8.7 1.6v2.1L1.5 7.3zM1.5 11l8.7.4v2.1l-8.7-.4zM1.5 16.8l8.7-.9V18l-8.7.9z'),
  korna: svg('M22 4.2v15.6c-2.3-3-5.2-4.7-8.7-5.1v1.6a3.7 3.7 0 0 1-3.7 3.7H7.3a3.7 3.7 0 0 1-3.7-3.7v-1.7H1.8V9.4h11.5C16.8 9 19.7 7.2 22 4.2zM6 14.6v1.6c0 .7.6 1.3 1.3 1.3h2.3c.7 0 1.3-.6 1.3-1.3v-1.6z'),
  kamera: svg('M3.5 6h10A2.5 2.5 0 0 1 16 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-10A2.5 2.5 0 0 1 1 15.5v-7A2.5 2.5 0 0 1 3.5 6zM17.5 10.2 23 6.8v10.4l-5.5-3.4z'),
  elFreni: cizgi('M18.6 12a6.6 6.6 0 1 1-13.2 0 6.6 6.6 0 0 1 13.2 0zM4.3 4.8a10.6 10.6 0 0 0 0 14.4M19.7 4.8a10.6 10.6 0 0 1 0 14.4M12 8.6v3.7M12 15.3v.1', '', 2.3),
  cik: svg('M10 2h10a1.5 1.5 0 0 1 1.5 1.5v16A2.5 2.5 0 0 1 19 22H5.5A2.5 2.5 0 0 1 3 19.5V11zM11.2 4.5 6.3 10.5H19v-6zM15 13.5v2h4v-2z'), // araba kapısı
  kos: cizgi('M12.6 8.3 9.6 14l4 2.5-1.5 5M9.6 14l-2 3.6H3.2M6.2 11.4l2.7-3 3.7-.1 3 3.5 3.4.3', 'M15.7 1.6a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z'),
  zipla: cizgi('M5.5 6.3 9 9.2h6l3.5-2.9M12 9.4v4.8M12 14.2l-4 2.4.6 3.6M12 14.2l4 2.4-.6 3.6', 'M12 1.4A2.3 2.3 0 1 1 12 6a2.3 2.3 0 0 1 0-4.6z'),
  harita: svg('M2 5.5 8 3v15.5L2 21zM9.3 3l5.4 2.5V21l-5.4-2.5zM16 5.5 22 3v15.5L16 21z'),
  telefon: svg('M7.5 1.5h9a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2zM7.5 4.5v13h9v-13zM10.5 19.3v1.2h3v-1.2z'),
  garaj: svg('M12 2.3 22.5 8.8V21.5h-3.7v-9.8H5.2v9.8H1.5V8.8zM7 13.3h10v2.2H7zM7 16.8h10V19H7z'),
  yakit: svg('M4 2.5h9A1.5 1.5 0 0 1 14.5 4v7h1.3a2 2 0 0 1 2 2v4.3a1 1 0 0 0 2 0V9.5l-3-3 1.4-1.4 3.8 3.7v8.5a3.1 3.1 0 0 1-6.2 0V13h-1.3v8.5h-12V4A1.5 1.5 0 0 1 4 2.5zM5 5v5h7V5z'),
  menu: svg('M2.5 4.5h19v3.2h-19zM2.5 10.4h19v3.2h-19zM2.5 16.3h19v3.2h-19z'),
  av: cizgi('M18.5 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM12 2v5M12 17v5M2 12h5M17 12h5', 'M12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z', 2.2),
  duraklat: svg('M5.5 3.5h4.7v17H5.5zM13.8 3.5h4.7v17h-4.7z'),
  ses: cizgi('M16 8.3a5.2 5.2 0 0 1 0 7.4M18.7 5.2a9.5 9.5 0 0 1 0 13.6', 'M2 8.6h4.3L12.8 3v18l-6.5-5.6H2z', 2.2),
  grafik: svg('M2.5 13.5h4.8V21H2.5zM9.6 8.5h4.8V21H9.6zM16.7 3h4.8v18h-4.8z'),
  yola: svg('M14 2.5 22 9l-8 6.5v-4.3H8.5V22H4V9a2.2 2.2 0 0 1 2.2-2.2H14z'),
  alev: svg('M12.3 22.5a7 7 0 0 1-7-7c0-2.3.6-4.3 1.6-6.1.3 1.1.8 1.9 1.6 2.4-.4-4.1 1.6-7.7 5.7-10.3.3 5.7 5.1 7.9 5.1 14a7 7 0 0 1-7 7zM12.2 20.4a3 3 0 0 0 3-3.1c0-1.9-1.3-2.9-1.9-4.7-2.3 1.2-4.1 2.8-4.1 4.9a3 3 0 0 0 3 2.9z'),
  cevir: svg('M4 9.5h16a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.5a2 2 0 0 1 2-2zM5 12v6.5h11.5V12zM18.3 14v2.5h1.5V14zM17.9 1.5v6h-6l2.3-2.3A7.5 7.5 0 0 0 6 7.7L4.2 6A10 10 0 0 1 16 3.4z'),
};
const FAR = { oto: 'Oto', kisa: 'Kısa', uzun: 'Uzun', kapali: 'Kapalı' };
const SURUS = new Set(['arac', 'arazi', 'minibus']), ARACLI = new Set([...SURUS, 'santiye']), TARLA = new Set(['traktor', 'bicerdover']);
// eylem yazısı: arabadan inmek kapı simgesiyle (yalnız durunca) · her an yapılabilen öbürleri sade · gerisi (Bin, Yükle, Av Bayii…) amber
const CIKIS = /^(araçtan|minibüsten|makineden|4x4'ten) in$|^park et ve in$/i, SADE = /^([iİ]n|kuleden in|balondan in|kayağı çıkar)$/i;

// Eylem yazısı: 18 harften uzunsa iki satıra iner (.uzun, mobil.css); iki satıra da sığmayacaksa ortası kısalır, sondaki ücret kalır
const UZUN = 18, EN_UZUN = 44;
const kisalt = (m) => { if (m.length <= EN_UZUN) return m; const son = m.match(/\s\([^()]{1,18}\)$/)?.[0] ?? ''; return m.slice(0, EN_UZUN - 1 - son.length).trimEnd() + '…' + son; };

export function dokunmatikKur({ girdi, ctx, ses, $ }) {
  const kok = document.documentElement, b = girdi.basili;
  kok.classList.add('dok-acik');
  $('dokunmatik').style.display = 'block';
  const titret = () => { try { navigator.vibrate?.(8); } catch {} };
  const uygulamaMi = !!window.Capacitor?.isNativePlatform?.();
  // yalnız değişen değer DOM'a yazılır: degisti(ad, değer) ilk kez ya da değişince true
  const son = new Map();
  const degisti = (ad, v) => son.get(ad) !== v && (son.set(ad, v), true);

  // ---- parmak defteri: basılı her parmak, kalkınca çalışacak işleviyle. Bırakma pencereden (yakalama evresinde) dinlenir:
  // düğme parmak kalkmadan gizlense de, yakalama (pointer capture) reddedilse de çalışır ----
  const parmak = new Map(), basan = Object.create(null); // pointerId → bırak · tuş adı → kaç parmak basıyor
  const parmakAl = (id, birak) => { const f = parmak.get(id); parmak.set(id, birak); f?.(); };
  const parmakBirak = (e) => { const f = parmak.get(e.pointerId); if (f) { parmak.delete(e.pointerId); f(e); } };
  addEventListener('pointerup', parmakBirak, true); addEventListener('pointercancel', parmakBirak, true);
  const bas = (ad, el, id) => { // basılı tutulan tuş: aynı düğmede iki parmak varsa sonuncusu kalkınca bırakılır
    basan[ad] = (basan[ad] ?? 0) + 1; b[ad] = true; el.classList.add('etkin');
    parmakAl(id, () => { basan[ad] = Math.max(0, basan[ad] - 1); if (!basan[ad]) { b[ad] = false; el.classList.remove('etkin'); } });
  };
  const hepsiniBirak = () => {
    const l = [...parmak.values()]; parmak.clear(); for (const f of l) f();
    b.sol = b.sag = b.gaz = b.fren = b.elFreni = false; joySifirla(); dirSifirla();
  };
  addEventListener('blur', hepsiniBirak); addEventListener('pagehide', hepsiniBirak);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hepsiniBirak(); });
  // emniyet: ekranda parmak kalmadıysa defter de boş olmalı (sistem hareketi pointerup'ı yutarsa)
  addEventListener('touchend', (e) => { if (e.touches && !e.touches.length && parmak.size) hepsiniBirak(); }, { capture: true, passive: true });

  // ---- ikinci parmak: bir parmak direksiyondayken ya da pedaldayken tarayıcı öbür parmağın dokunuşundan "click" üretmez; düğme yine çalışsın diye
  // burada üretilir. Dokunuşu kendi pointerdown'ında karşılayan düğmeler (preventDefault çağırırlar) dışarıda kalır ----
  const dokunus = new Map(); let sonTik = null; // pointerId → { el, olay, coklu }
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) dokunus.clear(); else for (const k of dokunus.values()) k.coklu = true;
    dokunus.set(e.pointerId, { el: e.target.closest?.('button'), olay: e, coklu: !e.isPrimary });
  }, true);
  addEventListener('pointercancel', (e) => dokunus.delete(e.pointerId), true);
  addEventListener('pointerup', (e) => {
    const k = dokunus.get(e.pointerId); dokunus.delete(e.pointerId);
    if (!k?.coklu || !k.el || k.olay.defaultPrevented || Math.hypot(e.clientX - k.olay.clientX, e.clientY - k.olay.clientY) > 16) return;
    if (document.elementFromPoint(e.clientX, e.clientY)?.closest('button') !== k.el) return;
    k.el.click(); sonTik = { el: k.el, t: performance.now() };
  }, true);
  addEventListener('click', (e) => { // aynı dokunuş için tarayıcı da click üretirse iki kez basılmış olmasın
    if (e.isTrusted && sonTik && performance.now() - sonTik.t < 400 && e.target.closest?.('button') === sonTik.el) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  // ---- sayfa: yakınlaştırma, uzun basma menüsü, ekran klavyesi ----
  for (const ol of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ol, (e) => e.preventDefault(), { passive: false }); // iPhone user-scalable=no'yu dinlemez
  const yaziAlani = (el) => el?.tagName === 'TEXTAREA' || (el?.tagName === 'INPUT' && !/^(range|checkbox|radio|color|button)$/.test(el.type));
  document.addEventListener('contextmenu', (e) => { if (!yaziAlani(e.target)) e.preventDefault(); });
  // klavyenin örttüğü yükseklik --klavye'ye yazılır (mobil.css: telefon paneli kısalır); kapanınca iPhone'un kaydırdığı sayfa yerine döner
  const vv = window.visualViewport;
  const klavyeBak = () => {
    const h = vv && yaziAlani(document.activeElement) ? Math.round(innerHeight - vv.height - vv.offsetTop) : 0, y = h > 80 ? h : 0;
    if (degisti('klavye', y)) kok.style.setProperty('--klavye', `${y}px`);
  };
  vv?.addEventListener('resize', klavyeBak);
  document.addEventListener('focusout', () => setTimeout(() => { klavyeBak(); if (!yaziAlani(document.activeElement)) window.scrollTo(0, 0); }, 60));

  // tarayıcıda ilk dokunuşta tam ekran ve yatay kilit (iPhone Safari desteklemez; uygulamada yerel tam ekran var)
  const tamEkran = (e) => {
    if (uygulamaMi || document.fullscreenElement || !kok.requestFullscreen || yaziAlani(e?.target)) return;
    kok.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  };
  addEventListener('pointerdown', tamEkran, { capture: true });

  // ---- grafik kalitesi düğmesi (Düşük → Orta → Yüksek; seçim telefonda saklanır, oyun yeniden açılır) ----
  const KAD = { dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek' }, SIRA = ['dusuk', 'orta', 'yuksek'];
  const simdiki = (() => { try { return localStorage.getItem('agri_mkalite') || 'orta'; } catch { return 'orta'; } })();
  const sag = $('sagDugmeler');
  if (sag && !$('kaliteBtn')) {
    const kb = document.createElement('button'); kb.type = 'button'; kb.id = 'kaliteBtn';
    const yaz = (y) => { kb.innerHTML = `${IKON.grafik}<span>Grafik: ${y}</span>`; }; yaz(KAD[simdiki] ?? 'Orta');
    kb.addEventListener('click', () => {
      const yeni = SIRA[(SIRA.indexOf(simdiki) + 1) % SIRA.length];
      try { localStorage.setItem('agri_mkalite', yeni); } catch {}
      yaz(`${KAD[yeni]} …`); setTimeout(() => location.reload(), 150);
    });
    sag.appendChild(kb);
  }

  // ---- joystick ----
  // Yürürken ve diğer kiplerde ekranın sol yarısında nereye dokunulursa joystick oraya gelir (sağ yarı kamera, kip.js)
  const joy = $('dokJoy'), top = $('dokTop');
  let joyId = null, jx0 = 0, jy0 = 0, joyR = 50;
  // b.joyX / b.joyY: itiş oranı (−1…1, ileri +); yürüyüşte hızı belirler (kipler/yaya.js). Diğer kipler sol/sag/gaz/fren okur.
  function joySifirla() { joyId = null; top.style.transform = 'translate(0, 0)'; joy.style.transform = ''; b.sol = b.sag = b.gaz = b.fren = false; b.joyAktif = false; b.joyX = b.joyY = 0; }
  const joyAl = (id, x, y) => { ses.baslat(); joyId = id; jx0 = x; jy0 = y; joyR = joy.clientWidth * 0.36 || 50; parmakAl(id, joySifirla); };
  joy.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return; // ikinci parmak joysticki kapmasın
    yakala(joy, e.pointerId);
    const r = joy.getBoundingClientRect(); joyAl(e.pointerId, r.left + r.width / 2, r.top + r.height / 2);
  });
  const tuval = ctx.renderer?.domElement;
  tuval?.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.clientX >= innerWidth * 0.45 || joyId !== null) return;
    if (!kok.classList.contains('dok-yaya') && !kok.classList.contains('dok-diger')) return;
    const r = joy.getBoundingClientRect();
    joy.style.transform = `translate(${e.clientX - (r.left + r.width / 2)}px, ${e.clientY - (r.top + r.height / 2)}px)`;
    joyAl(e.pointerId, e.clientX, e.clientY);
  });
  addEventListener('pointermove', (e) => { // pencereden: parmak simidin ya da joystickin dışına kaysa da izlenir
    if (e.pointerId === dirId) { dirCevir(e); return; }
    if (e.pointerId === gobekId || e.pointerId === aday?.id) { gobekBak(e); return; }
    if (e.pointerId !== joyId) return;
    const R = joyR, dx = Math.max(-R, Math.min(R, e.clientX - jx0)), dy = Math.max(-R, Math.min(R, e.clientY - jy0));
    top.style.transform = `translate(${dx}px, ${dy}px)`;
    const e2 = R * 0.28;
    b.sol = dx < -e2; b.sag = dx > e2; b.gaz = dy < -e2; b.fren = dy > e2;
    b.joyAktif = true; b.joyX = dx / R; b.joyY = -dy / R;
  });

  // ---- direksiyon simidi: iki yana birer buçuk tur döner (±540°). Az çevirince teker az kırılır; sonuna kadar kırmak için gereken açı hız
  // arttıkça küçülür (telefon-ekran.js kilitAci). Parmak kalkınca kendi toplanır. Dönen öğe .simit: arabanın kendi direksiyonunun resmi ya da ince halka ----
  const dir = $('dokDireksiyon'), simit = dir.querySelector('.simit'), dirResim = simit.querySelector('img');
  const GOBEK = 0.27, GOBEK_DIS = 0.45, KAYDI = 12; // göbek (korna) ve parmağın ondan çıkmış sayıldığı uzaklık (yarıçap oranı) · KAYDI: dokunuşu çevirmeye döndüren kayma (px)
  let surustu = false; // araba, 4x4 ya da minibüs sürülüyor (denetle yazar)
  let dirId = null, aci = 0, sonAci = 0, tepe = 0, donus = 0, onceT = null, sonda = false, dcx = 0, dcy = 0, dirR = 80; // aci: derece, + sağa
  let gobekId = null, aday = null; // göbekte korna çalan parmak · simidin içindeki sinyale basan parmak: { id, x, y } (kayarsa direksiyonu çevirir)
  const hizAl = () => { try { return ctx.kip?.konum?.()?.hiz || 0; } catch { return 0; } }; // m/sn
  dirResim.addEventListener('error', () => { if (!dirResim.src.endsWith('/sedan.webp')) dirResim.src = 'varlik/direksiyon/sedan.webp'; }); // resmi çizilmemiş araç
  const dirUygula = () => {
    const m = Math.abs(aci), hiz = surustu ? hizAl() : 14; if (m < BOSLUK) tepe = 0; // iş makinesi yavaştır ama 167° çevirmek yetsin: hızı 14 m/sn sayılır
    const v = dirOran(m, hiz, tepe); if (v === 1 && m > tepe) tepe = m;
    if (degisti('simit', Math.round(aci * 10))) simit.style.transform = `rotate(${aci.toFixed(1)}deg)`;
    b.direksiyon = aci > 0 ? -v : v; b.sol = aci < -18; b.sag = aci > 18; // + sola
  };
  // tek döngü, yalnız parmak simitteyken (hız değişince teker açısı da değişir) ve simit toplanırken
  const dirKare = (t) => {
    const dt = onceT === null ? 1 / 60 : Math.min(0.1, Math.max(0, t - onceT) / 1000); onceT = t; donus = 0;
    if (dirId === null) { const k = toplanma(aci) * dt; aci = Math.abs(aci) <= k ? 0 : aci - Math.sign(aci) * k; }
    dirUygula(); if (dirId !== null || aci) donus = requestAnimationFrame(dirKare);
  };
  const dirDondur = () => { if (!donus) { onceT = null; donus = requestAnimationFrame(dirKare); } };
  function dirSifirla() { cancelAnimationFrame(donus); donus = 0; dirId = gobekId = aday = null; aci = tepe = 0; dirUygula(); }
  const dirOlc = () => { const r = dir.getBoundingClientRect(); dcx = r.left + r.width / 2; dcy = r.top + r.height / 2; dirR = r.width / 2; }; // her harekette yeniden ölçülmez
  const dirTut = (e) => { dirId = e.pointerId; sonda = false; sonAci = Math.atan2(e.clientY - dcy, e.clientX - dcx); parmakAl(e.pointerId, dirBirak); dirDondur(); };
  dir.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (dirId !== null || gobekId !== null) return; // simitte zaten bir parmak var
    ses.baslat(); titret(); yakala(dir, e.pointerId); dirOlc();
    if (surustu && Math.hypot(e.clientX - dcx, e.clientY - dcy) < dirR * GOBEK && ekranAl() !== 'sade') { // göbek: korna
      bas('KeyB', dir, e.pointerId); gobekId = e.pointerId; const f = parmak.get(gobekId); parmak.set(gobekId, () => { gobekId = null; f(); }); return;
    }
    dirTut(e);
  });
  function gobekBak(e) { // kornadan ya da sinyalden kayan parmak direksiyonu çevirmeye başlar
    if (aday ? Math.hypot(e.clientX - aday.x, e.clientY - aday.y) < KAYDI : Math.hypot(e.clientX - dcx, e.clientY - dcy) < dirR * GOBEK_DIS) return;
    if (aday) dirOlc(); aday = null; if (dirId === null) dirTut(e); // dirTut kornayı da bırakır (parmakAl)
  }
  function dirCevir(e) {
    const dx = e.clientX - dcx, dy = e.clientY - dcy, a = Math.atan2(dy, dx);
    let d = a - sonAci; d = Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI; sonAci = a;
    if (dx * dx + dy * dy < dirR * dirR * 0.03) return; // parmak göbekten (yarıçapın %17'si) geçerken açı savrulur: sayılmaz
    const eski = Math.sign(aci); aci = Math.max(-TUR_SON, Math.min(TUR_SON, aci + d)); if (Math.sign(aci) !== eski) tepe = 0;
    const son2 = Math.abs(aci) === TUR_SON; if (son2 && !sonda) titret(); sonda = son2; // sona dayandı
    dirUygula();
  }
  function dirBirak() { dirId = null; dirDondur(); }

  // ---- sonradan eklenen iki düğme: yola dön (yola-don.js önerince) ve balonda brülör ----
  const dokSag = $('dokSag');
  const ekDugme = (id, ikon, yazi) => { const b2 = document.createElement('button'); b2.type = 'button'; b2.id = id; b2.innerHTML = `${ikon}<span>${yazi}</span>`; dokSag?.appendChild(b2); return b2; };
  const yolaBtn = ekDugme('dokYola', IKON.yola, 'Yola dön'), brulor = ekDugme('dokBrulor', IKON.alev, 'Brülör');
  yolaBtn.style.display = 'none'; brulor.dataset.dok = 'Space';
  yolaBtn.addEventListener('click', () => { titret(); try { ctx.yolaDon?.don?.(); } catch (h) { console.warn('yola dönülemedi', h); } yolaBtn.style.display = 'none'; son.set('yola', false); });

  // ---- basılı tutulan (pedal, el freni), aç/kapa (koş) ve tek vuruş (F, kamera, zıpla, kova) düğmeleri ----
  for (const btn of document.querySelectorAll('#dokunmatik [data-dok]')) {
    const ad = btn.dataset.dok, kalici = btn.hasAttribute('data-kalici');
    btn.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(btn, e.pointerId);
      if (kalici) { b[ad] = !b[ad]; btn.classList.toggle('etkin', b[ad]); return; }
      bas(ad, btn, e.pointerId); // parmak düğmenin dışına kaysa da basılı kalır, kalkınca bırakılır
    });
  }
  for (const btn of document.querySelectorAll('#dokunmatik [data-dok-tik]')) {
    btn.addEventListener('pointerdown', (e) => { ses.baslat(); titret(); e.preventDefault(); girdi.basildi.add(btn.dataset.dokTik); btn.classList.add('etkin'); setTimeout(() => btn.classList.remove('etkin'), 140); });
  }

  // ---- sürüş düğmeleri (araç, minibüs, 4x4): sinyaller (Q / E); korna düğmesi (B, basılı) yalnız "Boş ekran"da, öbürlerinde simidin göbeği. Far menüde ----
  // "Boş ekran"da sinyaller halkanın içindedir: dokunup kaldırmak sinyal verir, parmak kayarsa direksiyon çevrilir
  const surusPanel = document.createElement('div');
  surusPanel.id = 'dokSurus';
  const surusDugme = (ikon, kod, sinif, basili = false, etiket = '') => {
    const d2 = document.createElement('button'); d2.type = 'button'; d2.innerHTML = ikon; d2.className = sinif; d2.setAttribute('aria-label', etiket);
    const ver = () => { d2.classList.add('etkin'); girdi.basildi.add(kod); setTimeout(() => d2.classList.remove('etkin'), 160); };
    d2.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(d2, e.pointerId);
      if (basili) bas(kod, d2, e.pointerId);
      else if (ekranAl() !== 'sade' || dirId !== null) ver();
      else { aday = { id: e.pointerId, x: e.clientX, y: e.clientY }; parmakAl(e.pointerId, (k) => { aday = null; if (k?.type === 'pointerup') ver(); }); }
    });
    surusPanel.appendChild(d2); return d2;
  };
  const sinyalSol = surusDugme(IKON.sol, 'KeyQ', 'dIk sinyal', false, 'Sol sinyal');
  surusDugme(IKON.korna, 'KeyB', 'dIk korna', true, 'Korna');
  const sinyalSag = surusDugme(IKON.sag, 'KeyE', 'dIk sinyal', false, 'Sağ sinyal');
  $('dokunmatik').appendChild(surusPanel);

  // ---- sağ alttaki düğmelere ikon (eylem yazısı bağlama göre değişir, aşağıda) ----
  const ikonla = (id, ikon, ad) => { const b2 = $(id); if (b2) { b2.innerHTML = ikon; b2.setAttribute('aria-label', ad); } };
  ikonla('dokKamera', IKON.kamera, 'Kamera'); ikonla('dokElFreni', IKON.elFreni, 'El freni'); ikonla('dokKos', IKON.kos, 'Koş'); ikonla('dokZipla', IKON.zipla, 'Zıpla');

  // ---- sağ üst: telefon ve menü simgesi, araba sürerken kamera da (öbür kiplerde kamera sağ altta: #dokKamera); Garaj, Ava çık, Far, Hava, Ses, Grafik,
  // Duraklat menünün açılır kutusunda (#sagAyar). "Boş ekran"da yalnız menü durur: kamera ve telefon da kutuya girer. Harita düğmesi yalnız küçük haritası
  // olmayan "Büyük direksiyon"da görünür (ekran-telefon.css) ----
  let farBtn = null, sesBtn = null, menuKapat = () => {}, sagDiz = () => {};
  if (sag) {
    const kutu = (b2, ikon, yazi) => { if (b2) { b2.innerHTML = `${ikon}<span>${yazi}</span>`; b2.setAttribute('aria-label', yazi); } };
    const yeni = (id, ikon, yazi, tus) => { const b2 = document.createElement('button'); b2.type = 'button'; b2.id = id; kutu(b2, ikon, yazi); if (tus) b2.addEventListener('click', () => { girdi.basildi.add(tus); setTimeout(denetle, 60); }); return b2; };
    const telBtn = $('telBtn');
    kutu($('haritaBtn'), IKON.harita, 'Harita'); kutu(telBtn, IKON.telefon, 'Telefon'); kutu($('garajBtn'), IKON.garaj, 'Garaj'); kutu($('avBtn'), IKON.av, 'Ava çık');
    const ayarBtn = yeni('ayarBtn', IKON.menu, 'Menü'), acilir = document.createElement('div'); acilir.id = 'sagAyar';
    const kamBtn = yeni('kamBtn', IKON.kamera, 'Kamera', 'KeyC');
    farBtn = yeni('farBtn', IKON.far, 'Far: Oto', 'KeyJ'); sesBtn = yeni('sesBtn', IKON.ses, 'Ses: Açık', 'KeyM');
    const durakBtn = yeni('durakBtn', IKON.duraklat, 'Duraklat'); // oyunu durdurur (oyun-ui.js); ctx.oyunUi.duraklat bağlı değilse telefondaki Duraklat düğmesinin işi
    durakBtn.addEventListener('click', () => { menuKapat(); const f = ctx.oyunUi?.duraklat; if (f) f(); else $('telMenu')?.click(); });
    for (const b2 of [kamBtn, $('garajBtn'), $('avBtn'), farBtn, $('havaBtn'), sesBtn, $('kaliteBtn'), durakBtn]) if (b2) acilir.appendChild(b2); // hava yazısını ornek.js yazar, simgesi mobil.css'te
    const menuAc = (a) => { for (const e of [sag, acilir, ayarBtn]) e.classList.toggle('acik', a); };
    menuKapat = () => { if (acilir.classList.contains('acik')) menuAc(false); };
    ayarBtn.addEventListener('click', (e) => { e.stopPropagation(); menuAc(!acilir.classList.contains('acik')); });
    acilir.addEventListener('click', (e) => { if (e.target.closest?.('#telBtn, #garajBtn, #avBtn')) menuKapat(); }); // öbürlerinde kutu açık kalır: art arda basılır
    addEventListener('pointerdown', (e) => { if (!acilir.contains(e.target) && !ayarBtn.contains(e.target)) menuKapat(); }, true);
    sag.append(ayarBtn, acilir);
    sagDiz = (kutuda) => { const ev = kutuda ? acilir : sag, once = kutuda ? acilir.firstChild : ayarBtn; for (const b2 of [telBtn, kamBtn]) if (b2) ev.insertBefore(b2, once); };
  }
  // bilgi kartı: "Kapat" satırına dokununca kapanır (klavyede F / Esc)
  $('bilgiKart')?.querySelector?.('.kapat')?.addEventListener('click', () => girdi.basildi.add('Escape'));

  // ---- yakıt: hızın yanında simge ve ince çubuk (yeri ekran-telefon.css'te) ----
  const gost = $('gosterge'), yakitEl = $('yakit'), yakitSpan = $('yakitSpan');
  let yakitCubuk = null, yakitKutu = null;
  if (gost) {
    gost.insertAdjacentHTML('beforeend', `<div class="ddYakit">${IKON.yakit}<b><i></i></b></div>`);
    yakitKutu = gost.querySelector('.ddYakit'); yakitCubuk = yakitKutu.querySelector('i');
  }

  // ---- "telefonu yan çevir": her şeyin üstünde (menüde de); yalnız ekran boyu değişince bakılır ----
  const yatay = $('dokYatay');
  if (yatay) { document.body.appendChild(yatay); yatay.innerHTML = `${IKON.cevir}<span>Telefonu yan çevir</span>`; }
  const boyutBak = () => {
    if (dirId !== null) dirOlc(); // tam ekrana geçerken parmak simitte olabilir
    const d = innerHeight > innerWidth * 1.05 && !yaziAlani(document.activeElement);
    if (yatay && degisti('yatay', d)) { yatay.style.display = d ? 'flex' : 'none'; if (d) hepsiniBirak(); }
  };
  addEventListener('resize', boyutBak); boyutBak();

  // ---- kipe göre düzen, eylem düğmesi yazısı (4 kez/sn; menü, harita, garaj, konuşma açıkken durur) ----
  const eylem = $('dokEylem'), etk = $('etkilesim'), vites = $('vites'), telefon = $('telefon'), kosBtn = $('dokKos');
  const gruplar = [...document.querySelectorAll('#dokMakine .dokGrup')];
  const MAKINE = [['Yükleyici', 'yukleyici'], ['Kepçe', 'kepce'], ['Dozer', 'dozer'], ['Kamyon', 'kamyon'], ['Silindir', 'silindir']];
  const ortuluMu = () => { const c = kok.classList; return c.contains('menu-acik') || c.contains('konusma-acik') || c.contains('foto-mod') || !!ctx.harita?.acikMi?.() || !!ctx.garaj?.acikMi?.(); };
  let sonDuzen = '';
  // seçilen ekranın bağlanması: html[data-ekran] (yalnız araç, 4x4, minibüste dolu; öbür kiplerde ekranlar aynıdır) ve simidin resmi
  function ekranUygula() {
    const kip = ctx.kip?.aktifAd, e = SURUS.has(kip) ? ekranAl() : '';
    if (degisti('ekran', e)) { kok.dataset.ekran = e; sagDiz(e === 'sade'); dirSifirla(); }
    const r = ARACLI.has(kip) && e !== 'sade' ? direksiyonResmi(kip, ctx.d?.araba?.tur) : ''; // halkalı ekranda resim hiç inmez
    if (r && degisti('dirResim', r)) dirResim.src = r;
  }
  ekranDinle(ekranUygula); // Ayarlar'dan değişince: menü kapanmadan
  function denetle() {
    const ortulu = ortuluMu(), durdu = ortulu || telefon?.style.display === 'flex'; // telefon paneli açıkken kip ilerlemez (ornek.js)
    if (degisti('durdu', durdu) && durdu) { hepsiniBirak(); menuKapat(); }
    if (ortulu && sonDuzen) return;
    const kip = ctx.kip.aktifAd, surus = SURUS.has(kip);
    const duzen = ARACLI.has(kip) ? 'dok-arac' : kip === 'yaya' ? 'dok-yaya' : 'dok-diger';
    if (degisti('kip', kip) && kok.dataset.kip !== (kip ?? '')) kok.dataset.kip = kip ?? '';
    surustu = surus;
    if (degisti('surus', surus)) { kok.classList.toggle('dok-surus', surus); surusPanel.style.display = surus ? 'flex' : 'none'; if (farBtn) farBtn.style.display = surus ? '' : 'none'; }
    if (duzen !== sonDuzen) {
      kok.classList.remove('dok-arac', 'dok-yaya', 'dok-diger'); kok.classList.add(duzen);
      hepsiniBirak(); if (duzen !== 'dok-yaya') b.kos = false;
      sonDuzen = duzen;
    }
    if (degisti('kos', !!b.kos)) kosBtn?.classList.toggle('etkin', !!b.kos); // odak gidince kip.js koşmayı kapatır: düğme de sönsün
    ekranUygula();
    const v = ARACLI.has(kip) ? Math.abs(hizAl()) : 0, durgun = v < (son.get('durgun') ? 1.5 : 0.7); // m/sn; araya pay: yavaş giderken kapı yanıp sönmesin
    if (degisti('durgun', durgun)) kok.classList.toggle('dok-durgun', durgun);
    const yazi0 = etk && etk.style.display !== 'none' ? etk.textContent.replace(/^F\s*·\s*/, '').trim() : '';
    const metin = yazi0 || (kip === 'arac' || kip === 'arazi' ? 'Araçtan in' : ''), cikis = CIKIS.test(metin); // araçtan inme kapısı durunca çıkar (ekran-telefon.css .dok-durgun)
    if (degisti('eylem', metin)) {
      const sp = document.createElement('span'); sp.textContent = kisalt(metin) || 'Etkileşim';
      eylem.innerHTML = cikis ? IKON.cik : ''; eylem.appendChild(sp); eylem.classList.toggle('uzun', metin.length > UZUN); eylem.setAttribute('aria-label', metin);
      eylem.classList.toggle('hazir', !!metin); eylem.style.visibility = metin ? '' : 'hidden'; // yapılacak iş yoksa görünmez
      const ozel = !!metin && !cikis && !SADE.test(metin); eylem.classList.toggle('cikis', cikis); eylem.classList.toggle('ozel', ozel);
    }
    let yola = false; if (surus) try { yola = !!ctx.yolaDon?.onerilir?.(); } catch {}
    if (degisti('yola', yola)) yolaBtn.style.display = yola ? '' : 'none';
    const vinc = $('dokVinc'), yigin = surus ? yola + (!!metin && !cikis) + (!!vinc && vinc.style.display !== 'none') : 0; // sağda üst üste duran düğme sayısı: alt yazı onların üstüne çıkar (ekran-telefon.css)
    if (degisti('yigin', yigin)) kok.dataset.yigin = yigin || '';
    // sinyal ve far durumu (arac-isiklari.js): yanan sinyal yeşil yanıp söner; farın kipi menüdeki düğmesinde yazar
    const isik = ctx.isiklar;
    if (isik && surus) {
      if (degisti('sinyal', isik.sinyal)) { sinyalSol.classList.toggle('yanik', isik.sinyal === 1); sinyalSag.classList.toggle('yanik', isik.sinyal === -1); }
      if (farBtn && degisti('far', isik.farKip)) farBtn.lastElementChild.textContent = `Far: ${FAR[isik.farKip] ?? 'Oto'}`;
    }
    if (sesBtn && degisti('ses', !!ses.sessiz)) { sesBtn.lastElementChild.textContent = ses.sessiz ? 'Ses: Kapalı' : 'Ses: Açık'; sesBtn.classList.toggle('kapali', !!ses.sessiz); }
    if (yakitCubuk && yakitEl) {
      const y = Math.round(Math.max(0, Math.min(100, Number(yakitEl.textContent) || 0))), gizli = yakitSpan?.style.display === 'none';
      if (degisti('yakit', y)) { yakitCubuk.style.width = `${y}%`; yakitKutu.classList.toggle('az', y < 15); yakitKutu.classList.toggle('dusuk', y < 35); } // dusuk: "Boş ekran"da çubuk ancak bundan sonra görünür
      if (degisti('yakitGizli', gizli)) yakitKutu.style.display = gizli ? 'none' : '';
    }
    // bindiğin iş makinesine özel düğmeler (kepçe: kabin/bom/kol/kova, dozer: bıçak, kamyon: damper, yükleyici: kova)
    const yazi = String(vites?.textContent ?? ''), makine = kip === 'santiye' ? (MAKINE.find(([on]) => yazi.startsWith(on))?.[1] ?? '') : kip === 'arazi' && /^4[HL]/.test(yazi) ? 'arazi' : kip === 'arac' && TARLA.has(ctx.d?.araba?.tur) ? 'tarla' : ''; // tarla: alet düğmesini tarla.js koyar, burada yalnız yeri ayrılır
    if (degisti('makine', makine)) { kok.dataset.makine = makine; for (const g of gruplar) g.style.display = g.dataset.makine === makine ? 'grid' : 'none'; } // yer: mobil.css
  }
  setInterval(denetle, 250);
}
