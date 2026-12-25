// Av kipi: birinci şahıs, yürüyerek avlanma (av-saha.js'teki dağda tavşan, geyik, keklik). İki silah: dürbünlü tüfek
// (geyik, tavşan) ve çifte (saçma: keklik, tavşan). Vurulan av torbaya girer (av-torba.js), kasabadaki Av Bayii'nde satılır.
//  Bilgisayar: tıkla → fare kilitlenir (Esc bırakır) · fare bak · sol tık ateş · sağ tık (basılı) ya da V nişan · R doldur
//  · Q (ya da 1/2) silah değiştir · C çömel · Shift koş (nişandayken nefes tut) · Boşluk zıpla · F etkileşim · H harita
//  Dokunmatik: sol yarı yürü, sağ yarı bak; ATEŞ, DÜRBÜN/NİŞAN, DOLDUR, ÇÖMEL, KOŞ, silah düğmeleri.
// Gürültü ve görünüş hayvanların algısına gider (koşmak, çömelmek, kulede durmak, rüzgâr yok sayılır). Atış sesi bütün
// hayvanları ürkütür. Mermi: ışın (450 m) → hayvan, ağaç gövdesi/kaya, arazi; isabet sesi uzaklıkla gecikir.
// Kip arayüzü (kip.js): gir/cik/guncelle/kamera/konum. Dünyadan sonra tüfek ayrı katmanda çizilir (ctx.ustCiz).
import * as THREE from '../lib/three.module.js';
import { tufekKur } from '../av-tufek.js';
import { aracEngelCoz } from '../arac-engel.js';
import { binisYeri } from '../arac-surus.js';
import { izSistemiKur } from '../av-iz.js';
import { avKaydi, torbaEkle, torbaOku, torbaSayim, raporCiz, raporSatirlari, avAdi, kgYazi, tl, fisekOku, fisekYaz } from '../av-torba.js';

const GOZ = 1.62, GOZ_COMEL = 1.0, FOV = 66, FOV_DURBUN = 12, FOV_CIFTE = 50;
const SILAH = { tufek: { ad: 'Tüfek', kap: 5, yedek: 30, fisek: 'Fişek', nisan: 'DÜRBÜN' }, cifte: { ad: 'Çifte', kap: 2, yedek: 40, fisek: 'Saçma', nisan: 'NİŞAN' } };
const BOLGE_KISA = { bas: 'baş', boyun: 'boyun', kalp: 'kalp-akciğer', omuz: 'omuz', sirt: 'omurga', karin: 'karın', arka: 'but', on: 'göğüs' };
const KAYIT = 'agrida_av_v1';
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const YON_OK = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

function stilEkle() {
  if (document.getElementById('avStil')) return;
  const s = document.createElement('style'); s.id = 'avStil';
  s.textContent = `
  #avHud{position:fixed;inset:0;pointer-events:none;z-index:4;display:none;font-family:var(--yazi,system-ui,sans-serif)}
  html.av-kip #avHud{display:block}
  html.av-kip #gosterge,html.av-kip #nefesKutu,html.av-kip #dokKamera,html.av-kip #etiket{display:none!important}
  #avNisangah{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%);transition:opacity .15s}
  #avNisangah::before{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 0 2px rgba(0,0,0,.9)}
  #avNisangah i{position:absolute;background:rgba(255,255,255,.8);box-shadow:0 0 2px rgba(0,0,0,.8)}
  #avNisangah i:nth-child(1){left:10px;top:0;width:2px;height:6px}#avNisangah i:nth-child(2){left:10px;bottom:0;width:2px;height:6px}
  #avNisangah i:nth-child(3){top:10px;left:0;width:6px;height:2px}#avNisangah i:nth-child(4){top:10px;right:0;width:6px;height:2px}
  #avDurbun{position:absolute;inset:0;opacity:0;transition:opacity .08s;background:radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 0,rgba(0,0,0,0) calc(min(44vw,44vh) - 26px),rgba(0,0,0,.55) calc(min(44vw,44vh) - 6px),#000 min(44vw,44vh))}
  #avDurbun b{position:absolute;left:50%;top:50%;background:#0b0b0b}
  #avDurbun .y1{width:min(37vw,37vh);height:3px;margin:-1.5px 0 0 calc(-1 * min(44vw,44vh))}#avDurbun .y2{width:min(37vw,37vh);height:3px;margin:-1.5px 0 0 calc(min(44vw,44vh) - min(37vw,37vh))}
  #avDurbun .d1{height:min(37vw,37vh);width:3px;margin:calc(-1 * min(44vw,44vh)) 0 0 -1.5px}#avDurbun .d2{height:min(37vw,37vh);width:3px;margin:calc(min(44vw,44vh) - min(37vw,37vh)) 0 0 -1.5px}
  #avDurbun .ix{width:calc(2 * min(7vw,7vh));height:1px;margin:-.5px 0 0 calc(-1 * min(7vw,7vh))}#avDurbun .iy{height:calc(2 * min(7vw,7vh));width:1px;margin:calc(-1 * min(7vw,7vh)) 0 0 -.5px}
  #avDurbun .no{width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:#c4271b}
  #avIsaret{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(45deg);width:30px;height:30px;opacity:0}
  #avIsaret::before,#avIsaret::after{content:'';position:absolute;background:#fff;box-shadow:0 0 3px #000}
  #avIsaret::before{left:14px;top:0;width:2px;height:30px}#avIsaret::after{top:14px;left:0;height:2px;width:30px}
  #avIsaret.olu::before,#avIsaret.olu::after{background:#ff5a3c}
  #avPanel{position:absolute;right:18px;bottom:22px;text-align:right;color:#fff;text-shadow:var(--golge,0 1px 3px #000)}
  #avPanel .fs{font:800 44px/1 var(--yazi,system-ui);letter-spacing:.02em}#avPanel .fs small{font-size:17px;opacity:.75;margin-left:4px}
  #avPanel .fsAd{font:700 11px var(--yazi,system-ui);letter-spacing:.18em;text-transform:uppercase;opacity:.85}
  #avPanel .torba{margin-top:6px;font:700 12.5px var(--yazi,system-ui);letter-spacing:.06em}
  #avPanel .torba span{margin-left:10px}
  #avTanim{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);color:#fff;font:700 12px var(--yazi,system-ui);letter-spacing:.06em;text-shadow:0 1px 3px #000;white-space:nowrap;display:none}
  #avTanim.korunan{color:#ff6b57;font-weight:800}
  #avCeza{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,84vw);background:rgba(18,10,10,.92);color:#fff;border-left:3px solid #e0321f;border-radius:4px;padding:12px 16px;font:600 12.5px/1.5 var(--yazi,system-ui);display:none;pointer-events:auto}
  #avCeza h4{margin:0 0 4px;font:800 14px var(--yazi,system-ui);letter-spacing:.14em;text-transform:uppercase;color:#ff6b57} #avCeza b{color:#ffd2c8} #avCeza small{display:block;margin-top:6px;opacity:.65}
  #avDarbe{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(150,0,0,0) 35%,rgba(150,0,0,.65) 100%);opacity:0}
  #avIz{position:absolute;left:50%;top:104px;transform:translateX(-50%);color:#fff;font:700 12.5px var(--yazi,system-ui);letter-spacing:.06em;text-shadow:0 1px 3px #000;background:rgba(0,0,0,.38);padding:4px 11px;border-radius:3px;display:none;white-space:nowrap}
  #avKilit{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);color:#fff;font:700 13px var(--yazi,system-ui);letter-spacing:.08em;text-transform:uppercase;background:rgba(0,0,0,.5);border-bottom:2px solid var(--alt,#e2b74a);padding:7px 14px;border-radius:3px;display:none}
  #avNefes{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);width:120px;height:4px;background:rgba(0,0,0,.4);border-radius:2px;display:none}
  #avNefes i{display:block;height:100%;background:#cfe6f2;border-radius:2px}
  /* dokunmatik: eylem düğmesinin üstünde tek sıra (sağ üstteki harita/telefon düğmelerine ve sol yarıdaki joysticke değmez) */
  #avDok{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(60px + env(safe-area-inset-bottom,0px));display:none;pointer-events:auto;width:412px;height:86px}
  html.dok-acik #avDok{display:block}
  html.dok-acik #avPanel{bottom:auto;right:auto;text-align:left;top:calc(74px + env(safe-area-inset-top,0px));left:calc(14px + env(safe-area-inset-left,0px))}
  html.dok-acik #avPanel .fs{font-size:28px} html.dok-acik #avPanel .torba{font-size:11px} html.dok-acik #avKilit{display:none!important}
  html.dok-acik #avIz{top:calc(56px + env(safe-area-inset-top,0px))}
  #avDok button{position:absolute;bottom:0;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(14,16,20,.52);box-shadow:0 2px 10px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.06);color:#f4f1ea;font:700 10px var(--dYazi,system-ui);letter-spacing:.1em;text-transform:uppercase;text-shadow:none;touch-action:none;padding:0}
  #avDok button.etkin{background:var(--alt,#f5b041);border-color:transparent;color:#17130c;text-shadow:none}
  #avDok .ates{right:0;width:86px;height:86px;background:rgba(190,44,32,.72);border-color:rgba(255,130,120,.45);font-size:13px}
  #avDok .nisan{right:96px;width:66px;height:66px;bottom:4px}
  #avDok .doldur{right:172px;width:54px;height:54px;bottom:8px}
  #avDok .comel{right:234px;width:54px;height:54px;bottom:8px}
  #avDok .kos{right:296px;width:54px;height:54px;bottom:8px}
  #avDok .silah{right:358px;width:54px;height:54px;bottom:8px;background:rgba(60,48,26,.6);font-size:10px}
  #avPanel .torba b{color:var(--alt,#e2b74a)}
  /* vuruş raporu: avı alınca (yandan siluet, kırmızı isabet noktaları) */
  #avRapor{position:absolute;right:18px;top:50%;transform:translateY(-50%);width:300px;background:rgba(10,12,16,.86);color:#fff;border-left:3px solid var(--alt,#e2b74a);border-radius:4px;padding:10px 12px 9px;display:none;pointer-events:auto;font:600 12px/1.45 var(--yazi,system-ui)}
  #avRapor h4{margin:0;font:800 13px var(--yazi,system-ui);letter-spacing:.14em;text-transform:uppercase;color:var(--alt,#e2b74a)}
  #avRapor .alt{opacity:.75;font-size:11.5px;margin-bottom:4px}
  #avRapor canvas{display:block;width:100%;height:auto;margin:2px 0 6px;background:rgba(255,255,255,.04);border-radius:3px}
  #avRapor .sat div{display:flex;justify-content:space-between;gap:10px;border-top:1px solid rgba(255,255,255,.08);padding:2px 0}
  #avRapor .sat span{opacity:.7} #avRapor .sat b{text-align:right}
  #avRapor small{display:block;margin-top:5px;opacity:.6;font-size:10.5px}
  html.dok-acik #avRapor{right:auto;left:50%;top:calc(76px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(480px,58vw);font-size:10.5px;line-height:1.3;padding:6px 10px}
  html.dok-acik #avRapor .ic{display:flex;gap:10px;align-items:center} html.dok-acik #avRapor canvas{width:44%;margin:0} html.dok-acik #avRapor .sat{flex:1}
  html.dok-acik #avRapor h4{font-size:11.5px} html.dok-acik #avRapor .alt{margin-bottom:2px;font-size:10px} html.dok-acik #avRapor small{margin-top:3px}
  /* nasıl oynanır kartı (telefonda her girişte, bilgisayarda ilk girişte; ? ile yeniden) ve telefonda etkileşim yazısı */
  #avYardim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:min(520px,86vw);background:rgba(10,12,16,.84);color:#fff;border-left:3px solid var(--alt,#e2b74a);border-radius:4px;padding:12px 16px;font:600 12.5px/1.55 var(--yazi,system-ui);display:none;pointer-events:auto}
  #avYardim b{color:var(--alt,#e2b74a);font-weight:800;letter-spacing:.03em} #avYardim h4{margin:0 0 6px;font:800 13px var(--yazi,system-ui);letter-spacing:.16em;text-transform:uppercase;color:var(--alt,#e2b74a)}
  #avYardim small{display:block;margin-top:7px;opacity:.7}
  #avPusula{position:absolute;left:50%;top:calc(18px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(440px,70vw);height:30px;pointer-events:auto;cursor:pointer;display:none}
  #avPusula .serit{position:absolute;left:0;right:0;top:11px;height:18px;border-radius:9px;background:rgba(10,12,16,.42);border:1px solid rgba(255,255,255,.16);overflow:hidden}
  #avPusula .orta{position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(255,255,255,.55)}
  #avPusula .nk{position:absolute;top:50%;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:#e8402c;box-shadow:0 0 6px rgba(255,70,40,.9),0 0 0 1.5px rgba(0,0,0,.55);transition:opacity .2s}
  #avPusula .nk.koru{background:#f2b53a;box-shadow:0 0 5px rgba(240,170,40,.8),0 0 0 1.5px rgba(0,0,0,.55)}
  #avPusula .nk.kenar{opacity:.55;width:8px;height:8px;margin:-4px 0 0 -4px}
  #avPusula .yz{position:absolute;left:0;right:0;top:-3px;text-align:center;color:#fff;font:700 11.5px var(--yazi,system-ui);letter-spacing:.05em;text-shadow:0 1px 3px #000;white-space:nowrap}
  #avPusula.kapali{width:auto;display:block}#avPusula.kapali .serit{display:none}#avPusula.kapali .yz{position:static;display:inline-block;background:rgba(10,12,16,.42);border:1px solid rgba(255,255,255,.16);border-radius:9px;padding:2px 10px;font-size:10.5px;opacity:.8}
  html.dok-acik #avPusula{top:calc(52px + env(safe-area-inset-top,0px))}
  html.dok-acik #avIz{top:calc(98px + env(safe-area-inset-top,0px))}
  #avSoru{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));top:calc(150px + env(safe-area-inset-top,0px));width:30px;height:30px;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);background:rgba(10,12,16,.45);color:#fff;font:800 15px var(--yazi,system-ui);pointer-events:auto;padding:0}
  html:not(.dok-acik) #avSoru{top:auto;bottom:118px;left:14px}
  html.dok-acik.av-kip #etkilesim{visibility:visible!important;bottom:calc(158px + env(safe-area-inset-bottom,0px));font-size:12px}`;
  document.head.appendChild(s);
}

