// Dokunmatik kontroller (telefon/tablet): kipe göre değişen düzen.
//   araç, 4x4 ve iş makinesi: solda direksiyon simidi (çevirdikçe ara değerli döner, bırakınca ortalar), sağda gaz/fren pedalı, el freni
//   yürüyüş: solda joystick; koş (aç/kapa), zıpla
//   diğer (at, kayak, balon): solda joystick
//   her kipte: bağlama göre yazısı değişen eylem düğmesi (F: Bin / İn / Kullan…), kamera; yükleyicide kova paneli
// Ayrıca: dikey tutulunca "yan çevir" uyarısı, tarayıcıda ilk dokunuşta tam ekran + yatay kilit, kısa titreşim geri bildirimi.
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
  ayar: svg('M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z M19.2 13.4l1.6 1.2-1.7 3-1.9-.6a7 7 0 0 1-1.9 1.1L15 20h-3.4l-.4-1.9a7 7 0 0 1-1.9-1.1l-1.9.6-1.7-3 1.6-1.2a7 7 0 0 1 0-2.2L5.7 10l1.7-3 1.9.6a7 7 0 0 1 1.9-1.1L11.6 4.6H15l.4 1.9a7 7 0 0 1 1.9 1.1l1.9-.6 1.7 3-1.6 1.2a7 7 0 0 1 0 2.2z'),
  yakit: svg('M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M3.5 20h12M7.5 8h4M14 10h1.8a1.5 1.5 0 0 1 1.5 1.5v4.2a1.4 1.4 0 0 0 2.8 0V8.6L17.5 6'),
};

