// Oyun kip yöneticisi + etkileşim kayıtları + girdi katmanı.
// Her kip: { gir(ctx, veri), cik(ctx), guncelle(ctx, dt), kamera(ctx, dt), konum?(ctx) }
// Kipler: 'arac', 'yaya' (sonra 'balon', 'kayak', 'binek' aynı arayüzle eklenecek).

export function etkilesimSistemiKur() {
  const kayitlar = new Map();
  let otoId = 1;
  return {
    ekle(kayit) {
      const id = kayit.id ?? `e${otoId++}`;
      kayitlar.set(id, { ...kayit, id });
      return id;
    },
    sil(id) { kayitlar.delete(id); },
    enYakin(ctx, x, z) {
      let en = null, enD = Infinity;
      for (const e of kayitlar.values()) {
        if (e.kosul && !e.kosul(ctx)) continue;
        const ex = typeof e.x === 'function' ? e.x(ctx) : e.x;
        const ez = typeof e.z === 'function' ? e.z(ctx) : e.z;
        const m = Math.hypot(ex - x, ez - z), d = m - (e.one?.(ctx) ?? 0); // one: şu kadar metre daha yakın sayılır (arabadayken "Araçtan in" hep 0 m'dedir)
        if (m <= (e.r ?? 4) && d < enD) { enD = d; en = e; }
      }
      return en;
    },
  };
}

export function girdiKur(canvas, { stilSec, sesBaslat } = {}) {
  const basili = {};
  const basildi = new Set();
  const fare = { dx: 0, dy: 0, surukle: false, sagDx: 0, sagDy: 0, sagSurukle: false, tekerlek: 0 };

  const ESLE = {
    KeyW: 'gaz', ArrowUp: 'gaz',
    KeyS: 'fren', ArrowDown: 'fren',
    KeyA: 'sol', ArrowLeft: 'sol',
    KeyD: 'sag', ArrowRight: 'sag',
    Space: 'elFreni',
    ShiftLeft: 'kos', ShiftRight: 'kos',
  };

  addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    sesBaslat?.();
    if (ESLE[e.code]) { basili[ESLE[e.code]] = true; e.preventDefault(); }
    basili[e.code] = true;
    if (e.repeat) return;
    if (e.altKey && /^Digit[1-9]$/.test(e.code) && stilSec) { // üslup: Alt+1…9 (yalın rakamlar oyunda: yükleyici kova konumları)
      e.preventDefault();
      if (stilSec(+e.code.slice(5) - 1)) return;
    }
    basildi.add(e.code);
  });

  addEventListener('keyup', (e) => {
    if (ESLE[e.code]) basili[ESLE[e.code]] = false;
    basili[e.code] = false;
  });

  addEventListener('blur', () => {
    for (const k in basili) basili[k] = false;
    basildi.clear();
    fare.surukle = false;
    fare.sagSurukle = false;
    fareId = null;
  });

  // Sürükleme parmağa/işaretçiye bağlı (çok dokunuşta sol parmak joystickteyken sağ parmak kamerayı çevirir, hareketler
  // karışmaz). Dokunmatikte ekranın sol yarısı yön içindir (joystick/direksiyon, dokunmatik.js): kamera yalnız sağda.
  let sonX = 0, sonY = 0, sagSonX = 0, sagSonY = 0, fareId = null;
  canvas.addEventListener('pointerdown', (e) => {
    sesBaslat?.();
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45) return;
    if (e.button === 0 && fareId === null) {
      fare.surukle = true;
      fareId = e.pointerId;
      sonX = e.clientX;
      sonY = e.clientY;
    } else if (e.button === 2) {
      fare.sagSurukle = true;
      sagSonX = e.clientX;
      sagSonY = e.clientY;
    }
  });
  addEventListener('pointermove', (e) => {
    if (fare.surukle && e.pointerId === fareId) {
      fare.dx += e.clientX - sonX;
      fare.dy += e.clientY - sonY;
      sonX = e.clientX;
      sonY = e.clientY;
    }
    if (fare.sagSurukle) {
      fare.sagDx += e.clientX - sagSonX;
      fare.sagDy += e.clientY - sagSonY;
      sagSonX = e.clientX;
      sagSonY = e.clientY;
    }
  });
  const birak = (e) => {
    if (e.pointerId === fareId) { fare.surukle = false; fareId = null; }
    if (e.button === 2) fare.sagSurukle = false;
  };
  addEventListener('pointerup', birak);
  addEventListener('pointercancel', birak);
  canvas.addEventListener('wheel', (e) => {
    fare.tekerlek += Math.sign(e.deltaY);
  }, { passive: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    basili,
    basildi,
    fare,
    tusuAldi(kod) { return basildi.has(kod); },
    kareSonu() { basildi.clear(); fare.dx = 0; fare.dy = 0; fare.sagDx = 0; fare.sagDy = 0; fare.tekerlek = 0; },
  };
}

export function kipYoneticisiKur(ctx) {
  const kipler = new Map();
  let aktifAd = null, aktif = null;

  const yonetici = {
    get aktifAd() { return aktifAd; },
    get aktif() { return aktif; },
    kaydet(ad, kip) { kipler.set(ad, kip); },
    gec(ad, veri = null) {
      const yeni = kipler.get(ad);
      if (!yeni) throw new Error(`Bilinmeyen kip: ${ad}`);
      if (aktif?.cik) aktif.cik(ctx);
      aktifAd = ad;
      aktif = yeni;
      if (aktif.gir) aktif.gir(ctx, veri);
    },
    guncelle(dt) {
      if (!aktif) return;
      aktif.guncelle?.(ctx, dt);
      aktif.kamera?.(ctx, dt);
    },
    konum() {
      if (aktif?.konum) return aktif.konum(ctx);
      const s = ctx.d.surus;
      return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz) };
    },
  };
  return yonetici;
}