export function avKipiKur(ctx, av, { bildir = () => {}, basarimAc = () => {}, ekonomi = null, mobil = false } = {}) {
  stilEkle();
  const T3 = THREE; let tufek = tufekKur({ mobil });
  const hud = document.createElement('div'); hud.id = 'avHud';
  hud.innerHTML = '<div id="avNisangah"><i></i><i></i><i></i><i></i></div><div id="avDurbun"><b class="y1"></b><b class="y2"></b><b class="d1"></b><b class="d2"></b><b class="ix"></b><b class="iy"></b><b class="no"></b></div>' +
    '<div id="avDarbe"></div><div id="avIsaret"></div><div id="avPusula" title="Yön ipucu (B)"><div class="yz"></div><div class="serit"><div class="orta"></div></div></div><div id="avIz"></div><div id="avTanim"></div><div id="avCeza"></div><div id="avKilit">Tıkla: nişan al</div><div id="avNefes"><i></i></div>' +
    '<div id="avPanel"><div class="fsAd"><span id="avSilahAd">Tüfek</span> · <span id="avFisekAd">Fişek</span></div><div class="fs"><span id="avSarjor">5</span><small>/ <span id="avYedek">30</span></small></div><div class="torba" id="avTorba">Torba boş</div></div>' +
    '<div id="avYardim"></div><button type="button" id="avSoru" aria-label="Nasıl oynanır">?</button><div id="avRapor"></div>' +
    '<div id="avDok"><button type="button" class="ates" data-av="ates">ATEŞ</button><button type="button" class="nisan" data-av="nisan">DÜRBÜN</button><button type="button" class="doldur" data-av="doldur">DOLDUR</button><button type="button" class="comel" data-av="comel">ÇÖMEL</button><button type="button" class="kos" data-av="kos">KOŞ</button><button type="button" class="silah" data-av="silah">ÇİFTE</button></div>';
  document.body.appendChild(hud);
  const $ = (id) => document.getElementById(id);
  const el = { nisangah: $('avNisangah'), durbun: $('avDurbun'), isaret: $('avIsaret'), iz: $('avIz'), pusula: $('avPusula'), pusulaYz: $('avPusula').firstChild, pusulaSerit: $('avPusula').lastChild, kilit: $('avKilit'), nefes: $('avNefes'), nefesI: $('avNefes').firstChild, sarjor: $('avSarjor'), yedek: $('avYedek'), torba: $('avTorba'), silahAd: $('avSilahAd'), fisekAd: $('avFisekAd'), rapor: $('avRapor'), dok: $('avDok'), tanim: $('avTanim'), ceza: $('avCeza'), darbe: $('avDarbe') };
  const dokunmatik = () => document.documentElement.classList.contains('dok-acik');
  // nasıl oynanır: telefonda klavye harfleri yok, düğmeler anlatılır
  const yardimEl = $('avYardim');
  let yardimT = 0, ilkGiris = true;
  const yardimGoster = (sure = 15) => {
    yardimEl.innerHTML = dokunmatik()
      ? '<h4>Nasıl oynanır</h4>Sol yarı: <b>yürü</b> · Sağ yarı: <b>bak</b> (parmağını sürükle)<br><b>ATEŞ</b>: vur · <b>DÜRBÜN</b>/<b>NİŞAN</b>: nişan al (aç/kapat)<br><b>DOLDUR</b>: fişek sür · <b>ÇÖMEL</b>: sessiz yürü · <b>KOŞ</b>: aç/kapat<br><b>ÇİFTE</b>/<b>TÜFEK</b>: silah değiştir (keklik çifteyle, geyik tüfekle)<br><b>ETKİLEŞİM</b>: avı torbaya koy, kuleye çık/in, arabaya bin, fişek al<br>Torbadaki avı kasabadaki <b>Av Bayii</b>nde sat · fişek de oradan<br><b>Ayı, kurt, dağ keçisi korunur</b>: vurma, ceza yersin · Hayvan sabah ve akşamüstü çıkar, öğlen ormanda yatar<small>Dokun: kapat · <b>?</b> ile yeniden aç</small>'
      : '<h4>Nasıl oynanır</h4><b>Tıkla</b>: fare kilitlenir, sonra <b>sol tık</b> ateş · <b>Sağ tık</b> (basılı) ya da <b>V</b>: nişan<br><b>W A S D</b>: yürü · <b>Shift</b>: koş (nişanda nefes tut) · <b>C</b>: çömel · <b>R</b>: doldur<br><b>Q</b> (ya da <b>1</b>/<b>2</b>): tüfek ↔ çifte (keklik çifteyle, geyik tüfekle)<br><b>F</b>: avı torbaya koy, kuleye çık/in, arabaya bin, fişek al · <b>H</b>: harita<br><b>B</b>: yön ipucu (üstteki şeritte kırmızı nokta = hayvan, ~300 m)<br>Torbadaki avı kasabadaki <b>Av Bayii</b>nde sat · fişek de oradan<br><b>Ayı, kurt, dağ keçisi korunur</b>: vurma, ceza yersin (dürbünde adı yazar)<br>Hayvan sabah ve akşamüstü çayıra çıkar, öğlen sık ormanda yatar<small>Tıkla: kapat · <b>?</b> ile yeniden aç</small>';
    yardimEl.style.display = 'block'; yardimT = sure;
  };
  const yardimKapat = () => { yardimEl.style.display = 'none'; yardimT = 0; };
  yardimEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); yardimKapat(); });
  // yön ipucu: yakındaki canlı hayvanlar pusula şeridinde nokta (kırmızı; korunan tür sarı); B ya da şeride dokun: aç/kapa
  let ipucuAcik = true; try { ipucuAcik = localStorage.getItem('agrida_av_ipucu_v1') !== '0'; } catch {}
  const ipucuNk = [], IPUCU_MENZIL = 320, IPUCU_YARI = 1.75;
  const ipucuAyarla = (a) => { ipucuAcik = a; try { localStorage.setItem('agrida_av_ipucu_v1', a ? '1' : '0'); } catch {} el.pusula.classList.toggle('kapali', !a); if (!a) el.pusulaYz.textContent = 'İpucu kapalı · aç'; };
  el.pusula.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ipucuAyarla(!ipucuAcik); });
  $('avSoru').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (yardimEl.style.display === 'block') yardimKapat(); else yardimGoster(30); });

  // ---- durum ----
  let aktif = false, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, vy = 0, havada = false, hiz = 0, comel = 0, comelAcik = false;
  let adimFaz = 0, adimSay = 0, nefes = 1, nefesTut = 0, yorgunluk = 0, salT = Math.random() * 10, tepmeP = 0, tepmeY = 0;
  let sarjor = 5, yedek = 30, surguBekle = 0, doldurBitis = 0, kule = null, nisanAcik = false, nisanBasili = false, atesIstek = false;
  // silahlar: elde olanın fişeği sarjor/yedek'te; öbürününki cephane'de bekler
  // fişekler kalıcı (av-torba.js): elde/fişeklikte olan + arabadaki kutular (stok, Av Bayii'nden alınır)
  const fk = fisekOku(), cephane = fk.el; let stok = fk.stok;
  const silahlar = { tufek: tufek, cifte: tufekKur({ mobil, tur: 'cifte' }) };
  ({ sarjor, yedek } = cephane.tufek);
  const fisekKaydet = () => { cephane[silah] = { sarjor, yedek }; fisekYaz({ stok, el: cephane }); };
  addEventListener('av-fisek', () => { stok = fisekOku().stok; });
  let silah = 'tufek', degisT = 0, degisHedef = null, atesBekle = 0, raporT = 0;
  let fareDx = 0, fareDy = 0, kilitli = false, isaretT = 0, sonGuncelle = 0, swayX = 0, swayY = 0, sonAtis = null, sonIz = null, zemin = 'cim', zeminT = 0;
  const torba = { tavsan: 0, geyik: 0, keklik: 0 }; // bu çıkışta vurulan
  let toplam = { tavsan: 0, geyik: 0, keklik: 0 }; try { toplam = { ...toplam, ...(JSON.parse(localStorage.getItem(KAYIT) ?? '{}') ?? {}) }; } catch {}
  const tuval = ctx.renderer.domElement;

  // ---- fare kilidi (bilgisayar) ----
  document.addEventListener('pointerlockchange', () => { kilitli = document.pointerLockElement === tuval; });
  document.addEventListener('mousemove', (e) => { if (aktif && kilitli) { fareDx += e.movementX || 0; fareDy += e.movementY || 0; } });
  tuval.addEventListener('mousedown', (e) => {
    if (!aktif || dokunmatik()) return;
    if (e.button === 0) { if (!kilitli) { try { const p = tuval.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} } else atesIstek = true; }
    else if (e.button === 2) nisanBasili = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 2) nisanBasili = false; });
  addEventListener('blur', () => { nisanBasili = false; });
  function pusulaGuncelle() {
    const l = [];
    for (const h of av.hayvanlar.liste) if (!h.olu) l.push({ x: h.x, z: h.z, ad: h.T.ad, koru: !!h.T.korunan });
    for (const k of av.kuslar.liste) if (!k.olu) l.push({ x: k.x, z: k.z, ad: k.T.ad, koru: false });
    for (const q of l) q.d = Math.hypot(q.x - x, q.z - z);
    const yakin = l.filter((q) => q.d < IPUCU_MENZIL).sort((a, b) => a.d - b.d).slice(0, 14);
    while (ipucuNk.length < yakin.length) { const n = document.createElement('i'); n.className = 'nk'; el.pusulaSerit.appendChild(n); ipucuNk.push(n); }
    const W = el.pusulaSerit.clientWidth || 300;
    for (let i = 0; i < ipucuNk.length; i++) {
      const n = ipucuNk[i], q = yakin[i];
      if (!q) { n.style.display = 'none'; continue; }
      let a = Math.atan2(q.x - x, q.z - z) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
      const f = -a / IPUCU_YARI, kenar = Math.abs(f) > 1, p = Math.max(-1, Math.min(1, f));
      n.style.display = 'block'; n.style.left = ((0.5 + p * 0.5) * W).toFixed(1) + 'px';
      n.className = 'nk' + (q.koru ? ' koru' : '') + (kenar ? ' kenar' : '');
    }
    let yazi = 'Yakında hayvan yok · dolaş, ayak izine bak';
    if (yakin.length) {
      const q = yakin.find((u) => !u.koru) || yakin[0];
      const a = Math.atan2(q.x - x, q.z - z) - yaw, i = ((Math.round(-a / (Math.PI / 4)) % 8) + 8) % 8;
      yazi = `${q.ad} · ${Math.round(q.d / 10) * 10} m ${YON_OK[i]}${q.koru ? ' · korunan' : ''}`;
    }
    if (el.pusulaYz.textContent !== yazi) el.pusulaYz.textContent = yazi;
  }
  // harita, menü ya da telefon açılınca (kip güncellenmez) kilit bırakılır
  setInterval(() => { if (aktif && kilitli && performance.now() - sonGuncelle > 160) document.exitPointerLock?.(); }, 100);

  // ---- dokunmatik düğmeler ----
  for (const b of el.dok.querySelectorAll('button')) {
    const ad = b.dataset.av;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {} ctx.ses?.baslat?.(); try { navigator.vibrate?.(8); } catch {}
      if (ad === 'ates') { atesIstek = true; b.classList.add('etkin'); setTimeout(() => b.classList.remove('etkin'), 120); }
      else if (ad === 'nisan') { nisanAcik = !nisanAcik; b.classList.toggle('etkin', nisanAcik); }
      else if (ad === 'doldur') doldur();
      else if (ad === 'comel') { comelAcik = !comelAcik; b.classList.toggle('etkin', comelAcik); }
      else if (ad === 'kos') { ctx.girdi.basili.kos = !ctx.girdi.basili.kos; b.classList.toggle('etkin', !!ctx.girdi.basili.kos); }
      else if (ad === 'silah') silahDegistir(silah === 'tufek' ? 'cifte' : 'tufek');
    });
  }

  // ---- mermi izleri ve isabet parçacıkları (av-iz.js): ağaçta delik, toprakta krater, karda delik, taşta yonga ----
  const izler = izSistemiKur(ctx.sahne, { mobil });

  // ---- yardımcılar ----
  const yuzey = (px, pz) => (ctx.zemin.yuzeyY ? ctx.zemin.yuzeyY(px, pz) : ctx.zemin.y(px, pz));
  const bakis = (v = new T3.Vector3()) => { const p = pitch + swayY + tepmeP, w = yaw + swayX + tepmeY; return v.set(Math.sin(w) * Math.cos(p), Math.sin(p), Math.cos(w) * Math.cos(p)); };
  const gozY = () => y + GOZ + (GOZ_COMEL - GOZ) * comel + (kule ? 0 : (Math.abs(Math.cos(adimFaz * Math.PI * 2)) - 0.6) * 0.05 * Math.min(1, hiz / 3) * (1 - tufek.nisan)); // her adımda baş hafif iner kalkar
  const isikDuzeyi = (c) => { const yk = c.o?.zaman?.yukseklik ?? 40; return 0.22 + 0.78 * Math.min(1, Math.max(0, (yk + 4) / 12)); };
  function hudYaz() {
    el.sarjor.textContent = sarjor; el.yedek.textContent = yedek;
    const S = SILAH[silah]; el.silahAd.textContent = S.ad; el.fisekAd.textContent = S.fisek;
    const t = torbaSayim(), p = [];
    for (const [k, ad] of [['geyik', 'geyik'], ['domuz', 'domuz'], ['tilki', 'tilki'], ['tavsan', 'tavşan'], ['keklik', 'keklik']]) if (t[k]) p.push(`${t[k]} ${ad}`);
    el.torba.innerHTML = p.length ? `Torba: ${p.join(' · ')} <b>~${tl(t.deger)}</b>` : 'Torba boş';
    const bN = el.dok.querySelector('.nisan'), bS = el.dok.querySelector('.silah');
    if (bN && bN.textContent !== S.nisan) bN.textContent = S.nisan;
    if (bS) bS.textContent = silah === 'tufek' ? 'ÇİFTE' : 'TÜFEK';
  }
  function doldur() {
    const KAP = SILAH[silah].kap;
    if (sarjor >= KAP || yedek <= 0 || tufek.mesgul || surguBekle > 0 || degisT > 0) { if (yedek <= 0 && sarjor < KAP) bildir('Yedek fişek kalmadı · arabadan al'); return; }
    const n = Math.min(KAP - sarjor, yedek);
    if (silah === 'cifte') { // kır, boşları at, fişekleri sür, kapat
      const sure = 0.95 + n * 0.38;
      tufek.doldur(sure); av.ses.kir();
      for (let k = 0; k < n; k++) av.ses.fisekCifte(0.48 + k * 0.38);
      av.ses.kapa(sure - 0.14);
      doldurBitis = performance.now() + sure * 1000; doldurAdet = n; return;
    }
    const sure = 0.9 + n * 0.32;
    tufek.doldur(sure); av.ses.surgu(true);
    for (let k = 0; k < n; k++) setTimeout(() => av.ses.fisek(), (0.45 + k * 0.32) * 1000);
    setTimeout(() => av.ses.surgu(false), (sure - 0.3) * 1000);
    doldurBitis = performance.now() + sure * 1000; doldurAdet = n;
  }
  // silah değiştir: eldeki indirilir (0,3 sn), öbürü kaldırılır (0,3 sn); fişekleri ayrı
  function silahDegistir(yeni) {
    if (yeni === silah || degisT > 0 || tufek.mesgul || surguBekle > 0 || doldurBitis) return;
    degisT = 0.6; degisHedef = yeni; av.ses.bos();
  }
  let doldurAdet = 0;
  function isaretGoster(olu) { el.isaret.classList.toggle('olu', !!olu); isaretT = 0.35; }
  // ışının dünyada ilk değdiği yer: en yakın engel (ağaç/kaya/kütük/devrik/direk), araç (traktör, araba: metal), arazi
  function dunyaIsabeti(o, d, MAX) {
    let eA = av.saha.engelKesisim(o.x, o.y, o.z, d.x, d.y, d.z, MAX);
    if (eA) eA = av.saha.kesinlestir(eA, o, d); // kaya/kütük/devrik: gerçek yüzey
    const eM = av.saha.aracKesisim(o.x, o.y, o.z, d.x, d.y, d.z, eA ? eA.t : MAX, ctx.d.araba?.grup);
    const tZ = av.saha.zeminKesisim(o.x, o.y, o.z, d.x, d.y, d.z, MAX);
    let isb = eM ?? eA; if (isb && isb === eA && eM && eM.t < eA.t) isb = eM;
    if (!isb || tZ < isb.t) isb = Number.isFinite(tZ) ? { t: tZ, tur: 'zemin', n: zeminNormali(o.x + d.x * tZ, o.z + d.z * tZ) } : null;
    return isb;
  }
  function ates() {
    if (tufek.mesgul || surguBekle > 0 || degisT > 0 || atesBekle > 0) return;
    if (sarjor <= 0) { av.ses.bos(); bildir(silah === 'cifte' ? 'Namlular boş · R ile doldur' : 'Şarjör boş · R ile doldur'); return; }
    if (silah === 'cifte') { atesCifte(); return; }
    sarjor--; hudYaz(); fisekKaydet();
    tufek.ates(); av.ses.atis();
    // ışın: göz → bakış (salınım dahil; geri tepme mermi çıktıktan sonra)
    const o = new T3.Vector3(x, gozY(), z), d = bakis(), MAX = 450;
    const n = tufek.nisan;
    tepmeP += 0.045 + (1 - n) * 0.03; tepmeY += (Math.random() - 0.5) * 0.02;
    surguBekle = 0.32;
    const isb = dunyaIsabeti(o, d, MAX);
    const engel = isb ? Math.min(isb.t, MAX) : MAX;
    let vur = av.hayvanlar.vur(o, d, engel);
    const vk = av.kuslar.vur(o, d, vur ? vur.t : engel);
    sonAtis = { engel: isb ? `${isb.tur} ${isb.t.toFixed(1)}` : null, hayvan: vk ? `keklik ${vk.t.toFixed(1)}` : vur ? `${vur.h.tur} ${vur.bolge} ${vur.t.toFixed(1)}` : null };
    if (vk) { // tüfekle keklik: düşer ama mermi parçalar
      av.kuslar.isabetSacma(vk.h, [{ lp: vk.lp, t: vk.t }], vk.t, 'tufek');
      isaretGoster(true); av.ses.isabet(vk.t, 'hayvan');
      const p = o.clone().addScaledVector(d, vk.t); izler.patla('tuy', p, d.clone().negate(), d, av.saha.zeminY(p.x, p.z));
      bildir(`Keklik düştü · ${Math.round(vk.t)} m · tüfek kuşu parçalar, keklik için çifte`);
      vur = null;
    }
    av.hayvanlar.silahSesi(x, z); av.kuslar.silahSesi(x, z);
    if (vur) {
      const sonuc = av.hayvanlar.isabet(vur, vur.t);
      av.ses.isabet(vur.t, 'hayvan');
      isaretGoster(sonuc === 'oldu');
      const ad = hayvanAdi(vur.h), b = BOLGE_KISA[vur.bolge] ?? '';
      if (vur.h.T.korunan) cezaKes(vur.h);
      else bildir(sonuc === 'oldu' ? `İsabet! ${ad} · ${b} · ${Math.round(vur.t)} m` : `${ad} ${b} vuruşuyla yaralandı, kaçıyor · kan izini takip et`);
      const p = o.clone().addScaledVector(d, vur.t); izler.patla('hayvan', p, d.clone().negate(), d);
    } else if (!vk && isb && isb.t < MAX) {
      // yüzey: ağaç (odun), taş, metal (araç), zemin (kışın kar, yoksa toprak; orman yolunda çakıl da toprak izi)
      const tur = isb.tur === 'zemin' ? (av.kis ? 'kar' : 'toprak') : isb.tur, p = o.clone().addScaledVector(d, isb.t), n = new T3.Vector3(...isb.n);
      if (n.dot(d) > 0) n.negate();
      izler.patla(tur, p, n, d, av.saha.zeminY(p.x, p.z) + 0.02);
      if (tur !== 'metal') izler.iz(tur, p, n);
      av.ses.isabet(isb.t, tur);
      sonIz = { tur, x: p.x, y: p.y, z: p.z, n: [n.x, n.y, n.z] };
    }
  }
  // çifte: saçma demeti (~160 tane; ilk namlu geniş, ikinci sık açılır). Her tane kuşa/hayvana ayrı ışın; değen
  // taneler hayvan başına toplanır (40 m'den sonra güç kaybeder, 60 m'de biter). Ağaç/tepe arkasındaki hayvana geçmez.
  function atesCifte() {
    const ilk = sarjor === 2; sarjor--; hudYaz(); fisekKaydet(); atesBekle = 0.16;
    tufek.ates(); av.ses.atisCifte();
    const o = new T3.Vector3(x, gozY(), z), d0 = bakis(), MAXS = 60, n = tufek.nisan;
    tepmeP += 0.07 + (1 - n) * 0.035; tepmeY += (Math.random() - 0.5) * 0.03;
    const sag = new T3.Vector3().crossVectors(d0, new T3.Vector3(0, 1, 0)).normalize(), ust = new T3.Vector3().crossVectors(sag, d0);
    const SIG = ilk ? 0.0118 : 0.0088, PEL = mobil ? 120 : 160, dd = new T3.Vector3();
    const vuruslar = new Map();
    const yakinda = av.kuslar.liste.some((k) => !k.olu && Math.hypot(k.x - x, k.z - z) < MAXS + 3) || av.hayvanlar.liste.some((h) => !h.olu && Math.hypot(h.x - x, h.z - z) < MAXS + 3);
    if (yakinda) for (let i = 0; i < PEL; i++) {
      const r = SIG * Math.sqrt(-2 * Math.log(1 - Math.random() * 0.999)), a = Math.random() * 6.283;
      dd.copy(d0).addScaledVector(sag, Math.cos(a) * r).addScaledVector(ust, Math.sin(a) * r).normalize();
      const vk = av.kuslar.vur(o, dd, MAXS), vh = av.hayvanlar.vur(o, dd, vk ? vk.t : MAXS), v = vh ?? vk;
      if (!v || (v.t > 40 && Math.random() < (v.t - 40) / 20)) continue;
      let e = vuruslar.get(v.h); if (!e) vuruslar.set(v.h, e = { h: v.h, kus: v === vk, taneler: [], t: v.t, d: dd.clone() });
      e.taneler.push({ lp: v.lp, t: v.t, govde: v.govde });
    }
    const dus = []; let yaraladi = 0, urktu = false;
    for (const e of vuruslar.values()) {
      const eA = av.saha.engelKesisim(o.x, o.y, o.z, e.d.x, e.d.y, e.d.z, e.t), tZ = av.saha.zeminKesisim(o.x, o.y, o.z, e.d.x, e.d.y, e.d.z, e.t);
      if ((eA && eA.t < e.t - 0.2) || tZ < e.t - 0.5) continue; // gövde ya da sırt arkasında
      const sonuc = e.kus ? av.kuslar.isabetSacma(e.h, e.taneler, e.t) : av.hayvanlar.isabetSacma(e.h, e.taneler, e.t);
      const p = o.clone().addScaledVector(e.d, e.t);
      if (sonuc === 'oldu') { dus.push(e); izler.patla(e.kus ? 'tuy' : 'hayvan', p, e.d.clone().negate(), e.d, av.saha.zeminY(p.x, p.z)); }
      else if (sonuc === 'kacti') { yaraladi++; if (e.kus) izler.patla('tuy', p, e.d.clone().negate(), e.d, av.saha.zeminY(p.x, p.z)); }
      else if (sonuc === 'urktu') urktu = e.h.T?.ad ?? true;
      if (!e.kus && e.h.T?.korunan) cezaKes(e.h);
    }
    sonAtis = { engel: null, hayvan: dus.map((e) => `${e.h.tur} ${e.taneler.length}`).join(',') || null, saçma: [...vuruslar.values()].map((e) => e.taneler.length) };
    av.hayvanlar.silahSesi(x, z); av.kuslar.silahSesi(x, z);
    if (dus.length) {
      isaretGoster(true); av.ses.isabet(dus[0].t, 'hayvan');
      const e = dus[0], ad = e.kus ? 'Keklik' : e.h.T.ad, n = e.h.vurus?.saçma || e.taneler.length;
      bildir(dus.length > 1 ? `${dus.length} av birden düştü! · ${Math.round(e.t)} m` : `${ad} düştü · ${n} saçma tanesi · ${Math.round(e.t)} m`);
    } else if (urktu && ![...vuruslar.values()].some((e) => e.h.T?.korunan)) bildir(`Saçma ${String(urktu).toLocaleLowerCase('tr-TR')} durdurmaz · büyük av için tüfek`);
    else if (yaraladi) { isaretGoster(false); bildir('Saçma değdi ama av kaçtı · biraz daha yaklaş'); }
    // saçma deseni: ortadaki ışının değdiği yüzeyde (ağaçta küçük, yerde geniş)
    if (!dus.length) {
      const isb = dunyaIsabeti(o, d0, MAXS);
      if (isb && isb.t < MAXS) {
        const tur = isb.tur === 'zemin' ? (av.kis ? 'kar' : 'toprak') : isb.tur, p = o.clone().addScaledVector(d0, isb.t), nn = new T3.Vector3(...isb.n);
        if (nn.dot(d0) > 0) nn.negate();
        if (tur !== 'metal') izler.iz('sacma', p, nn, Math.min(tur === 'agac' ? 0.42 : 1.6, Math.max(0.14, isb.t * SIG * 5)));
        if (tur === 'agac' || tur === 'metal' || tur === 'tas') av.ses.isabet(isb.t, tur);
        sonIz = { tur: 'sacma', x: p.x, y: p.y, z: p.z, n: [nn.x, nn.y, nn.z] };
      }
    }
  }
  // vuruş raporu kartı (avı alınca): yandan siluet, kırmızı noktalar, bölge, uzaklık, ağırlık, et, değer
  function raporGoster(k, sure = 9) {
    el.rapor.innerHTML = `<h4>${avAdi(k)}</h4><div class="alt">${kgYazi(k.kg)} · torbaya kondu</div><div class="ic"><canvas width="552" height="${k.tur === 'geyik' ? 300 : 260}"></canvas><div class="sat">${raporSatirlari(k)}</div></div><small>Kasabadaki Av Bayii'nde satılır · dokun: kapat</small>`;
    raporCiz(el.rapor.querySelector('canvas'), k);
    el.rapor.style.display = 'block'; raporT = sure;
  }
  el.rapor.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.rapor.style.display = 'none'; raporT = 0; });
  const hayvanAdi = (h) => h.T.ad + ((h.tur === 'geyik' || h.tur === 'domuz') && h.erkek ? ' (erkek)' : '');
  // korunan tür (ayı, kurt, dağ keçisi): vurana para cezası; bir hayvan için bir kez
  let cezaT = 0;
  function cezaKes(h) {
    if (h.cezalandi) return; h.cezalandi = true;
    const tl0 = h.T.korunan;
    if (ekonomi?.harca && !ekonomi.harca(tl0)) { const p = ekonomi.para?.() ?? 0; if (p > 0) ekonomi.harca(p); } // yetmezse ne varsa
    el.ceza.innerHTML = `<h4>Tutanak · korunan tür</h4><b>${h.T.ad}</b> vurdun. Bu tür av yasağı altında.<br>Para cezası: <b>${tl(tl0)}</b><small>Ayı, kurt ve dağ keçisi avlanamaz. Ateş etmeden önce dürbünden türüne bak · dokun: kapat</small>`;
    el.ceza.style.display = 'block'; cezaT = 9;
    bildir(`Korunan tür! ${h.T.ad} · ${tl(tl0)} ceza`);
    try { const k = JSON.parse(localStorage.getItem('agrida_av_ceza_v1') ?? '[]'); k.push({ tur: h.tur, tl: tl0, zaman: Date.now() }); localStorage.setItem('agrida_av_ceza_v1', JSON.stringify(k.slice(-50))); } catch {}
  }
  el.ceza.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.ceza.style.display = 'none'; cezaT = 0; });
  // yaralı domuz ya da ayı saldırdı: geri savrulma, sarsıntı, kırmızı kenar (can yok; korkutur)
  let darbeT = 0;
  av.kancalar.saldiri = (h) => {
    const a = Math.atan2(x - h.x, z - h.z), it = h.tur === 'ayi' ? 3.2 : 2.4;
    let nx = x + Math.sin(a) * it, nz = z + Math.cos(a) * it; [nx, nz] = av.saha.it(nx, nz, 0.32);
    if (!kule) { x = nx; z = nz; }
    tepmeP += 0.32; tepmeY += (Math.random() - 0.5) * 0.4; nisanAcik = false; darbeT = 0.9; comelAcik = false;
    av.ses.dusus(zemin); try { navigator.vibrate?.([60, 40, 120]); } catch {}
    bildir(h.tur === 'ayi' ? 'Yaralı ayı saldırdı! Uzaklaş' : 'Yaralı domuz saldırdı! Geri çekil, doldur');
  };
  // dürbünde/nişanda hedefin türü (korunan türler kırmızı uyarıyla)
  let tanimT = 0;
  function tanimGuncelle(dt, n) {
    tanimT -= dt; if (tanimT > 0) return; tanimT = 0.12;
    const esik = silah === 'tufek' ? 0.85 : 0.6;
    if (n < esik) { el.tanim.style.display = 'none'; return; }
    const o = new T3.Vector3(x, gozY(), z), d = bakis(), isb = dunyaIsabeti(o, d, 450), maxT = isb ? isb.t : 450;
    const vh = av.hayvanlar.vur(o, d, maxT), vk = av.kuslar.vur(o, d, vh ? vh.t : maxT);
    const v = vk ?? vh;
    if (!v) { el.tanim.style.display = 'none'; return; }
    const kor = !vk && v.h.T.korunan, yazi = vk ? `Keklik · ${Math.round(v.t)} m` : kor ? `${v.h.T.ad.toLocaleUpperCase('tr-TR')} · korunan tür, ateş etme!` : `${hayvanAdi(v.h)} · ${Math.round(v.t)} m`;
    if (el.tanim.textContent !== yazi) el.tanim.textContent = yazi;
    el.tanim.classList.toggle('korunan', !!kor); el.tanim.style.display = 'block';
  }
  function zeminNormali(px, pz) { const e = 0.6, Y = av.saha.zeminY; const gx = (Y(px + e, pz) - Y(px - e, pz)) / (2 * e), gz = (Y(px, pz + e) - Y(px, pz - e)) / (2 * e); const L = Math.hypot(gx, 1, gz); return [-gx / L, 1 / L, -gz / L]; }

  // ---- etkileşimler (F) ----
  const E = ctx.etkilesim;
  const enYakinAv = () => { // vurulmuş, alınmamış av (korunan türler toplanmaz)
    let h = null, ed = 3; for (const a of av.hayvanlar.liste) if (a.olu && a.dusme > 0.6 && !a.T.korunan) { const d = Math.hypot(a.x - x, a.z - z); if (d < ed) { ed = d; h = a; } }
    const k = av.kuslar.enYakinOlu(x, z, 3);
    if (!h) return k; if (!k) return h;
    return Math.hypot(k.x - x, k.z - z) < Math.hypot(h.x - x, h.z - z) ? k : h;
  };
  E.ekle({ id: 'av-topla', r: 2.6, yazi: 'F · Avı torbaya koy',
    x: () => enYakinAv()?.x ?? 1e9, z: () => enYakinAv()?.z ?? 1e9,
    kosul: (c) => c.kip.aktifAd === 'av' && !kule && !!enYakinAv(),
    eylem: () => {
      const h = enYakinAv(); if (!h) return;
      (h.tur === 'keklik' ? av.kuslar : av.hayvanlar).sil(h);
      const k = avKaydi(h); torbaEkle(k);
      torba[h.tur] = (torba[h.tur] ?? 0) + 1; toplam[h.tur] = (toplam[h.tur] ?? 0) + 1; try { localStorage.setItem(KAYIT, JSON.stringify(toplam)); } catch {}
      raporGoster(k);
      bildir(`${avAdi(k)} torbada · değeri ~${tl(k.fiyat)} · kasabadaki Av Bayii'nde sat`);
      av.ses.fisek();
      setTimeout(() => basarimAc('avci'), 3200);
      hudYaz();
    } });
  E.ekle({ id: 'av-kule-cik', r: 2.0, yazi: 'F · Kuleye çık',
    x: () => enYakinKule()?.merdiven.x ?? 1e9, z: () => enYakinKule()?.merdiven.z ?? 1e9,
    kosul: (c) => c.kip.aktifAd === 'av' && !kule,
    eylem: () => { const k = enYakinKule(); if (!k) return; kule = k; x = k.x; z = k.z; y = k.y + 3.6; vy = 0; havada = false; yaw = k.yon + Math.PI; pitch = -0.05; bildir('Pusu kulesi · yukarıdan hayvanlar seni zor fark eder'); } });
  E.ekle({ id: 'av-kule-in', r: 4, yazi: 'F · Kuleden in', x: () => x, z: () => z, kosul: (c) => c.kip.aktifAd === 'av' && !!kule,
    eylem: () => { const k = kule; kule = null; x = k.merdiven.x; z = k.merdiven.z; y = yuzey(x, z); yaw = k.yon; } });
  E.ekle({ id: 'av-arabaya-bin', r: 4.6, yazi: 'F · Arabaya bin', x: (c) => binisYeri(c.d.surus, x, z).x, z: (c) => binisYeri(c.d.surus, x, z).z,
    kosul: (c) => c.kip.aktifAd === 'av' && !kule,
    eylem: (c) => { c.ses.kapiSesi?.(false); c.kip.gec('arac'); } });
  const kuyruk = (c) => { const b = c.d.surus.oz?.burun ?? 0; return b > 3 ? b : 2.4; }; // bagajın yeri: otobüs ve kamyonda aracın arkası, yoksa "Arabaya bin" hep öne geçer
  E.ekle({ id: 'av-fisek-al', r: 2.2, yazi: 'F · Arabadan fişek al',
    x: (c) => c.d.surus.x - Math.sin(c.d.surus.yon) * kuyruk(c), z: (c) => c.d.surus.z - Math.cos(c.d.surus.yon) * kuyruk(c),
    kosul: (c) => c.kip.aktifAd === 'av' && !kule && (yedek < SILAH[silah].yedek || cephane[silah === 'tufek' ? 'cifte' : 'tufek'].yedek < SILAH[silah === 'tufek' ? 'cifte' : 'tufek'].yedek),
    eylem: () => { // arabadaki kutulardan fişekliği doldur (kutu yoksa Av Bayii'ne)
      cephane[silah] = { sarjor, yedek };
      let alinan = 0;
      for (const s of ['tufek', 'cifte']) { const n = Math.max(0, Math.min(SILAH[s].yedek - cephane[s].yedek, stok[s])); cephane[s].yedek += n; stok[s] -= n; alinan += n; }
      ({ sarjor, yedek } = cephane[silah]); fisekKaydet(); hudYaz();
      if (alinan) { av.ses.fisek(); bildir(`Fişeklik doldu · arabada ${stok.tufek} tüfek, ${stok.cifte} saçma fişeği kaldı`); }
      else bildir('Arabada fişek kalmadı · kasabadaki Av Bayii\'nden al');
    } });
  E.ekle({ id: 'av-tufek-al', r: 2.2, yazi: 'F · Tüfeği al (ava başla)',
    x: (c) => c.d.surus.x - Math.sin(c.d.surus.yon) * kuyruk(c), z: (c) => c.d.surus.z - Math.cos(c.d.surus.yon) * kuyruk(c),
    kosul: (c) => c.kip.aktifAd === 'yaya' && av.icerdeMi(c.d.surus.x, c.d.surus.z),
    eylem: (c) => { const k = c.kip.konum(); c.kip.gec('av', { x: k.x, z: k.z, yon: k.yon }); } });
  const enYakinKule = () => { let en = null, ed = 3; for (const k of av.kuleler) { const d = Math.hypot(k.merdiven.x - x, k.merdiven.z - z); if (d < ed) { ed = d; en = k; } } return en; };
  window.__avKip = { // deneme betikleri (araclar/av-dene.mjs)
    durum: () => ({ x, y, z, yaw, pitch, sarjor, yedek, silah, degisT, hazir: !tufek.mesgul && surguBekle <= 0 && degisT <= 0 && atesBekle <= 0, torba: { ...torba }, torbaListe: torbaOku(), nisan: tufek.nisan, kule: !!kule, comel, sonAtis, sonIz, zemin, rapor: el.rapor.style.display === 'block' }),
    silah(ad) { silahDegistir(ad); },
    keklikler: () => av.kuslar.liste.map((k) => ({ id: k.id, x: k.x, y: k.y, z: k.z, durum: k.durum, olu: k.olu })),
    konumla(nx, nz, nyaw = yaw, npitch = 0) { x = nx; z = nz; y = yuzey(x, z); yaw = nyaw; pitch = npitch; kule = null; },
    bak(nyaw, npitch = 0) { yaw = nyaw; pitch = npitch; },
    ates() { atesIstek = true; },
    atesHemen() { ates(); }, // deneme: o anki konumlarla (uçan kuş, yavaş karelerde)
    isin: () => { const d = bakis(); return { o: { x, y: gozY(), z }, d: { x: d.x, y: d.y, z: d.z }, swayX, swayY, tepmeP }; },
    nisan(a) { nisanAcik = !!a; },
    comel(a) { comelAcik = !!a; },
    araba: () => ({ x: ctx.d.surus.x, z: ctx.d.surus.z, yon: ctx.d.surus.yon, hiz: ctx.d.surus.hiz }),
    fisekAyarla(sj, yd) { sarjor = sj; yedek = yd; fisekKaydet(); hudYaz(); },
    doldurHemen() { for (const s of Object.keys(cephane)) cephane[s] = { sarjor: SILAH[s].kap, yedek: SILAH[s].yedek }; ({ sarjor, yedek } = cephane[silah]); fisekKaydet(); hudYaz(); },
    stok: () => ({ ...stok }),
    hayvanlar: () => av.hayvanlar.liste.filter((h) => !h.olu).map((h) => ({ id: h.id, tur: h.tur, x: h.x, z: h.z, durum: h.durum, erkek: h.erkek })),
  };

  return {
    ad: 'av',
    get tufek() { return tufek; }, torba, get silah() { return silah; },
    gir(c, veri) {
      aktif = true;
      x = veri?.x ?? av.baslangic.x; z = veri?.z ?? av.baslangic.z; yaw = veri?.yon ?? av.baslangic.yon; pitch = -0.04;
      y = yuzey(x, z); vy = 0; havada = false; hiz = 0; comel = 0; comelAcik = false; kule = null; nefes = 1; yorgunluk = 0;
      tepmeP = tepmeY = 0; nisanAcik = false; nisanBasili = false; atesIstek = false; fareDx = fareDy = 0;
      stok = fisekOku().stok;
      if (yedek <= 0 && sarjor <= 0) setTimeout(() => bildir('Fişeğin bitti · arabanın arkasından fişek al'), 2500);
      document.documentElement.classList.add('av-kip');
      for (const b of el.dok.querySelectorAll('button')) b.classList.remove('etkin');
      hudYaz(); av.ses.hazirla(); av.lodYenile();
      av.ses.adimHazirla?.(av.kis ? ['kar'] : ['cim', 'yaprak', 'cakil', av.mevsim === 'sonbahar' ? 'kuru' : 'camur']); // ilk adımda takılmasın
      if (dokunmatik() || ilkGiris) yardimGoster(dokunmatik() ? 16 : 12);
      ilkGiris = false;
      { // günün saatine göre ipucu (hayvan etkinliği)
        const sa = c.o?.zaman?.saat ?? 13;
        const ip = sa < 5 || sa > 20.5 ? 'Gece · domuz ve kurt dolaşır, ötekiler yatakta; görmek zor' : sa < 10 ? 'Sabah · hayvanlar çayırlarda otluyor, keklikler ötüyor'
          : sa < 15.5 ? 'Öğle · hayvanlar sık koruda yatıyor: yavaş ve sessiz yürü' : 'Akşamüstü · hayvanlar ormandan çayırlara iniyor';
        setTimeout(() => { if (aktif) bildir(ip); }, 5000);
      }
      c.ustCiz = () => tufek.ciz(c.renderer, c.kamera, c.o);
      c.hud.ipucuAyarla(
        '<kbd>Tık</kbd> nişan/ateş · <kbd>Sağ tık</kbd>/<kbd>V</kbd> nişan · <kbd>R</kbd> doldur · <kbd>Q</kbd> tüfek/çifte · <kbd>C</kbd> çömel<br>' +
        '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> yürü · <kbd>Shift</kbd> koş (nişanda nefes tut) · <kbd>F</kbd> etkileşim · <kbd>B</kbd> yön ipucu · <kbd>H</kbd> harita · <kbd>Esc</kbd> fareyi bırak',
      );
      if (c.yaya?.karakter?.grup) c.yaya.karakter.grup.visible = false;
      el.pusula.style.display = 'block'; ipucuAyarla(ipucuAcik);
    },
    cik(c) {
      aktif = false; kule = null; el.pusula.style.display = 'none';
      document.documentElement.classList.remove('av-kip');
      if (document.pointerLockElement === tuval) document.exitPointerLock?.();
      c.ustCiz = null; c.girdi.basili.kos = false;
      if (Math.abs(c.kamera.fov - 60) > 0.01) { c.kamera.fov = 60; c.kamera.updateProjectionMatrix(); }
      el.iz.style.display = 'none'; yardimKapat(); el.rapor.style.display = 'none'; raporT = 0;
    },
    guncelle(c, dt) {
      sonGuncelle = performance.now();
      const g = c.girdi, dok = dokunmatik();
      el.kilit.style.display = !dok && !kilitli ? 'block' : 'none';
      // bakış: fare kilidi ya da sürükleme (dokunmatikte sağ yarı); dürbünde hassasiyet görüş açısıyla azalır
      const has = (c.kamera.fov / FOV) * (dok ? 0.0052 : 0.0022);
      let ddx = fareDx, ddy = fareDy; fareDx = fareDy = 0;
      if (g.fare.surukle && (dok || !kilitli)) { ddx += g.fare.dx * (dok ? 1 : 1.6); ddy += g.fare.dy * (dok ? 1 : 1.6); }
      yaw -= ddx * has; pitch = Math.max(-1.35, Math.min(1.35, pitch - ddy * has));
      // tuşlar
      if (g.tusuAldi('KeyC')) { comelAcik = !comelAcik; el.dok.querySelector('.comel')?.classList.toggle('etkin', comelAcik); }
      if (g.tusuAldi('KeyV')) nisanAcik = !nisanAcik;
      if (g.tusuAldi('KeyB')) { ipucuAyarla(!ipucuAcik); bildir(ipucuAcik ? 'Yön ipucu açık · kırmızı nokta: hayvan' : 'Yön ipucu kapalı'); }
      if (g.tusuAldi('KeyR')) doldur();
      if (g.tusuAldi('KeyQ')) silahDegistir(silah === 'tufek' ? 'cifte' : 'tufek');
      if (g.tusuAldi('Digit1')) silahDegistir('tufek');
      if (g.tusuAldi('Digit2')) silahDegistir('cifte');
      // silah değişimi: yarıda el değişir (fişekler silahıyla saklanır)
      let indir = 0;
      if (degisT > 0) {
        const once = degisT; degisT = Math.max(0, degisT - dt);
        if (once > 0.3 && degisT <= 0.3) {
          cephane[silah] = { sarjor, yedek }; silah = degisHedef; ({ sarjor, yedek } = cephane[silah]); fisekKaydet();
          tufek = silahlar[silah]; nisanAcik = false; el.dok.querySelector('.nisan')?.classList.remove('etkin'); hudYaz();
          av.ses.fisek(); bildir(silah === 'cifte' ? 'Çifte · saçma: keklik ve tavşan (yakından, 40 m içinde)' : 'Tüfek · dürbünlü: geyik ve tavşan');
        }
        indir = degisT > 0.3 ? (0.6 - degisT) / 0.3 : degisT / 0.3;
      }
      if (atesBekle > 0) atesBekle -= dt;
      if (doldurBitis && performance.now() >= doldurBitis) { doldurBitis = 0; const n = Math.min(doldurAdet, yedek, SILAH[silah].kap - sarjor); sarjor += n; yedek -= n; hudYaz(); fisekKaydet(); }
      const kosuyor = !!g.basili.kos && !comelAcik && !kule && nefes > 0.05 && (g.basili.gaz || g.basili.sol || g.basili.sag || g.basili.fren) && tufek.nisan < 0.3;
      const nisanHedef = (nisanBasili || nisanAcik) && !kosuyor;
      comel += ((comelAcik ? 1 : 0) - comel) * Math.min(1, dt * 7);
      // yürüyüş
      const ileri = (g.basili.gaz ? 1 : 0) - (g.basili.fren ? 1 : 0), yan = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      let mx = 0, mz = 0;
      if (!kule && (ileri || yan)) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx;
        mx = fx * ileri + lx * yan; mz = fz * ileri + lz * yan; const L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L;
        const y0 = yuzey(x, z), y1 = yuzey(x + mx * 0.7, z + mz * 0.7), egim = (y1 - y0) / 0.7;
        let taban = kosuyor ? 5.4 : comelAcik ? 1.25 : 2.5;
        if (nisanHedef) taban = Math.min(taban, silah === 'cifte' ? 1.6 : 1.1);
        if (av.kis) taban *= 0.88; // karda ağır
        if (egim > 1.2) taban = 0; else if (egim > 0.25) taban *= Math.max(0.3, 1 - (egim - 0.25) * 0.8);
        hiz += (taban - hiz) * Math.min(1, dt * 10);
      } else { hiz *= Math.exp(-12 * dt); if (hiz < 0.03) hiz = 0; }
      if (hiz > 0.01 && !kule) {
        const yl = c.d.dizin, nx = x + mx * hiz * dt, nz = z + mz * hiz * dt;
        const bina = (px, pz) => yl.icinde(px, pz) || yl.icinde(px + 0.35, pz) || yl.icinde(px - 0.35, pz) || yl.icinde(px, pz + 0.35) || yl.icinde(px, pz - 0.35);
        if (!bina(nx, nz)) { x = nx; z = nz; } else if (!bina(nx, z)) x = nx; else if (!bina(x, nz)) z = nz;
        [x, z] = av.saha.it(x, z, 0.32);
        const it = aracEngelCoz(x, y, z, 0.32, c.d.araba?.grup ?? null);
        if (it.carpti && !c.d.dizin.icinde(it.x, it.z)) { x = it.x; z = it.z; }
        // adım sesi (karda kıtır kıtır)
        const adimBoy = kosuyor ? 1.55 : comelAcik ? 0.62 : 0.92; // m; evre 1 = iki adım
        const once = adimFaz; adimFaz = (adimFaz + dt * hiz / (2 * adimBoy)) % 1;
        if ((once < 0.5 && adimFaz >= 0.5) || adimFaz < once) { adimSay++; zemin = av.saha.zeminSesi(x, z); av.ses.adim(zemin, { kosuyor, comel: comelAcik }); av.ayakIzi?.adim(x, z, Math.atan2(mx, mz), adimSay % 2 === 0, zemin); }
      }
      // zıplama ve zemin
      if (!kule) {
        const zy = yuzey(x, z);
        if (!havada && !comelAcik && g.tusuAldi('Space')) { vy = 4.6; havada = true; }
        if (havada) { vy -= 15 * dt; y += vy * dt; if (y <= zy) { y = zy; vy = 0; havada = false; const zt = av.saha.zeminSesi(x, z); av.ses.dusus(zt); av.ayakIzi?.adim(x, z, yaw, true, zt); av.ayakIzi?.adim(x, z, yaw, false, zt); } }
        else y += (zy - y) * Math.min(1, dt * 16);
      }
      // nefes: koşunca tükenir; dürbünde Shift ile tutulur (salınım durur), tutunca da azalır
      const tutuyor = nisanHedef && !!g.basili.kos && nefes > 0.02;
      if (kosuyor) { nefes = Math.max(0, nefes - dt * 0.12); yorgunluk = Math.min(1, yorgunluk + dt * 0.35); }
      else if (tutuyor) { nefes = Math.max(0, nefes - dt * 0.2); }
      else { nefes = Math.min(1, nefes + dt * 0.18); yorgunluk = Math.max(0, yorgunluk - dt * 0.12); }
      nefesTut += ((tutuyor ? 1 : 0) - nefesTut) * Math.min(1, dt * 6);
      el.nefes.style.display = nefes < 0.98 ? 'block' : 'none'; el.nefesI.style.width = `${Math.round(nefes * 100)}%`;
      // salınım (dürbünde belirgin; çömelince, kulede ve nefes tutunca azalır; yorgunken artar)
      salT += dt;
      const n = tufek.nisan, salGuc = (0.0022 + yorgunluk * 0.006) * (1 - 0.55 * comel) * (kule ? 0.5 : 1) * (1 - 0.85 * nefesTut) * (0.25 + 0.75 * n);
      swayX = (Math.sin(salT * 0.9) * 0.7 + Math.sin(salT * 2.1 + 1.3) * 0.3) * salGuc;
      swayY = (Math.sin(salT * 1.3 + 0.4) * 0.6 + Math.sin(salT * 2.9) * 0.25) * salGuc * 0.8 + (hiz > 0.1 && n < 0.5 ? 0 : 0);
      tepmeP *= Math.exp(-dt * 7); tepmeY *= Math.exp(-dt * 7);
      // ateş
      if (surguBekle > 0) { surguBekle -= dt; if (surguBekle <= 0) { tufek.surguCek(); av.ses.surgu(true); setTimeout(() => { av.ses.kovan(); av.ses.surgu(false); }, 380); } }
      if (atesIstek) { atesIstek = false; ates(); }
      tufek.guncelle(dt, { nisanHedef: nisanHedef && degisT <= 0, hiz: kule ? 0 : hiz, adimFaz, comel, kosuyor, indir });
      // görüş açısı ve dürbün katmanı (çiftede dürbün yok: nişan şeridinden bakılır, az yakınlaşır)
      const hedefFov = (silah === 'cifte' ? FOV + (FOV_CIFTE - FOV) * smo(0.2, 1, n) : FOV + (FOV_DURBUN - FOV) * smo(0.6, 0.97, n)) + (kosuyor ? 4 : 0);
      if (Math.abs(c.kamera.fov - hedefFov) > 0.02) { c.kamera.fov += (hedefFov - c.kamera.fov) * Math.min(1, dt * 14); c.kamera.updateProjectionMatrix(); }
      el.durbun.style.opacity = n > 0.9 && silah === 'tufek' ? '1' : '0';
      if (raporT > 0) { raporT -= dt; if (raporT <= 0) el.rapor.style.display = 'none'; }
      if (cezaT > 0) { cezaT -= dt; if (cezaT <= 0) el.ceza.style.display = 'none'; }
      if (darbeT > 0) { darbeT = Math.max(0, darbeT - dt); el.darbe.style.opacity = String(darbeT / 0.9); swayX += (Math.random() - 0.5) * 0.03 * darbeT; }
      tanimGuncelle(dt, n);
      el.nisangah.style.opacity = n > 0.15 || kosuyor ? '0' : '1';
      if (yardimT > 0) { yardimT -= dt; if (yardimT <= 0) yardimKapat(); }
      if (isaretT > 0) { isaretT -= dt; el.isaret.style.opacity = String(Math.max(0, Math.min(1, isaretT / 0.2))); }
      izler.guncelle(dt, c.kamera, c.renderer, isikDuzeyi(c));
      // vurulan av: yön ve uzaklık ipucu (en yakın toplanmamış av, 250 m içinde)
      let en = null, ed = 250;
      for (const h of av.hayvanlar.liste) if (((h.olu && !h.T.korunan) || h.durum === 'yarali' || h.durum === 'saldir') && h.vurus) { const d = Math.hypot(h.x - x, h.z - z); if (d < ed) { ed = d; en = h; } }
      for (const k of av.kuslar.liste) if (k.olu) { const d = Math.hypot(k.x - x, k.z - z); if (d < ed) { ed = d; en = k; } }
      if (en && ed > 3) {
        // vurulup yerinde düşen avın yeri gösterilir; yaralanıp kaçanınki gösterilmez (kan izini takip et), 40 m'ye gelince gösterilir
        const a = Math.atan2(en.x - x, en.z - z) - yaw, i = ((Math.round(-a / (Math.PI / 4)) % 8) + 8) % 8, ad = en.T.ad.toLocaleLowerCase('tr-TR');
        const yazi = !en.olu ? `Yaralı ${ad} kaçtı · kan izini takip et` : en.yarali && ed > 40 ? `Vurulan ${ad} kaçarken düştü · kan izini takip et` : `Vurulan ${ad} · ${Math.round(ed)} m ${YON_OK[i]}`;
        if (el.iz.textContent !== yazi) el.iz.textContent = yazi; el.iz.style.display = 'block';
      } else el.iz.style.display = 'none';
      if (ipucuAcik) pusulaGuncelle();
      // hayvanların algısı için oyuncu durumu
      const hareketli = hiz > 0.25;
      av.oyuncuYaz({
        x, z, comel: comel > 0.5,
        gurultu: kule ? 4 : (kosuyor ? 70 : hareketli ? (comelAcik ? 12 : 28) * (av.kis ? 1.15 : 1) : 5),
        siluet: kule ? 30 : comel > 0.5 ? 48 : 95, hareketli: hareketli || (tufek.nisan > 0.1 && !kule && comel < 0.5 && Math.random() < 0.02),
      });
    },
    kamera(c) {
      const k = c.kamera, d = bakis();
      k.position.set(x, gozY(), z);
      k.lookAt(x + d.x, k.position.y + d.y, z + d.z);
    },
    konum() { return { x, y, z, yon: yaw, hiz, vites: 'Av', rpm: 0 }; },
  };
}