export function dokunmatikKur({ girdi, ctx, ses, $ }) {
  const kok = document.documentElement, b = girdi.basili;
  kok.classList.add('dok-acik');
  $('dokunmatik').style.display = 'block';
  const titret = () => { try { navigator.vibrate?.(8); } catch {} };
  const uygulamaMi = !!window.Capacitor?.isNativePlatform?.();

  // tarayıcıda ilk dokunuşta tam ekran ve yatay kilit (iPhone Safari desteklemez; uygulamada yerel tam ekran var)
  const tamEkran = () => {
    if (uygulamaMi || document.fullscreenElement || !kok.requestFullscreen) return;
    kok.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  };
  addEventListener('pointerdown', tamEkran, { capture: true });

  // ---- grafik kalitesi düğmesi (Düşük → Orta → Yüksek; seçim telefonda saklanır, oyun yeniden açılır) ----
  const KAD = { dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek' }, SIRA = ['dusuk', 'orta', 'yuksek'];
  const simdiki = (() => { try { return localStorage.getItem('agri_mkalite') || 'orta'; } catch { return 'orta'; } })();
  const sag = $('sagDugmeler');
  if (sag && !$('kaliteBtn')) {
    const kb = document.createElement('button'); kb.type = 'button'; kb.id = 'kaliteBtn'; kb.textContent = `Grafik: ${KAD[simdiki] ?? 'Orta'}`;
    kb.addEventListener('click', () => {
      const yeni = SIRA[(SIRA.indexOf(simdiki) + 1) % SIRA.length];
      try { localStorage.setItem('agri_mkalite', yeni); } catch {}
      kb.textContent = `Grafik: ${KAD[yeni]} …`; setTimeout(() => location.reload(), 150);
    });
    sag.appendChild(kb);
  }

  // ---- joystick ----
  // Yürürken ve diğer kiplerde ekranın sol yarısında nereye dokunulursa joystick oraya gelir (sağ yarı kamera, kip.js)
  const joy = $('dokJoy'), top = $('dokTop');
  let joyId = null, jx0 = 0, jy0 = 0;
  // b.joyX / b.joyY: itiş oranı (−1…1, ileri +); yürüyüşte hızı belirler (kipler/yaya.js). Diğer kipler sol/sag/gaz/fren okur.
  const joySifirla = (e) => { if (e && e.pointerId !== joyId) return; joyId = null; top.style.transform = 'translate(0, 0)'; joy.style.transform = ''; b.sol = b.sag = b.gaz = b.fren = false; b.joyAktif = false; b.joyX = b.joyY = 0; };
  joy.addEventListener('pointerdown', (e) => {
    ses.baslat(); joyId = e.pointerId; yakala(joy, e.pointerId);
    const r = joy.getBoundingClientRect(); jx0 = r.left + r.width / 2; jy0 = r.top + r.height / 2;
  });
  const tuval = ctx.renderer?.domElement;
  tuval?.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.clientX >= innerWidth * 0.45 || joyId !== null) return;
    if (!kok.classList.contains('dok-yaya') && !kok.classList.contains('dok-diger')) return;
    ses.baslat(); joyId = e.pointerId;
    const r = joy.getBoundingClientRect();
    joy.style.transform = `translate(${e.clientX - (r.left + r.width / 2)}px, ${e.clientY - (r.top + r.height / 2)}px)`;
    jx0 = e.clientX; jy0 = e.clientY;
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    const R = joy.clientWidth * 0.36, dx = Math.max(-R, Math.min(R, e.clientX - jx0)), dy = Math.max(-R, Math.min(R, e.clientY - jy0));
    top.style.transform = `translate(${dx}px, ${dy}px)`;
    const e2 = R * 0.28;
    b.sol = dx < -e2; b.sag = dx > e2; b.gaz = dy < -e2; b.fren = dy > e2;
    b.joyAktif = true; b.joyX = dx / R; b.joyY = -dy / R;
  });
  addEventListener('pointerup', joySifirla); addEventListener('pointercancel', joySifirla);

  // ---- direksiyon simidi ----
  const dir = $('dokDireksiyon'), simit = dir.querySelector('svg');
  const MAKS = 2.3; // ±132°
  let dirId = null, aci = 0, sonAci = 0, donus = null;
  const dirUygula = () => {
    simit.style.transform = `rotate(${aci}rad)`;
    const v = -aci / MAKS; // + sola
    b.direksiyon = Math.abs(v) < 0.03 ? 0 : v;
    b.sol = v > 0.14; b.sag = v < -0.14;
  };
  const merkez = () => { const r = dir.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  dir.addEventListener('pointerdown', (e) => {
    ses.baslat(); titret(); e.preventDefault();
    dirId = e.pointerId; yakala(dir, e.pointerId); cancelAnimationFrame(donus);
    const [cx, cy] = merkez(); sonAci = Math.atan2(e.clientY - cy, e.clientX - cx);
  });
  dir.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dirId) return;
    const [cx, cy] = merkez(), a = Math.atan2(e.clientY - cy, e.clientX - cx);
    let d = a - sonAci; d = Math.atan2(Math.sin(d), Math.cos(d)); sonAci = a;
    aci = Math.max(-MAKS, Math.min(MAKS, aci + d)); dirUygula();
  });
  const dirBirak = () => { // bırakınca yay gibi ortaya döner
    dirId = null;
    const adim = () => { aci *= 0.72; if (Math.abs(aci) < 0.01) aci = 0; dirUygula(); if (aci) donus = requestAnimationFrame(adim); };
    donus = requestAnimationFrame(adim);
  };
  dir.addEventListener('pointerup', dirBirak); dir.addEventListener('pointercancel', dirBirak);

  // ---- basılı tutulan (pedal, el freni), aç/kapa (koş) ve tek vuruş (F, kamera, zıpla, kova) düğmeleri ----
  for (const btn of document.querySelectorAll('#dokunmatik [data-dok]')) {
    const ad = btn.dataset.dok, kalici = btn.hasAttribute('data-kalici');
    btn.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(btn, e.pointerId);
      if (kalici) { b[ad] = !b[ad]; btn.classList.toggle('etkin', b[ad]); return; }
      b[ad] = true; btn.classList.add('etkin');
    });
    if (!kalici) {
      const birak = () => { b[ad] = false; btn.classList.remove('etkin'); };
      btn.addEventListener('pointerup', birak); btn.addEventListener('pointercancel', birak);
    }
  }
  for (const btn of document.querySelectorAll('#dokunmatik [data-dok-tik]')) {
    btn.addEventListener('pointerdown', (e) => { ses.baslat(); titret(); e.preventDefault(); girdi.basildi.add(btn.dataset.dokTik); btn.classList.add('etkin'); setTimeout(() => btn.classList.remove('etkin'), 140); });
  }

  // ---- sürüş düğmeleri (araç, minibüs, 4x4): sinyal ◀ ▶ (Q / E), far (J), korna (B, basılı) — direksiyonun üstünde ----
  // görünüş ve yer index.html'de (#dokSurus, .dOk sinyal, .dYuv yuvarlak, .dKirmizi korna)
  const surusPanel = document.createElement('div');
  surusPanel.id = 'dokSurus';
  const surusDugme = (ikon, kod, sinif, basili = false, etiket = '') => {
    const d2 = document.createElement('button'); d2.type = 'button'; d2.innerHTML = ikon; d2.className = sinif; d2.setAttribute('aria-label', etiket);
    d2.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(d2, e.pointerId);
      d2.classList.add('etkin');
      if (basili) b[kod] = true;
      else { girdi.basildi.add(kod); setTimeout(() => d2.classList.remove('etkin'), 160); }
    });
    if (basili) { const birak = () => { b[kod] = false; d2.classList.remove('etkin'); }; d2.addEventListener('pointerup', birak); d2.addEventListener('pointercancel', birak); }
    surusPanel.appendChild(d2);
  };
  surusDugme(IKON.sol, 'KeyQ', 'dIk sinyal', false, 'Sol sinyal'); surusDugme(IKON.far, 'KeyJ', 'dIk far', false, 'Far');
  surusDugme(IKON.korna, 'KeyB', 'dIk', true, 'Korna'); surusDugme(IKON.sag, 'KeyE', 'dIk sinyal', false, 'Sağ sinyal');
  $('dokunmatik').appendChild(surusPanel);
  const [sinyalSol, farDug, , sinyalSag] = surusPanel.children;

  // ---- sağ alttaki düğmelere ikon (eylem yazısı bağlama göre değişir, aşağıda) ----
  const ikonla = (id, ikon, yazi = '') => { const b2 = $(id); if (b2) { b2.innerHTML = ikon + (yazi ? `<span>${yazi}</span>` : ''); if (!yazi) b2.setAttribute('aria-label', id.replace('dok', '')); } };
  ikonla('dokKamera', IKON.kamera); ikonla('dokElFreni', IKON.elFreni); ikonla('dokKos', IKON.kos, 'Koş'); ikonla('dokZipla', IKON.zipla, 'Zıpla');

  // ---- sağ üst: Harita / Telefon / Garaj / Ayarlar ikon kutuları; Hava ve Grafik Ayarlar'ın açılır kutusunda ----
  if (sag) {
    const kutu = (b2, ikon, yazi) => { if (b2) b2.innerHTML = `${ikon}<span>${yazi}</span>`; };
    kutu($('haritaBtn'), IKON.harita, 'HARİTA'); kutu($('telBtn'), IKON.telefon, 'TELEFON'); kutu($('garajBtn'), IKON.garaj, 'GARAJ');
    const ayarBtn = document.createElement('button'); ayarBtn.type = 'button'; ayarBtn.id = 'ayarBtn'; kutu(ayarBtn, IKON.ayar, 'AYARLAR');
    const acilir = document.createElement('div'); acilir.id = 'sagAyar';
    for (const id of ['havaBtn', 'kaliteBtn']) { const b2 = $(id); if (b2) acilir.appendChild(b2); }
    const ayarKapat = () => { acilir.classList.remove('acik'); ayarBtn.classList.remove('acik'); };
    ayarBtn.addEventListener('click', (e) => { e.stopPropagation(); const a = !acilir.classList.contains('acik'); acilir.classList.toggle('acik', a); ayarBtn.classList.toggle('acik', a); });
    addEventListener('pointerdown', (e) => { if (!acilir.contains(e.target) && e.target !== ayarBtn && !ayarBtn.contains(e.target)) ayarKapat(); }, true);
    sag.append(ayarBtn, acilir);
  }

  // ---- hız kadranı (telefon): 240° yay devri gösterir (araba: motor devri; diğerlerinde hız oranı), yakıt ince çubuk ----
  const gost = $('gosterge'), yakitEl = $('yakit'), yakitSpan = $('yakitSpan');
  let kadranYay = null, yakitCubuk = null, yakitKutu = null;
  if (gost) {
    gost.insertAdjacentHTML('afterbegin', `<svg class="ddKadran" viewBox="0 0 104 104" aria-hidden="true">
      <defs><linearGradient id="ddKadranDolgu" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f5b041" stop-opacity=".55"/><stop offset="1" stop-color="#f5b041"/></linearGradient></defs>
      <path d="M24.4 79.6A39 39 0 1 1 79.6 79.6" fill="none" stroke="rgba(10,12,16,.45)" stroke-width="7" stroke-linecap="round"/>
      <path d="M24.4 79.6A39 39 0 1 1 79.6 79.6" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3.2" stroke-linecap="round"/>
      <path class="yay" d="M24.4 79.6A39 39 0 1 1 79.6 79.6" pathLength="100" fill="none" stroke="url(#ddKadranDolgu)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0 100"/>
      <path d="M19.2 84.8l2.4-2.4M9.4 66.7l3.1-1.3M7 45l3.3.6M14.3 24.4l2.8 1.9M30.2 9.9l1.4 3.1M52 5v3.4M73.8 9.9l-1.4 3.1M89.7 24.4l-2.8 1.9M97 45l-3.3.6M94.6 66.7l-3.1-1.3M84.8 84.8l-2.4-2.4" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`);
    gost.insertAdjacentHTML('beforeend', `<div class="ddYakit">${IKON.yakit}<b><i></i></b></div>`);
    kadranYay = gost.querySelector('.ddKadran .yay'); yakitKutu = gost.querySelector('.ddYakit'); yakitCubuk = yakitKutu.querySelector('i');
    let sonOran = -1, sonKare = 0;
    const kadranDongu = (t) => {
      requestAnimationFrame(kadranDongu);
      if (t - sonKare < 45) return; sonKare = t; // ~22 Hz yeter
      const kip = ctx.kip?.aktifAd, s2 = window.__surus;
      let oran = kip === 'arac' && s2 ? Math.max(0, (s2.rpm - 700) / 6500) : Math.min(1, (window.__oyun?.hiz ?? 0) / 130);
      oran = Math.round(Math.min(1, oran) * 200) / 200;
      if (oran !== sonOran) { sonOran = oran; kadranYay.setAttribute('stroke-dasharray', `${(oran * 100).toFixed(1)} 100`); }
    };
    requestAnimationFrame(kadranDongu);
  }

  // ---- kipe göre düzen, eylem düğmesi yazısı, yan çevir uyarısı (4 kez/sn) ----
  const eylem = $('dokEylem'), etk = $('etkilesim'), yatay = $('dokYatay'), vites = $('vites');
  const gruplar = [...document.querySelectorAll('#dokMakine .dokGrup')];
  const MAKINE = [['Yükleyici', 'yukleyici'], ['Kepçe', 'kepce'], ['Dozer', 'dozer'], ['Kamyon', 'kamyon'], ['Silindir', 'silindir']];
  let sonDuzen = '', sonMakine = '', sonSurusDisp = 'none', sonEylemMetin = null, sonEylemHazir = null, sonYatayDisp = '';
  setInterval(() => {
    const kip = ctx.kip.aktifAd;
    const duzen = kip === 'arac' || kip === 'santiye' || kip === 'arazi' || kip === 'minibus' ? 'dok-arac' : kip === 'yaya' ? 'dok-yaya' : 'dok-diger';
    const surusDisp = kip === 'arac' || kip === 'arazi' || kip === 'minibus' ? 'flex' : 'none';
    if (surusDisp !== sonSurusDisp) { sonSurusDisp = surusDisp; surusPanel.style.display = surusDisp; }
    if (duzen !== sonDuzen) {
      kok.classList.remove('dok-arac', 'dok-yaya', 'dok-diger'); kok.classList.add(duzen);
      b.sol = b.sag = b.gaz = b.fren = b.elFreni = false; b.direksiyon = 0; aci = 0; dirUygula(); joySifirla();
      if (duzen !== 'dok-yaya') { b.kos = false; $('dokKos')?.classList.remove('etkin'); }
      sonDuzen = duzen;
    }
    const yazi0 = etk && etk.style.display !== 'none' ? etk.textContent.replace(/^F\s*·\s*/, '').trim() : '';
    const metin = yazi0 || (kip === 'arac' || kip === 'arazi' ? 'Araçtan in' : ''); // araçtayken F her an iner
    const eylemMetin = metin ? (metin.length > 18 ? metin.slice(0, 17) + '…' : metin) : 'Etkileşim';
    const cikis = /(araçtan|motordan|traktörden|minibüsten|araçtan) in|^in$/i.test(metin);
    if (eylemMetin !== sonEylemMetin) { sonEylemMetin = eylemMetin; eylem.innerHTML = (cikis ? IKON.cik : '') + `<span>${eylemMetin.replace(/[<&]/g, '')}</span>`; }
    const eylemHazir = !!metin;
    if (eylemHazir !== sonEylemHazir) { sonEylemHazir = eylemHazir; eylem.classList.toggle('hazir', eylemHazir); eylem.style.visibility = eylemHazir ? '' : 'hidden'; } // yapılacak iş yoksa görünmez
    eylem.classList.toggle('ozel', eylemHazir && !cikis); // araçtan inmek her an mümkün: sade kalır; özel eylemler (Bin, Av Bayii…) amber
    // sinyal ve far durumu (arac-isiklari.js): yanan sinyal yeşil yanıp söner; far kısa yeşil, uzun mavi, kapalı soluk
    const isik = ctx.isiklar;
    if (isik && surusDisp !== 'none') {
      sinyalSol.classList.toggle('yanik', isik.sinyal === 1); sinyalSag.classList.toggle('yanik', isik.sinyal === -1);
      const fk = isik.farKip;
      farDug.classList.toggle('farKisa', fk === 'kisa'); farDug.classList.toggle('farUzun', fk === 'uzun'); farDug.classList.toggle('farKapali', fk === 'kapali');
    }
    if (yakitCubuk && yakitEl) {
      const y = Math.max(0, Math.min(100, Number(yakitEl.textContent) || 0));
      yakitCubuk.style.width = `${y}%`; yakitKutu.classList.toggle('az', y < 15);
      yakitKutu.style.display = yakitSpan && yakitSpan.style.display === 'none' ? 'none' : '';
    }
    // bindiğin iş makinesine özel düğmeler (kepçe: kabin/bom/kol/kova, dozer: bıçak, kamyon: damper, yükleyici: kova)
    const yazi = String(vites?.textContent ?? ''), makine = kip === 'santiye' ? (MAKINE.find(([on]) => yazi.startsWith(on))?.[1] ?? '') : /^4[HL]/.test(yazi) ? 'arazi' : '';
    if (makine !== sonMakine) { for (const g of gruplar) g.style.display = g.dataset.makine === makine ? 'grid' : 'none'; sonMakine = makine; }
    if (yatay) {
      const yDisp = innerHeight > innerWidth * 1.05 ? 'flex' : 'none';
      if (yDisp !== sonYatayDisp) { sonYatayDisp = yDisp; yatay.style.display = yDisp; }
    }
  }, 250);
}
