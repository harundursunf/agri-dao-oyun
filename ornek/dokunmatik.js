// Dokunmatik kontroller (telefon/tablet): kipe göre değişen düzen.
//   araç, 4x4 ve iş makinesi: solda direksiyon simidi (çevirdikçe ara değerli döner, bırakınca ortalar), sağda gaz/fren pedalı, el freni
//   yürüyüş: solda joystick; koş (aç/kapa), zıpla
//   diğer (at, kayak, balon): solda joystick; ata koş ve zıpla, kayağa zıpla, balona brülör
//   her kipte: bağlama göre yazısı değişen eylem düğmesi (F: Bin / İn / Kullan…), kamera; yükleyicide kova paneli
//   araç yolda kalınca "Yola dön" (ctx.yolaDon) · sağ üstte Harita ve Daha (telefon, garaj, far, hava, ses, grafik, duraklat)
// Ayrıca: dikey tutulunca "yan çevir" uyarısı, tarayıcıda ilk dokunuşta tam ekran + yatay kilit, kısa titreşim geri bildirimi.
// Basılı parmaklar tek defterdedir (parmak): kalkınca, iptal olunca, sekme ya da panel değişince bırakılır; gaz takılı kalmaz.
// Yerler ve dokunma payları mobil.css'te. Deneme: node araclar/ekran-yerlesim.mjs (yerleşim) ve ... dokun (davranış).
const yakala = (el, id) => { try { el.setPointerCapture(id); } catch {} }; // bazı tarayıcılar/yapay dokunuşlar reddeder: düğme yine çalışsın
// Çizgi ikonlar (24×24; renk currentColor). Görünüş index.html'de (#dokunmatik button svg)
const svg = (d, ek = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${ek}><path d="${d}"/></svg>`;
const IKON = {
  sol: svg('M10.5 5 3.5 12l7 7v-4.3H20.5V9.3H10.5z'),
  sag: svg('M13.5 5l7 7-7 7v-4.3H3.5V9.3h10z'),
  far: svg('M14.5 6.2c3.8 0 6.6 2.6 6.6 5.8s-2.8 5.8-6.6 5.8c-1.1 0-1.8-.8-1.8-1.8V8c0-1 .7-1.8 1.8-1.8z M3 8.6l6.6 1.4 M3 12.4l6.6 1.2 M3 16.2l6.6 1'),
  korna: svg('M2.8 10.3h3.4l1.8-.9h4.6L19.8 5v14l-7.2-4.4H8l-1.8-.9H2.8z M8 9.4v5.2'),
  kamera: svg('M3.2 7.6h10.6c.9 0 1.6.7 1.6 1.6v5.6c0 .9-.7 1.6-1.6 1.6H3.2c-.9 0-1.6-.7-1.6-1.6V9.2c0-.9.7-1.6 1.6-1.6z M15.4 10.6l6-3v8.8l-6-3'),
  elFreni: svg('M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M4.6 6.4a9.2 9.2 0 0 0 0 11.2 M19.4 6.4a9.2 9.2 0 0 1 0 11.2 M10.4 15.4V8.8h2.2a1.9 1.9 0 0 1 0 3.8h-2.2'),
  cik: svg('M13.5 4H6v16h7.5 M10 12h10.5 M17.5 9l3 3-3 3'),
  kos: svg('M14.5 5.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z M7 10.5l3.6-2.6 3.4 1.4 2 3.2 3 .6 M10.6 7.9 9.2 13.5l3.6 2.6-1.4 5 M9.2 13.5 6.6 17H3'),
  zipla: svg('M12 4.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z M7.5 9.5l4.5-2.3 4.5 2.3 M12 7.2v6.3 M8.8 19l3.2-5.5 3.2 5.5 M5 22.5h14'),
  harita: svg('M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z M9 4.5v13 M15 6.5v13'),
  telefon: svg('M8.2 2.8h7.6c.9 0 1.6.7 1.6 1.6v15.2c0 .9-.7 1.6-1.6 1.6H8.2c-.9 0-1.6-.7-1.6-1.6V4.4c0-.9.7-1.6 1.6-1.6z M10.8 18.2h2.4'),
  garaj: svg('M3 10.2 12 4l9 6.2 M5.2 9v11 M18.8 9v11 M8 17.6h8 M8.6 17.6l.9-3.3h5l.9 3.3 M7.8 17.6v2 M16.2 17.6v2'),
  yakit: svg('M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M3.5 20h12M7.5 8h4M14 10h1.8a1.5 1.5 0 0 1 1.5 1.5v4.2a1.4 1.4 0 0 0 2.8 0V8.6L17.5 6'),
  daha: svg('M5 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z M12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z M19 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z'),
  av: svg('M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M12 2.5v5 M12 16.5v5 M2.5 12h5 M16.5 12h5'),
  duraklat: svg('M8.5 5v14 M15.5 5v14'),
  ses: svg('M3.5 9.5v5h3.6l4.9 4v-13l-4.9 4z M15.5 9a4.2 4.2 0 0 1 0 6 M18 6.5a7.8 7.8 0 0 1 0 11'),
  grafik: svg('M4 4.5V19h16 M8.5 15.5v-3 M12.5 15.5v-7 M16.5 15.5v-5'),
  yola: svg('M4.2 12a7.8 7.8 0 1 0 2.5-5.7L4 8.6 M4 4v4.6h4.6'),
  alev: svg('M12 21.2a6.2 6.2 0 0 0 6.2-6.2c0-4.6-4.4-6.3-4.7-12.2-4 2-6 5.3-5.3 9-.9-.4-1.5-1.3-1.7-2.4-.5 1.6-.7 3.6-.7 5.6a6.2 6.2 0 0 0 6.2 6.2z'),
  cevir: svg('M5 9h14a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 5 9z M18 13v2 M7.5 6a7 7 0 0 1 9 0 M16.7 3.2V6.2h-3'),
};
const FAR = { oto: 'Oto', kisa: 'Kısa', uzun: 'Uzun', kapali: 'Kapalı' };
const SURUS = new Set(['arac', 'arazi', 'minibus']), ARACLI = new Set([...SURUS, 'santiye']), KADRANLI = new Set([...ARACLI, 'kayak', 'balon']);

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
  const parmakBirak = (e) => { const f = parmak.get(e.pointerId); if (f) { parmak.delete(e.pointerId); f(); } };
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
    if (e.pointerId !== joyId) return;
    const R = joyR, dx = Math.max(-R, Math.min(R, e.clientX - jx0)), dy = Math.max(-R, Math.min(R, e.clientY - jy0));
    top.style.transform = `translate(${dx}px, ${dy}px)`;
    const e2 = R * 0.28;
    b.sol = dx < -e2; b.sag = dx > e2; b.gaz = dy < -e2; b.fren = dy > e2;
    b.joyAktif = true; b.joyX = dx / R; b.joyY = -dy / R;
  });

  // ---- direksiyon simidi ----
  const dir = $('dokDireksiyon'), simit = dir.querySelector('svg');
  const MAKS = 2.3, YAY = 19.7; // ±132° · yayın hızı (1/sn): 60 karede kare başına ×0,72; süreye bağlı, 30 ve 120 karede de aynı
  let dirId = null, aci = 0, sonAci = 0, donus = null, dcx = 0, dcy = 0, dirR = 80;
  const dirUygula = () => {
    simit.style.transform = `rotate(${aci}rad)`;
    const v = -aci / MAKS; // + sola
    b.direksiyon = Math.abs(v) < 0.03 ? 0 : v;
    b.sol = v > 0.14; b.sag = v < -0.14;
  };
  function dirSifirla() { cancelAnimationFrame(donus); dirId = null; aci = 0; dirUygula(); }
  const dirOlc = () => { const r = dir.getBoundingClientRect(); dcx = r.left + r.width / 2; dcy = r.top + r.height / 2; dirR = r.width / 2; }; // her harekette yeniden ölçülmez
  dir.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (dirId !== null) return; // simitte zaten bir parmak var
    ses.baslat(); titret();
    dirId = e.pointerId; yakala(dir, e.pointerId); cancelAnimationFrame(donus);
    dirOlc(); sonAci = Math.atan2(e.clientY - dcy, e.clientX - dcx);
    parmakAl(e.pointerId, dirBirak);
  });
  function dirCevir(e) {
    const dx = e.clientX - dcx, dy = e.clientY - dcy, a = Math.atan2(dy, dx);
    let d = a - sonAci; d = Math.atan2(Math.sin(d), Math.cos(d)); sonAci = a;
    if (dx * dx + dy * dy < dirR * dirR * 0.03) return; // parmak göbekten (yarıçapın %17'si) geçerken açı savrulur: sayılmaz
    aci = Math.max(-MAKS, Math.min(MAKS, aci + d)); dirUygula();
  }
  function dirBirak() { // bırakınca yay gibi ortaya döner
    dirId = null; let once = null;
    const adim = (t) => { const dt = once === null ? 1 / 60 : Math.min(0.1, Math.max(0, t - once) / 1000); once = t; aci *= Math.exp(-YAY * dt); if (Math.abs(aci) < 0.01) aci = 0; dirUygula(); if (aci) donus = requestAnimationFrame(adim); };
    donus = requestAnimationFrame(adim);
  }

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

  // ---- sürüş düğmeleri (araç, minibüs, 4x4): sinyal ◀ ▶ (Q / E), ortada korna (B, basılı) — direksiyonun üstünde. Far (J) "Daha"da ----
  // görünüş ve yer index.html ile mobil.css'te (#dokSurus, .dIk yuvarlak, .sinyal)
  const surusPanel = document.createElement('div');
  surusPanel.id = 'dokSurus';
  const surusDugme = (ikon, kod, sinif, basili = false, etiket = '') => {
    const d2 = document.createElement('button'); d2.type = 'button'; d2.innerHTML = ikon; d2.className = sinif; d2.setAttribute('aria-label', etiket);
    d2.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(d2, e.pointerId);
      if (basili) bas(kod, d2, e.pointerId);
      else { d2.classList.add('etkin'); girdi.basildi.add(kod); setTimeout(() => d2.classList.remove('etkin'), 160); }
    });
    surusPanel.appendChild(d2); return d2;
  };
  const sinyalSol = surusDugme(IKON.sol, 'KeyQ', 'dIk sinyal', false, 'Sol sinyal');
  surusDugme(IKON.korna, 'KeyB', 'dIk', true, 'Korna');
  const sinyalSag = surusDugme(IKON.sag, 'KeyE', 'dIk sinyal', false, 'Sağ sinyal');
  $('dokunmatik').appendChild(surusPanel);

  // ---- sağ alttaki düğmelere ikon (eylem yazısı bağlama göre değişir, aşağıda) ----
  const ikonla = (id, ikon, yazi = '') => { const b2 = $(id); if (b2) { b2.innerHTML = ikon + (yazi ? `<span>${yazi}</span>` : ''); if (!yazi) b2.setAttribute('aria-label', id.replace('dok', '')); } };
  ikonla('dokKamera', IKON.kamera); ikonla('dokElFreni', IKON.elFreni); ikonla('dokKos', IKON.kos, 'Koş'); ikonla('dokZipla', IKON.zipla, 'Zıpla');

  // ---- sağ üst: Harita bir dokunuşta; Telefon, Garaj, Ava çık, Far, Hava, Ses, Grafik, Duraklat "Daha"nın açılır kutusunda (#sagAyar) ----
  let farBtn = null, sesBtn = null, menuKapat = () => {};
  if (sag) {
    const kutu = (b2, ikon, yazi) => { if (b2) b2.innerHTML = `${ikon}<span>${yazi}</span>`; };
    const yeni = (id, ikon, yazi, tus) => { const b2 = document.createElement('button'); b2.type = 'button'; b2.id = id; kutu(b2, ikon, yazi); if (tus) b2.addEventListener('click', () => { girdi.basildi.add(tus); setTimeout(denetle, 60); }); return b2; };
    kutu($('haritaBtn'), IKON.harita, 'HARİTA'); kutu($('telBtn'), IKON.telefon, 'Telefon'); kutu($('garajBtn'), IKON.garaj, 'Garaj'); kutu($('avBtn'), IKON.av, 'Ava çık');
    const ayarBtn = yeni('ayarBtn', IKON.daha, 'DAHA'), acilir = document.createElement('div'); acilir.id = 'sagAyar';
    farBtn = yeni('farBtn', IKON.far, 'Far: Oto', 'KeyJ'); sesBtn = yeni('sesBtn', IKON.ses, 'Ses: Açık', 'KeyM');
    const durakBtn = yeni('durakBtn', IKON.duraklat, 'Duraklat'); // oyunu durdurur (oyun-ui.js); ctx.oyunUi.duraklat bağlı değilse telefondaki Duraklat düğmesinin işi
    durakBtn.addEventListener('click', () => { menuKapat(); const f = ctx.oyunUi?.duraklat; if (f) f(); else $('telMenu')?.click(); });
    for (const b2 of [$('telBtn'), $('garajBtn'), $('avBtn'), farBtn, $('havaBtn'), sesBtn, $('kaliteBtn'), durakBtn]) if (b2) acilir.appendChild(b2); // hava yazısını ornek.js yazar, simgesi mobil.css'te
    const menuAc = (a) => { for (const e of [sag, acilir, ayarBtn]) e.classList.toggle('acik', a); };
    menuKapat = () => { if (acilir.classList.contains('acik')) menuAc(false); };
    ayarBtn.addEventListener('click', (e) => { e.stopPropagation(); menuAc(!acilir.classList.contains('acik')); });
    acilir.addEventListener('click', (e) => { if (e.target.closest?.('#telBtn, #garajBtn, #avBtn')) menuKapat(); }); // öbürlerinde kutu açık kalır: art arda basılır
    addEventListener('pointerdown', (e) => { if (!acilir.contains(e.target) && !ayarBtn.contains(e.target)) menuKapat(); }, true);
    sag.append(ayarBtn, acilir);
  }
  // bilgi kartı: "Kapat" satırına dokununca kapanır (klavyede F / Esc)
  $('bilgiKart')?.querySelector?.('.kapat')?.addEventListener('click', () => girdi.basildi.add('Escape'));

  // ---- hız kadranı (telefon): 240° yay devri gösterir (araba: motor devri; diğerlerinde hız oranı), yakıt ince çubuk ----
  const gost = $('gosterge'), yakitEl = $('yakit'), yakitSpan = $('yakitSpan');
  let kadranYay = null, yakitCubuk = null, yakitKutu = null, kadranSaat = 0;
  if (gost) {
    gost.insertAdjacentHTML('afterbegin', `<svg class="ddKadran" viewBox="0 0 104 104" aria-hidden="true">
      <defs><linearGradient id="ddKadranDolgu" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:var(--alt)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--alt)"/></linearGradient></defs>
      <path d="M24.4 79.6A39 39 0 1 1 79.6 79.6" fill="none" stroke="rgba(10,12,16,.45)" stroke-width="7" stroke-linecap="round"/>
      <path d="M24.4 79.6A39 39 0 1 1 79.6 79.6" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3.2" stroke-linecap="round"/>
      <path class="yay" d="M24.4 79.6A39 39 0 1 1 79.6 79.6" pathLength="100" fill="none" stroke="url(#ddKadranDolgu)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0 100"/>
      <path d="M19.2 84.8l2.4-2.4M9.4 66.7l3.1-1.3M7 45l3.3.6M14.3 24.4l2.8 1.9M30.2 9.9l1.4 3.1M52 5v3.4M73.8 9.9l-1.4 3.1M89.7 24.4l-2.8 1.9M97 45l-3.3.6M94.6 66.7l-3.1-1.3M84.8 84.8l-2.4-2.4" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`);
    gost.insertAdjacentHTML('beforeend', `<div class="ddYakit">${IKON.yakit}<b><i></i></b></div>`);
    kadranYay = gost.querySelector('.ddKadran .yay'); yakitKutu = gost.querySelector('.ddYakit'); yakitCubuk = yakitKutu.querySelector('i');
  }
  // kadran yalnız görünürken çalışır (saniyede 10; denetle açar, kapatır): her karede uyanan döngü yok
  const kadranYaz = () => {
    if (ortuluMu()) return; // menü, harita, garaj yeni açıldı: denetle birazdan saati durdurur
    const s2 = window.__surus;
    let oran = ctx.kip?.aktifAd === 'arac' && s2 ? Math.max(0, (s2.rpm - 700) / 6500) : Math.min(1, (window.__oyun?.hiz ?? 0) / 130);
    oran = Math.round(Math.min(1, oran) * 120) / 120;
    if (degisti('oran', oran)) kadranYay.setAttribute('stroke-dasharray', `${(oran * 100).toFixed(1)} 100`);
  };
  const kadranAc = (a) => { if (!kadranYay || a === !!kadranSaat) return; if (a) kadranSaat = setInterval(kadranYaz, 100); else { clearInterval(kadranSaat); kadranSaat = 0; } };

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
  function denetle() {
    const ortulu = ortuluMu(), durdu = ortulu || telefon?.style.display === 'flex'; // telefon paneli açıkken kip ilerlemez (ornek.js)
    if (degisti('durdu', durdu) && durdu) { hepsiniBirak(); menuKapat(); }
    if (ortulu && sonDuzen) { kadranAc(false); return; }
    const kip = ctx.kip.aktifAd, surus = SURUS.has(kip);
    const duzen = ARACLI.has(kip) ? 'dok-arac' : kip === 'yaya' ? 'dok-yaya' : 'dok-diger';
    if (degisti('kip', kip) && kok.dataset.kip !== (kip ?? '')) kok.dataset.kip = kip ?? '';
    if (degisti('surus', surus)) { surusPanel.style.display = surus ? 'flex' : 'none'; if (farBtn) farBtn.style.display = surus ? '' : 'none'; }
    if (duzen !== sonDuzen) {
      kok.classList.remove('dok-arac', 'dok-yaya', 'dok-diger'); kok.classList.add(duzen);
      hepsiniBirak(); if (duzen !== 'dok-yaya') b.kos = false;
      sonDuzen = duzen;
    }
    if (degisti('kos', !!b.kos)) kosBtn?.classList.toggle('etkin', !!b.kos); // odak gidince kip.js koşmayı kapatır: düğme de sönsün
    kadranAc(!ortulu && KADRANLI.has(kip));
    const yazi0 = etk && etk.style.display !== 'none' ? etk.textContent.replace(/^F\s*·\s*/, '').trim() : '';
    const metin = yazi0 || (kip === 'arac' || kip === 'arazi' ? 'Araçtan in' : ''); // araçtayken F her an iner
    const cikis = /(araçtan|motordan|traktörden|minibüsten|araçtan) in|^in$/i.test(metin);
    if (degisti('eylem', metin)) {
      const sp = document.createElement('span'); sp.textContent = kisalt(metin) || 'Etkileşim';
      eylem.innerHTML = cikis ? IKON.cik : ''; eylem.appendChild(sp); eylem.classList.toggle('uzun', metin.length > UZUN);
      eylem.classList.toggle('hazir', !!metin); eylem.style.visibility = metin ? '' : 'hidden'; // yapılacak iş yoksa görünmez
      eylem.classList.toggle('ozel', !!metin && !cikis); // araçtan inmek her an mümkün: sade kalır; özel eylemler (Bin, Av Bayii…) amber
    }
    let yola = false; if (surus) try { yola = !!ctx.yolaDon?.onerilir?.(); } catch {}
    if (degisti('yola', yola)) yolaBtn.style.display = yola ? '' : 'none';
    // sinyal ve far durumu (arac-isiklari.js): yanan sinyal yeşil yanıp söner; farın kipi "Daha"daki düğmesinde yazar
    const isik = ctx.isiklar;
    if (isik && surus) {
      if (degisti('sinyal', isik.sinyal)) { sinyalSol.classList.toggle('yanik', isik.sinyal === 1); sinyalSag.classList.toggle('yanik', isik.sinyal === -1); }
      if (farBtn && degisti('far', isik.farKip)) farBtn.lastElementChild.textContent = `Far: ${FAR[isik.farKip] ?? 'Oto'}`;
    }
    if (sesBtn && degisti('ses', !!ses.sessiz)) { sesBtn.lastElementChild.textContent = ses.sessiz ? 'Ses: Kapalı' : 'Ses: Açık'; sesBtn.classList.toggle('kapali', !!ses.sessiz); }
    if (yakitCubuk && yakitEl) {
      const y = Math.round(Math.max(0, Math.min(100, Number(yakitEl.textContent) || 0))), gizli = yakitSpan?.style.display === 'none';
      if (degisti('yakit', y)) { yakitCubuk.style.width = `${y}%`; yakitKutu.classList.toggle('az', y < 15); }
      if (degisti('yakitGizli', gizli)) yakitKutu.style.display = gizli ? 'none' : '';
    }
    // bindiğin iş makinesine özel düğmeler (kepçe: kabin/bom/kol/kova, dozer: bıçak, kamyon: damper, yükleyici: kova)
    const yazi = String(vites?.textContent ?? ''), makine = kip === 'santiye' ? (MAKINE.find(([on]) => yazi.startsWith(on))?.[1] ?? '') : kip === 'arazi' && /^4[HL]/.test(yazi) ? 'arazi' : '';
    if (degisti('makine', makine)) { kok.dataset.makine = makine; for (const g of gruplar) g.style.display = g.dataset.makine === makine ? 'grid' : 'none'; } // yer: mobil.css
  }
  setInterval(denetle, 250);
}
