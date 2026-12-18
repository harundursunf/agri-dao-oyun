// Dokunmatik kontroller (telefon/tablet): kipe göre değişen düzen.
//   araç, 4x4 ve iş makinesi: solda direksiyon simidi (çevirdikçe ara değerli döner, bırakınca ortalar), sağda gaz/fren pedalı, el freni
//   yürüyüş: solda joystick; koş (aç/kapa), zıpla
//   diğer (at, kayak, balon): solda joystick
//   her kipte: bağlama göre yazısı değişen eylem düğmesi (F: Bin / İn / Kullan…), kamera; yükleyicide kova paneli
// Ayrıca: dikey tutulunca "yan çevir" uyarısı, tarayıcıda ilk dokunuşta tam ekran + yatay kilit, kısa titreşim geri bildirimi.
const yakala = (el, id) => { try { el.setPointerCapture(id); } catch {} }; // bazı tarayıcılar/yapay dokunuşlar reddeder: düğme yine çalışsın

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
  const surusDugme = (yazi, kod, sinif, basili = false) => {
    const d2 = document.createElement('button'); d2.type = 'button'; d2.textContent = yazi; d2.className = sinif;
    d2.addEventListener('pointerdown', (e) => {
      ses.baslat(); titret(); e.preventDefault(); yakala(d2, e.pointerId);
      d2.classList.add('etkin');
      if (basili) b[kod] = true;
      else { girdi.basildi.add(kod); setTimeout(() => d2.classList.remove('etkin'), 160); }
    });
    if (basili) { const birak = () => { b[kod] = false; d2.classList.remove('etkin'); }; d2.addEventListener('pointerup', birak); d2.addEventListener('pointercancel', birak); }
    surusPanel.appendChild(d2);
  };
  surusDugme('◀', 'KeyQ', 'dOk'); surusDugme('▶', 'KeyE', 'dOk'); surusDugme('Far', 'KeyJ', 'dYuv'); surusDugme('Korna', 'KeyB', 'dYuv dKirmizi', true);
  $('dokunmatik').appendChild(surusPanel);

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
    const metin = etk && etk.style.display !== 'none' ? etk.textContent.replace(/^F\s*·\s*/, '').trim() : '';
    const eylemMetin = metin ? (metin.length > 18 ? metin.slice(0, 17) + '…' : metin) : 'Etkileşim';
    if (eylemMetin !== sonEylemMetin) { sonEylemMetin = eylemMetin; eylem.textContent = eylemMetin; }
    const eylemHazir = !!metin;
    if (eylemHazir !== sonEylemHazir) { sonEylemHazir = eylemHazir; eylem.classList.toggle('hazir', eylemHazir); }
    // bindiğin iş makinesine özel düğmeler (kepçe: kabin/bom/kol/kova, dozer: bıçak, kamyon: damper, yükleyici: kova)
    const yazi = String(vites?.textContent ?? ''), makine = kip === 'santiye' ? (MAKINE.find(([on]) => yazi.startsWith(on))?.[1] ?? '') : /^4[HL]/.test(yazi) ? 'arazi' : '';
    if (makine !== sonMakine) { for (const g of gruplar) g.style.display = g.dataset.makine === makine ? 'grid' : 'none'; sonMakine = makine; }
    if (yatay) {
      const yDisp = innerHeight > innerWidth * 1.05 ? 'flex' : 'none';
      if (yDisp !== sonYatayDisp) { sonYatayDisp = yDisp; yatay.style.display = yDisp; }
    }
  }, 250);
}
