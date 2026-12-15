// Telefon günlüğü ve canlı yenileme (geliştirme): oyun bilgisayardaki sunucuya ölçüm ve olay satırları gönderir
// (ciktilar/telefon/gunluk.jsonl). 5 sn'de bir özet: FPS, en düşük FPS, en uzun kare, uzun kare sayısı, çizim/üçgen, çözünürlük,
// kip, konum. Anında: donma (700 ms üstü kare), JS hatası, grafik bağlamı kaybı. ?canli ile açılan sayfa kod değişince kendini yeniler.
// disKare: true ise günlük kendi kare döngüsünü kurmaz; dönen işlevi ana döngü çizdiği her karede (zaman damgasıyla) çağırır.
// Kare sınırında (telefonda 30 FPS) ekranın yenilenme hızı değil, gerçekten çizilen kare sayılır.
export function gunlukBaslat({ renderer, etkin = true, canli = false, ekBilgi = () => ({}), disKare = false } = {}) {
  if (canli && typeof EventSource !== 'undefined') {
    const es = new EventSource('/api/canli');
    es.onmessage = (e) => { if (String(e.data).startsWith('yenile')) location.reload(); };
  }
  if (!etkin) return;
  const oturum = Math.random().toString(36).slice(2, 8);
  const gonder = (veri) => {
    const govde = JSON.stringify({ oturum, ...veri });
    try { if (navigator.sendBeacon?.('/api/gunluk', new Blob([govde], { type: 'application/json' }))) return; } catch {}
    fetch('/api/gunluk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: govde, keepalive: true }).catch(() => {});
  };
  const durum = () => {
    const o = window.__oyun ?? {}, i = renderer?.info?.render ?? {};
    return { kip: o.kip, x: Math.round(o.x ?? 0), z: Math.round(o.z ?? 0), cizim: i.calls, ucgen: i.triangles, pr: +(renderer?.getPixelRatio?.() ?? 0).toFixed(2), ...ekBilgi() };
  };
  gonder({ tur: 'basla', ua: navigator.userAgent, ekran: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, gpu: (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { return '?'; } })() });
  addEventListener('error', (e) => gonder({ tur: 'hata', mesaj: String(e.message).slice(0, 300), yer: `${e.filename ?? ''}:${e.lineno ?? ''}`, ...durum() }));
  addEventListener('unhandledrejection', (e) => gonder({ tur: 'hata', mesaj: String(e.reason?.message ?? e.reason).slice(0, 300), ...durum() }));
  renderer?.domElement?.addEventListener('webglcontextlost', () => gonder({ tur: 'baglam-kaybi', ...durum() }));
  document.addEventListener('visibilitychange', () => gonder({ tur: document.hidden ? 'arka-plan' : 'on-plan', ...durum() }));
  let son = performance.now(), n = 0, enUzun = 0, uzunSay = 0, enDusuk = Infinity, pencereBas = son, saniyeBas = son, saniyeN = 0;
  // arka plandan dönünce bekleme süresi donma sayılmasın: sayaçlar sıfırlanır
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { son = pencereBas = saniyeBas = performance.now(); n = saniyeN = 0; enUzun = 0; } });
  // kara kutu: saniyede bir son durum telefonda saklanır; uygulama çöküp kapanırsa bir sonraki açılışta gönderilir
  const KK = 'agri_kara_kutu';
  try { const eski = JSON.parse(localStorage.getItem(KK) || 'null'); if (eski && !eski.temiz) gonder({ tur: 'onceki-oturum-coktu', ...eski }); } catch {}
  let sonFps = 0;
  setInterval(() => { try { localStorage.setItem(KK, JSON.stringify({ temiz: false, an: new Date().toISOString(), fps: sonFps, bellek: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, ...durum() })); } catch {} }, 1000);
  addEventListener('pagehide', () => { try { const k = JSON.parse(localStorage.getItem(KK) || '{}'); k.temiz = true; localStorage.setItem(KK, JSON.stringify(k)); } catch {} });
  const isle = (t) => {
    const dt = t - son; son = t; n++; saniyeN++;
    if (dt > enUzun) enUzun = dt;
    if (dt > 100) uzunSay++;
    if (dt > 700 && !document.hidden) gonder({ tur: 'donma', ms: Math.round(dt), ...durum() });
    if (t - saniyeBas >= 1000) { sonFps = Math.round((saniyeN * 1000) / (t - saniyeBas)); enDusuk = Math.min(enDusuk, sonFps); saniyeBas = t; saniyeN = 0; }
    if (t - pencereBas >= 5000) {
      gonder({ tur: 'ozet', fps: +((n * 1000) / (t - pencereBas)).toFixed(1), enDusukFps: Number.isFinite(enDusuk) ? +enDusuk.toFixed(1) : null, enUzunMs: Math.round(enUzun), uzunKare: uzunSay, ...durum() });
      pencereBas = t; n = 0; enUzun = 0; uzunSay = 0; enDusuk = Infinity;
    }
  };
  // yükleme sırasında (ana döngü başlamadan) kendi döngüsü sayar: açılış donmaları yine yazılır; ilk dış karede bırakır
  let dis = false;
  const dongu = (t) => { if (dis) return; isle(t); requestAnimationFrame(dongu); };
  requestAnimationFrame(dongu);
  if (!disKare) return null;
  const kare = (t) => { if (!dis) { dis = true; son = t; } isle(t); };
  kare.olay = (tur, veri = {}) => gonder({ tur, ...veri, ...durum() }); // tek seferlik olay (ör. açılış süreleri)
  return kare;
}
