// Çizim bağlamı koruması. Telefon (en çok iPhone) oyun arka plandayken ya da bellek dolunca ekran kartı bağlamını geri alır; oyun
// ondan sonra karanlık ve donuk kalıyordu. Burada kayıp yakalanır, "Oyun sürdürülüyor" perdesi çıkar, kayıt yazılır ve sayfa bir kez
// yenilenip oyuncu aynı yere, aynı araca döner. Dönüş ilçe değiştirmenin yolunu kullanır (ilce.js: ilceyeGit → ILCE_GECIS, menüsüz).
//   baglamKoruKur({ renderer, kaydet, konum, yukleniyor, geldi, arka }) → { durum(), durdur() }
//     konum():      oyundaysa { kip, x, z, yon, araba: { x, z, yon } }, menüdeyse null
//     yukleniyor(): açılış sürüyor mu. Açılışta bağlam geri gelirse yenilenmez (iPhone günlüğünde üç açılış böyle kendi toparladı)
//     geldi():      yenilemeden sürerken bir kez çağrılır (ortam ışığı yeniden üretilsin)
//     arka: true    sayfa arka plandayken telefon onu tümden kapatırsa da dönüşte aynı yerden sürer
//   baglamYeri(gecis) → { x, z, yon } | null      ornek.js başlangıç yeri için
//   baglamDon(gecis, { surus, araba, zemin, kip }) dünya hazır olunca arabayı yerine koyar, yayaysa yaya kipine geçer
// Yalnız oyunun ana tuvali dinlenir: garajın kendi çizicisi, fotoğraf modu ve dispose edilen çiziciler tetiklemez.
// Kendiliğinden yenileme 2 dakikada en çok birdir; ikinci kayıpta karar oyuncunun (düğme). ?baglam=0 kapatır.
import { ILCE, ilceyeGit } from './ilce.js';

const KILIT = 'agrida_baglam_v1', GECIS = 'agrida_gecis_v1'; // GECIS: ilce.js ile aynı anahtar
const dene = (f, yedek = null) => { try { return f() ?? yedek; } catch { return yedek; } }; // çağıranın değişkenleri açılışta henüz kurulmamış olabilir
const sayi = (o) => !!o && Number.isFinite(o.x) && Number.isFinite(o.z);

export const baglamYeri = (g) => (g?.baglam && sayi(g) ? { x: g.x, z: g.z, yon: Number.isFinite(g.yon) ? g.yon : 0 } : null);
export function baglamDon(g, { surus, araba, zemin, kip }) {
  const y = baglamYeri(g); if (!y) return false;
  if (sayi(g.araba)) {
    Object.assign(surus, { x: g.araba.x, z: g.araba.z, yon: g.araba.yon ?? 0, hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(surus.x, surus.z);
    araba.grup.position.set(surus.x, surus.y, surus.z); araba.grup.rotation.set(0, surus.yon, 0);
  }
  if (g.kip === 'yaya') kip.gec('yaya', y);
  return true;
}
// oyuncunun geçiş kaydı: at, balon, kayak, iş makinesi gibi kiplerden yaya dönülür (binek yeniden kurulmaz)
const kayitYap = (k) => (sayi(k) ? { tur: 'yol', baglam: 1, kip: k.kip === 'arac' || k.kip === 'arazi' ? k.kip : 'yaya', x: k.x, z: k.z, yon: k.yon ?? 0, araba: sayi(k.araba) ? k.araba : null } : null);

export function baglamKoruKur({ renderer, kaydet = () => {}, konum = () => null, yukleniyor = () => false, geldi = null, arka = false, bekle = 3000, ara = 120000 } = {}) {
  const tuval = renderer?.domElement;
  if (!tuval?.addEventListener || new URLSearchParams(location.search).get('baglam') === '0') return { durum: () => 'kapali', durdur() {} };
  let hal = 'iyi'; // iyi → kayip → yenileniyor | dugme (oyuncu bekleniyor) | iyi
  let acilista = false, yer = null, dondu = false, kapaniyor = false, sayac = 0, arkaYazildi = false, perde = null;

  // ---- perde: yükleniyor yazısı ya da "Yeniden aç" düğmesi; kipi 'serit' ise oyunu kapatmayan küçük öneri ----
  function perdeKur() {
    const s = document.createElement('style');
    s.textContent = `
    #baglamPerde{position:fixed;inset:0;z-index:70;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;background:var(--panel);color:var(--fg);font:600 14px/1.4 var(--yazi)}
    #baglamPerde b{font:700 24px/1.1 var(--yaziDar);letter-spacing:.04em}
    #baglamPerde small{max-width:420px;color:var(--mut);font-size:13px} #baglamPerde small:empty{display:none}
    #baglamPerde button{display:none;min-height:var(--dokun,44px);padding:8px 22px;border:0;border-radius:var(--kose,8px);background:var(--alt);color:var(--altYazi);font:700 15px var(--yazi);cursor:pointer}
    #baglamPerde.dugmeli button{display:block}
    #baglamPerde.serit{inset:calc(54px + env(safe-area-inset-top,0px)) auto auto 50%;transform:translateX(-50%);flex-direction:row;padding:6px 6px 6px 14px;border-radius:var(--kose,8px)}
    #baglamPerde.serit b{font:600 13px var(--yazi);letter-spacing:0}`;
    document.head.appendChild(s);
    perde = document.createElement('div'); perde.id = 'baglamPerde'; perde.setAttribute('role', 'status');
    const b = document.createElement('b'), k = document.createElement('small'), d = document.createElement('button');
    d.type = 'button'; d.textContent = 'Yeniden aç'; d.addEventListener('click', () => yenile());
    perde.append(b, k, d); document.body.appendChild(perde);
    perde.yaz = (sinif, bas, alt = '') => { perde.className = sinif; b.textContent = bas; k.textContent = alt; perde.style.display = 'flex'; };
  }
  const goster = (...a) => { if (!perde) perdeKur(); perde.yaz(...a); };
  const gizle = () => { if (perde) perde.style.display = 'none'; };

  // ---- yenileme kilidi: sekme belleğinde son yenilemenin saati. Yazılamıyorsa kendiliğinden yenilenmez (döngü olmasın) ----
  function kilitAl() {
    try {
      const son = Number(sessionStorage.getItem(KILIT)) || 0, simdi = Date.now();
      if (son && simdi >= son && simdi - son < ara) return false;
      sessionStorage.setItem(KILIT, String(simdi)); return sessionStorage.getItem(KILIT) === String(simdi);
    } catch { return false; }
  }
  function yenile() { // perde bir kez çizilsin diye kısa bekler
    if (hal === 'yenileniyor') return;
    hal = 'yenileniyor'; clearTimeout(sayac);
    goster('', 'Oyun sürdürülüyor…', yer ? 'Kaldığın yere dönülüyor' : '');
    setTimeout(() => { if (!yer || !ilceyeGit(ILCE, yer)) location.reload(); }, 60);
  }
  function surdur() { // yenilemeden devam
    hal = 'iyi'; clearTimeout(sayac); gizle(); if (geldi) dene(geldi);
  }
  function karar(geriGeldi) {
    clearTimeout(sayac);
    if (geriGeldi && acilista) { surdur(); return; }
    if (hal !== 'dugme' && kilitAl()) { yenile(); return; }
    if (geriGeldi) { // az önce yenilendi: oyuncuyu durdurma, görüntü bozuksa kendi yeniler
      surdur(); goster('serit dugmeli', 'Görüntü bozuksa'); sayac = setTimeout(() => { if (hal === 'iyi') gizle(); }, 20000); return;
    }
    hal = 'dugme'; goster('dugmeli', 'Görüntü durdu', 'Telefonun belleği dolmuş olabilir. Öbür uygulamaları kapatıp oyunu yeniden aç. İlerlemen kayıtlı.');
  }

  function kayboldu(e) {
    e?.preventDefault?.(); // yoksa tarayıcı bağlamı hiç geri vermez
    if (kapaniyor || hal !== 'iyi') return;
    clearTimeout(sayac); hal = 'kayip'; dondu = false;
    acilista = dene(yukleniyor, true); yer = acilista ? null : kayitYap(dene(konum));
    if (!acilista) dene(kaydet);
    goster('', 'Oyun sürdürülüyor…');
    if (!document.hidden) sayac = setTimeout(() => karar(false), bekle);
  }
  function geriGeldi() {
    if (hal !== 'kayip' && hal !== 'dugme') return;
    if (document.hidden) dondu = true; else karar(true); // arka plandayken ağır yükleme başlatılmaz, öne gelince
  }
  function gorunurluk() {
    if (document.hidden) {
      clearTimeout(sayac);
      if (arka && !kapaniyor && hal === 'iyi') { const k = kayitYap(dene(konum)); if (k) try { if (!sessionStorage.getItem(GECIS)) { sessionStorage.setItem(GECIS, JSON.stringify({ ...k, ilce: ILCE })); arkaYazildi = true; dene(kaydet); } } catch { /* depolama kapalı */ } }
      return;
    }
    if (arkaYazildi) { arkaYazildi = false; try { sessionStorage.removeItem(GECIS); } catch { /* yok */ } } // sayfa kapanmamış: gerek kalmadı
    if (hal === 'kayip') { if (dondu) karar(true); else { clearTimeout(sayac); sayac = setTimeout(() => karar(false), bekle); } }
    else if (hal === 'iyi') { gizle(); if (dene(() => renderer.getContext().isContextLost(), false)) kayboldu(); } // olay gelmeden kaybolmuş
  }
  const kapan = () => { kapaniyor = true; }, geriAc = () => { kapaniyor = false; }; // sayfadan çıkarken gelen kayıp sayılmaz

  const dinle = [[tuval, 'webglcontextlost', kayboldu], [tuval, 'webglcontextrestored', geriGeldi], [document, 'visibilitychange', gorunurluk], [globalThis, 'pagehide', kapan], [globalThis, 'pageshow', geriAc]];
  for (const [h, ad, f] of dinle) h.addEventListener(ad, f);
  return { durum: () => hal, durdur() { clearTimeout(sayac); for (const [h, ad, f] of dinle) h.removeEventListener(ad, f); gizle(); } };
}
