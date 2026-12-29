// "Berfin: B Yüzü" yol hikâyesinin ekranı: sürerken altyazı, iki seçenek, bölüm adı, kaset kartı, kısa yönerge. Oyun kuralı yok, akış berfin.js'te.
//   const ekran = ekranKur(ctx, { mobil });  ekran.guncelle(dt) her karede (süreler yalnız bununla yürür; oyun durunca bekler)
//   soyle({ ad, renk, yazi, sn, kim })  → Promise<true | false>  süre dolunca true; yerine yenisi gelir ya da kapat() çağrılırsa false. kim 'baba'/'cocuk': kasetten gelen ses
//   sec(yazilar, sn = 9)                → Promise<index>         1 / 2 tuşu ya da dokunma; süre dolunca ve kapat() ile 0
//   bolum(ust, ad, sn = 3)              → Promise                "A YÜZÜ" / "Saray yolu"
//   kaset({ yuz, ad, sn, sure } | null)                          her karede çağrılabilir (yalnız değişen yazılır); sn yerinde sayarsa makaralar durur
//   ekran.kasetDokun = () => …                                   karta dokununca (yoksa kart dokunuşu geçirir)
//   ipucu(yazi | null) · kapat() hepsini kaldırır, bekleyen sözleri çözer · gorunen: ekranda ne var (yoksa null)
// Yer: altyazı alt ortada, "F" yazısının üstünde; telefonda direksiyon ile sağdaki düğmelerin arasında (her sözde ölçülür). Seçenekler bilgisayarda altyazının
// altında yan yana, telefonda sağ başparmağın üstünde alt alta. Kaset bilgisayarda hız kadranının üstünde; telefonda ve yönerge her yerde #ustOrta sırasında
// (surus-ekran.js), bildirimle üst üste binmez. Menü, harita, garaj, telefon paneli, konuşma ve fotoğrafta gizlenir; süre de bekler.
// Deneme: node araclar/berfin-ekran-dene.mjs · görünüş: araclar/berfin-ekran-onizleme.html
const KONTUR = '0 0 2px #000, 0 1px 3px #000, 0 0 9px rgba(0,0,0,.55)';
const GOBEK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 20 20'%3E%3Ccircle r='8' fill='%2317181b' stroke='%23f2ede2' stroke-width='3'/%3E%3Cg fill='%23f2ede2'%3E${[0, 60, 120, 180, 240, 300].map((a) => `%3Crect x='-1' y='-6.4' width='2' height='3.4' transform='rotate(${a})'/%3E`).join('')}%3C/g%3E%3C/svg%3E")`; // makara göbeği: altı dişli beyaz halka
const GIZLI = ['html.menu-acik', 'html.konusma-acik', 'html.ekran-ortulu', 'html.foto-mod', 'html.foto', '#telefon[style*="flex"] ~'];
const STIL = `
#bfKat{position:fixed;inset:0;z-index:8;pointer-events:none;color:#fff;-webkit-user-select:none;user-select:none}
${GIZLI.flatMap((g) => ['#bfKat', '#bfKasetKap', '#bfIpucu'].map((e) => `${g} ${e}`)).join(',')},#telefon[style*="flex"] ~ #ustOrta #bfKasetKap,#telefon[style*="flex"] ~ #ustOrta #bfIpucu{display:none!important}
html.bf-bolum #yerGiris{opacity:0!important}

/* altyazı: konusma.js'in Sinema teması (kutusuz, beyaz, ince koyu kontur; ad küçük ve harf aralıklı) */
#bfSoz{position:absolute;left:50%;bottom:80px;width:min(760px,86vw);display:grid;transition:transform .28s ease;font-family:"Segoe UI",Roboto,"Noto Sans",system-ui,sans-serif;text-align:center}
#bfSoz>div{grid-area:1/1;align-self:end;opacity:0;transform:translateY(5px);transition:opacity .28s ease,transform .28s ease}
#bfSoz>div.gor{opacity:1;transform:none}
#bfSoz .bfAd{display:flex;align-items:center;justify-content:center;gap:7px;margin-bottom:3px;padding-left:.28em;font-size:13px;line-height:1.35;font-weight:700;letter-spacing:.26em;color:var(--renk);text-shadow:0 0 1.5px #000,0 0 2px #000,0 1px 4px rgba(0,0,0,.8)}
#bfSoz .bfAd:empty{display:none}
#bfSoz svg{flex:none;width:19px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;filter:drop-shadow(0 0 1.5px #000)}
#bfSoz .bfYazi{font-size:clamp(17px,1.62vw,23px);line-height:1.32;font-weight:700;text-wrap:balance;overflow-wrap:anywhere;text-shadow:${KONTUR}}
html.dok-acik #bfSoz .bfAd{font-size:11px;margin-bottom:1px}
html.dok-acik #bfSoz .bfYazi{font-size:clamp(15px,1.95vw,18px);line-height:1.26}

/* seçenekler */
#bfSec{position:absolute;left:50%;bottom:78px;transform:translateX(-50%);display:grid;grid-template-columns:repeat(var(--say),minmax(0,max-content));justify-content:center;gap:10px 12px;width:min(760px,86vw);font-family:var(--yazi);opacity:0;transition:opacity .22s ease}
#bfSec.gor{opacity:1}
#bfSec:not(.gor) button{pointer-events:none}
#bfSec button{display:flex;align-items:center;gap:10px;min-height:44px;max-width:360px;margin:0;padding:6px 16px 6px 12px;border:0;border-bottom:2px solid rgba(255,255,255,.28);border-radius:4px;background:rgba(10,11,14,.66);color:var(--fg);font:600 16.5px/1.22 var(--yazi);text-align:left;cursor:pointer;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;transition:border-color .12s,background-color .12s}
#bfSec button:hover,#bfSec button.secildi{border-color:var(--alt);background:rgba(10,11,14,.86)}
#bfSec button.secildi{color:var(--alt)}
#bfSec kbd{flex:none;margin:0;padding:1px 6px;font-size:13px}
#bfSec .bfSure{grid-column:1/-1;height:2px;background:rgba(0,0,0,.35);overflow:hidden}
#bfSec .bfSure i{display:block;height:100%;background:var(--fg);transform-origin:50% 50%;transition:transform .2s linear}
html.dok-acik #bfSec{grid-template-columns:minmax(0,1fr);gap:6px;width:206px;transform:none}
html.dok-acik #bfSec button{min-height:46px;max-width:none;padding:4px 14px;border-radius:12px;border:1px solid var(--cizgi);background:rgba(14,16,20,.74);font-size:14.5px;line-height:1.18}
html.dok-acik #bfSec .bfSure{margin:-3px 14px 0;opacity:.8}

/* bölüm adı */
#bfBolum{position:absolute;left:50%;top:23%;transform:translate(-50%,-6px);max-width:min(860px,80vw);padding:26px 84px 30px;text-align:center;opacity:0;transition:opacity .8s ease,transform .8s ease;background:radial-gradient(closest-side,rgba(0,0,0,.46),rgba(0,0,0,.2) 62%,transparent);text-shadow:0 1px 10px rgba(0,0,0,.7),0 0 2px rgba(0,0,0,.6)}
#bfBolum.gor{opacity:1;transform:translate(-50%,0)}
#bfBolum small{display:flex;align-items:center;justify-content:center;gap:14px;font:600 clamp(12px,1.05vw,15px)/1.4 var(--yazi);letter-spacing:.34em;text-transform:uppercase;color:var(--alt);white-space:nowrap}
#bfBolum small:empty{display:none}
#bfBolum small::before,#bfBolum small::after{content:"";flex:none;width:clamp(18px,3vw,44px);height:1px;background:currentColor;opacity:.6}
#bfBolum small::before{margin-right:-.1em}#bfBolum small::after{margin-left:-.34em}
#bfBolum b{display:block;margin-top:4px;font:700 clamp(32px,4.3vw,60px)/1.06 var(--yaziDar);letter-spacing:.02em;text-wrap:balance}
html.dok-acik #bfBolum{top:calc(72px + env(safe-area-inset-top,0px));padding:20px 40px 22px;max-width:46vw}

/* yönerge: üst orta sırada tek satır */
#bfIpucu{pointer-events:none;opacity:0;transition:opacity .3s ease;font-family:var(--yazi);text-align:center}
#bfIpucu.gor{opacity:1}
#bfIpucu span{display:inline-block;padding:4px 34px 5px;background:linear-gradient(90deg,transparent,var(--bg) 22%,var(--bg) 78%,transparent);color:#fff;font-size:16px;line-height:1.3;font-weight:600;letter-spacing:.01em;text-shadow:var(--golge);text-wrap:balance}
#bfKat>#bfIpucu{position:absolute;left:0;right:0;top:calc(64px + env(safe-area-inset-top,0px))}
html.dok-acik #bfIpucu span{padding:2px 24px 3px;font-size:13.5px;line-height:1.2}

/* kaset */
#bfKasetKap{opacity:0;transition:opacity .35s ease}
#bfKasetKap.gor{opacity:1}
#bfKat>#bfKasetKap{position:absolute;right:14px;bottom:112px}
#bfKaset{position:relative;display:block;width:158px;height:100px;margin:0;padding:0;border:0;border-radius:7px;background:radial-gradient(circle at 7px 7px,#5b5d63 1.6px,transparent 2.2px),radial-gradient(circle at calc(100% - 7px) 7px,#5b5d63 1.6px,transparent 2.2px),radial-gradient(circle at 7px calc(100% - 7px),#5b5d63 1.6px,transparent 2.2px),radial-gradient(circle at calc(100% - 7px) calc(100% - 7px),#5b5d63 1.6px,transparent 2.2px),linear-gradient(#33353a,#1b1c1f);box-shadow:0 5px 16px rgba(0,0,0,.42),inset 0 0 0 1px rgba(255,255,255,.12);color:#2b2620;text-align:left;pointer-events:none;-webkit-tap-highlight-color:transparent}
#bfKaset::before{content:"";position:absolute;left:33px;right:33px;bottom:0;height:15px;background:rgba(255,255,255,.09);clip-path:polygon(7% 0,93% 0,100% 100%,0 100%)}
#bfKaset.dokunur{pointer-events:auto;cursor:pointer;touch-action:none}
#bfKaset.dokunur:hover{box-shadow:0 5px 16px rgba(0,0,0,.42),inset 0 0 0 1.5px var(--alt)}
#bfKaset .bfEtiket{position:absolute;left:11px;right:11px;top:10px;height:66px;border-radius:4px;background:linear-gradient(transparent 25px,rgba(60,50,40,.28) 25px,rgba(60,50,40,.28) 26px,transparent 26px),linear-gradient(#f1e8d5 0 56px,#c2653f 56px 60px,#e2a14a 60px 63px,#f1e8d5 63px)}
#bfKaset .bfYuz{position:absolute;left:7px;top:5px;font:700 17px/1.1 var(--yaziDar);color:#a8431f}
#bfKaset .bfKAd{position:absolute;left:25px;right:6px;top:4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:italic 500 16px/20px "Segoe Print","Bradley Hand","Dancing Script","Comic Sans MS",cursive;color:#27346b}
#bfKaset .bfKAd.uzun{font-size:13px}
#bfKaset .bfPencere{position:absolute;left:36px;top:39px;width:86px;height:24px;border-radius:12px;overflow:hidden;background:#24252a;box-shadow:inset 0 1px 3px rgba(0,0,0,.6)}
#bfKaset .bfMakara{position:absolute;top:2px;width:20px;height:20px}
#bfKaset .bfMakara.sol{left:4px}#bfKaset .bfMakara.sag{right:4px}
#bfKaset .bfMakara::before{content:"";position:absolute;inset:-10px;border-radius:50%;background:#5b4030;transform:scale(var(--sarim,.8));transition:transform .6s linear}
#bfKaset .bfMakara i{position:absolute;inset:2.5px;background:${GOBEK} center/contain no-repeat;animation:bfDon 2.6s linear infinite}
#bfKaset.duruk .bfMakara i{animation-play-state:paused}
@keyframes bfDon{to{transform:rotate(-360deg)}}
#bfKaset .bfIlerle{position:absolute;left:11px;right:11px;top:80px;height:2px;background:rgba(255,255,255,.2);overflow:hidden}
#bfKaset .bfIlerle i{display:block;height:100%;background:var(--alt);transform:scaleX(0);transform-origin:0 50%;transition:transform .6s linear}
#bfKaset.cevir{animation:bfCevir .76s ease-in-out}
@keyframes bfCevir{50%{transform:scaleX(.04)}}
/* telefon: ince şerit (makaralar solda, etiket sağda), üst ortadaki sırada */
html.dok-acik #bfKat>#bfKasetKap{right:auto;bottom:auto;left:calc(12px + env(safe-area-inset-left,0px));top:calc(140px + env(safe-area-inset-top,0px))}
html.dok-acik #bfKasetKap{pointer-events:none}
html.dok-acik #bfKaset{width:196px;max-width:100%;height:36px;border-radius:6px;background:linear-gradient(#33353a,#1b1c1f);box-shadow:0 2px 8px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.12)}
html.dok-acik #bfKaset::before{display:none}
html.dok-acik #bfKaset::after{content:"";position:absolute;inset:-4px -4px -6px}
html.dok-acik #bfKaset .bfPencere{left:6px;top:6px;width:56px;height:20px}
html.dok-acik #bfKaset .bfMakara{top:1px;width:18px;height:18px}
html.dok-acik #bfKaset .bfEtiket{left:68px;right:6px;top:5px;height:22px;border-radius:3px;background:#f1e8d5}
html.dok-acik #bfKaset .bfYuz{left:6px;top:3px;font-size:15px}
html.dok-acik #bfKaset .bfKAd{left:21px;top:1px;font-size:13.5px}
html.dok-acik #bfKaset .bfKAd.uzun{font-size:11.5px}
html.dok-acik #bfKaset .bfIlerle{left:6px;right:6px;top:31px}

@media (prefers-reduced-motion:reduce){
  #bfSoz,#bfSoz>div,#bfBolum,#bfSec .bfSure i,#bfKaset .bfIlerle i,#bfKaset .bfMakara::before{transition-property:opacity}
  #bfSoz>div,#bfBolum{transition-duration:.12s}#bfSoz>div{transform:none}#bfBolum{transform:translate(-50%,0)}
  #bfKaset .bfMakara i,#bfKaset.cevir{animation:none}
}
`;
const KASET_SIMGE = '<svg viewBox="0 0 24 16" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.4"/><circle cx="8" cy="7.4" r="2.2"/><circle cx="16" cy="7.4" r="2.2"/><path d="M6.5 15l1.4-2.8h8.2l1.4 2.8"/></svg>';
const SOLMA = 0.32, OYALAN = 0.4, SEC_SN = 9, SEC_ERKEN = 0.25; // sn: sönme · son sözün ekranda kaldığı pay (yenisi gelirse çapraz geçer) · seçenek süresi · yanlış dokunma payı

// okuma süresi: harf başına 0,055 sn + yoldan göz çekme payı, en az 2,2 sn
export const okumaSuresi = (yazi) => Math.max(2.2, 0.7 + Array.from(String(yazi ?? '')).length * 0.055);

// Telefonda yer: parmakla kullanılan parçalara ({ l, t, r, b }) binmeyen en alttaki boşluk → { alt, orta, en } (px) ya da null. Saf; node'da denenir.
//   boy: kutunun boyu · alt: en az alttan pay · enler: istenen enler, büyükten küçüğe · x: ortasının durmasını istediğimiz yer · enCok · ust: bundan yukarı çıkmaz (y)
//   kayma: x'ten en çok bu kadar yana · yakin: en alttaki değil x'e en yakın boşluk
export function bosYer({ W, H, boy, alt = 10, enler, x = W / 2, enCok = enler[0], ust = H * 0.3, pay = 6, kayma = Infinity, yakin = false }, engeller) {
  const adaylar = [alt, ...engeller.map((e) => Math.ceil(H - e.t + pay))].filter((b) => b >= alt && H - b - boy >= ust).sort((a, b) => a - b);
  for (const az of enler) {
    let secilen = null;
    for (const b of adaylar) {
      const sira = engeller.filter((e) => e.t < H - b + pay && e.b > H - b - boy - pay).sort((p, q) => p.l - q.l); let sol = 0, iyi = null;
      for (const e of [...sira, { l: W, r: W }]) { // iki engel arasındaki boşluklar
        const l = sol + pay, r = e.l - pay; sol = Math.max(sol, e.r); if (r - l < az) continue;
        const en = Math.min(enCok, r - l), orta = Math.max(l + en / 2, Math.min(r - en / 2, x)), k = Math.abs(orta - x); if (k <= kayma && (!iyi || k < iyi.k)) iyi = { alt: b, orta: Math.round(orta), en: Math.floor(en), k };
      }
      if (iyi && (!secilen || iyi.k < secilen.k - 12)) secilen = iyi; // 12 px'ten az fark için yukarı çıkılmaz
      if (secilen && !yakin) return secilen;
    }
    if (secilen) return secilen;
  }
  return null;
}

// altyazı: telefonda ekranın alt %40'ında kalan en geniş boşluk (yol ve araba görünsün); olmazsa biraz yukarısı
export const sozYer = (W, H, dok, E) => !dok ? bosYer({ W, H, boy: 80, alt: 80, enler: [520, 380, 260], enCok: Math.min(760, W * 0.86), kayma: 24 }, E) : H > W ? bosYer({ W, H, boy: 58, enler: [W - 40, 260, 200] }, E)
  : bosYer({ W, H, boy: 58, alt: 8, enler: [300, 240], enCok: 460, ust: H * 0.6 }, E) ?? bosYer({ W, H, boy: 58, alt: 8, enler: [300, 240, 200], enCok: 460, ust: H * 0.35 }, E);
// telefonda seçenekler: en sağdaki boşluk, sağ başparmağa en yakın yer (dik ekranda orta); eni en uzun yazıya göre, arabayı boşuna örtmesin
export const secYer = (W, H, boy, E, en = 206) => bosYer({ W, H, boy, enler: [en, 150], enCok: en, x: H > W ? W / 2 : W, ust: 40, pay: 4, yakin: H <= W }, E);

export function ekranKur(ctx = {}, { mobil = false } = {}) {
  const kok = document.documentElement, $ = (id) => document.getElementById(id), dokMu = () => kok.classList.contains('dok-acik');
  if (!$('bfStil')) { const s = document.createElement('style'); s.id = 'bfStil'; s.textContent = STIL; document.head.appendChild(s); }
  const oge = (tur, id, ust, sinifAd) => { const e = document.createElement(tur); if (id) e.id = id; if (sinifAd) e.className = sinifAd; ust?.appendChild(e); return e; };
  // DOM'a yalnız değişen yazılır
  const son = new Map(), degis = (e, ad, v) => { let o = son.get(e); if (!o) son.set(e, (o = {})); if (o[ad] === v) return false; o[ad] = v; return true; };
  const metin = (e, v) => { if (degis(e, 'metin', v)) e.textContent = v; }, sinif = (e, ad, v) => { if (degis(e, 's:' + ad, !!v)) e.classList.toggle(ad, !!v); }, stil = (e, ad, v) => { if (degis(e, 'c:' + ad, v)) { if (ad.startsWith('--')) e.style.setProperty(ad, v); else e.style[ad] = v; } };
  // görünür: önce yerini alır, sonra belirir; söner, sonra yer kaplamaz (ipucu.js görünen parçalara binmez: data-ipucu-engel)
  const saat = new Map();
  function gor(e, v) {
    if (!degis(e, 'gor', v)) return; clearTimeout(saat.get(e));
    if (v) { stil(e, 'display', ''); void e.offsetWidth; e.classList.add('gor'); } else { e.classList.remove('gor'); saat.set(e, setTimeout(() => stil(e, 'display', 'none'), (e === bolumEl ? 850 : SOLMA * 1000) + 30)); }
  }
  const kat = oge('div', 'bfKat', document.body);

  // ---- altyazı: iki satır yuvası çapraz geçer ----
  const sozEl = oge('div', 'bfSoz', kat); sozEl.setAttribute('role', 'status'); sozEl.setAttribute('data-ipucu-engel', ''); sozEl.style.transform = 'translateX(-50%)';
  const yuva = [0, 1].map(() => { const e = oge('div', '', sozEl); return { e, ad: oge('div', '', e, 'bfAd'), yazi: oge('div', '', e, 'bfYazi') }; }); let on = 0;
  let soz = null, sozAcik = '', oyalan = 0; // soz: { t, coz } süren söz · sozAcik: ekrandaki yazı · oyalan: bitmiş sözün kalan payı
  stil(sozEl, 'display', 'none');
  const kasettenMi = (s) => s.kaset === true || s.kim === 'baba' || s.kim === 'cocuk' || (!s.kim && /^(baba|cemal|bir çocuk)/i.test(s.ad ?? ''));
  function soyle(s) {
    const { ad = '', renk = '#f0b64a', yazi = '', sn } = s ?? {}; sozCoz(false); if (!yazi) { sozSondur(); return Promise.resolve(true); }
    yuva[on].e.classList.remove('gor'); on ^= 1; const y = yuva[on];
    y.ad.innerHTML = ad && kasettenMi(s) ? KASET_SIMGE : ''; if (ad) y.ad.appendChild(document.createTextNode(String(ad))); y.ad.style.setProperty('--renk', renk); y.yazi.textContent = yazi;
    sozAcik = yazi; gor(sozEl, true); sozYeri(); void y.e.offsetWidth; y.e.classList.add('gor');
    return new Promise((coz) => { soz = { t: sn > 0 ? sn : okumaSuresi(yazi), coz }; });
  }
  function sozCoz(v) { const s = soz; soz = null; if (s) { oyalan = OYALAN; s.coz(v); } }
  function sozSondur() { if (!sozAcik) return; sozAcik = ''; oyalan = 0; for (const y of yuva) y.e.classList.remove('gor'); gor(sozEl, false); }

  // ---- telefonda yer ölçümü: yalnız söz ya da seçenek gelince, ekran boyu değişince ve görünürken yarım saniyede bir (eylem düğmesinin yazısı uzayabilir) ----
  const ALT_ENGEL = '#dokDireksiyon,#dokJoy,#dokSurus,#dokFren,#dokGaz,#dokSag>button,#dokMakine,#dokTarlaBtn,#tuslar,#gosterge', UST_ENGEL = '#gosterge,#harita,#sagDugmeler,#seKart,#seSerit';
  const kutular = (secici) => { const L = []; for (const e of document.querySelectorAll(secici)) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) L.push({ l: r.left - 4, t: r.top - 4, r: r.right + 4, b: r.bottom + 4 }); } return L; };
  let olcT = 0;
  function sozYeri() {
    const W = innerWidth, H = innerHeight, y = sozYer(W, H, dokMu(), kutular(ALT_ENGEL)); olcT = 0.5;
    stil(sozEl, 'bottom', `${y ? y.alt : Math.round(H * 0.4)}px`); stil(sozEl, 'left', `${y ? y.orta : W / 2}px`); stil(sozEl, 'width', `${y ? y.en : Math.min(460, W - 32)}px`);
  }

  // ---- seçenekler: 1 / 2. Tuş yakalama evresinde alınır ve yutulur: oyunun kendi dinleyicisi (kip.js, pencere, kabarma evresi) görmez ----
  const secEl = oge('div', 'bfSec', kat); secEl.setAttribute('role', 'group'); secEl.setAttribute('aria-label', 'Cevap seç'); secEl.setAttribute('data-ipucu-engel', ''); stil(secEl, 'display', 'none');
  let secim = null; // { t, sn, gecen, coz, dugme, cizgi, uzun }
  function sec(yazilar, sn = SEC_SN) {
    secBitir(0); const L = (yazilar ?? []).map((y) => (typeof y === 'string' ? y : y?.yazi ?? '')).filter(Boolean); if (!L.length) return Promise.resolve(0);
    secEl.textContent = ''; stil(secEl, '--say', String(Math.min(3, L.length)));
    const dugme = L.map((yazi, i) => {
      const b = oge('button', '', secEl); b.type = 'button'; b.tabIndex = -1; const k = dokMu() ? null : oge('kbd', '', b); if (k) k.textContent = String(i + 1); oge('span', '', b).textContent = yazi;
      const bas = (e) => { e.preventDefault(); e.stopPropagation(); secYap(i); }; b.addEventListener('pointerdown', bas); b.addEventListener('click', bas); return b; // pointerdown: öbür parmak direksiyondayken click gelmez
    });
    const sureli = sn > 0 && Number.isFinite(sn), kutu = sureli ? oge('div', '', secEl, 'bfSure') : null, cizgi = kutu ? oge('i', '', kutu) : null;
    gor(secEl, true); addEventListener('keydown', tus, true);
    return new Promise((coz) => { secim = { t: sureli ? sn : Infinity, sn, gecen: 0, coz, dugme, cizgi, uzun: Math.max(...L.map((y) => y.length)) }; secYeri(); });
  }
  function secYeri() {
    if (!secim) return; const W = innerWidth, H = innerHeight;
    if (!dokMu()) { for (const a of ['left', 'bottom', 'width']) stil(secEl, a, ''); stil(sozEl, 'transform', `translate(-50%, ${-(secEl.offsetHeight || 56) - 14}px)`); return; } // soru, seçeneklerin üstüne çıkar
    const boy = secEl.offsetHeight || 116, E = kutular(`${ALT_ENGEL},${UST_ENGEL}`), s = sozAcik ? sozEl.getBoundingClientRect() : null;
    if (s) E.push({ l: s.left, r: s.right, t: Math.min(s.top, s.bottom - 58), b: s.bottom });
    const en = Math.round(Math.min(H > W ? 260 : 206, Math.max(150, 36 + secim.uzun * 6.8))), y = secYer(W, H, boy, E, en);
    stil(secEl, 'left', `${Math.round((y ? y.orta : W * 0.66) - (y?.en ?? en) / 2)}px`); stil(secEl, 'width', `${y?.en ?? en}px`); stil(secEl, 'bottom', `${y ? y.alt : Math.round(H * 0.38)}px`);
  }
  function secYap(i) { if (!secim || secim.gecen < SEC_ERKEN || i >= secim.dugme.length || gizliMi()) return; try { navigator.vibrate?.(8); } catch {} secim.dugme[i].classList.add('secildi'); secBitir(i); }
  function secBitir(i) {
    const s = secim; if (!s) return; secim = null; removeEventListener('keydown', tus, true); gor(secEl, false); stil(sozEl, 'transform', 'translateX(-50%)'); if (sozAcik && !soz) oyalan = 0.05; s.coz(i); // soru cevapla birlikte söner
  }
  function tus(e) {
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (!n || !secim || e.altKey || e.ctrlKey || e.metaKey || gizliMi() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return; // Alt+rakam üslup seçer (kip.js)
    if (Number(n[1]) > secim.dugme.length) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) secYap(Number(n[1]) - 1); // tuşun kalkışı yutulmaz: seçenekten önce basılı tuş oyunda takılı kalmasın
  }

  // ---- bölüm adı ----
  const bolumEl = oge('div', 'bfBolum', kat), bUst = oge('small', '', bolumEl), bAd = oge('b', '', bolumEl); stil(bolumEl, 'display', 'none'); let bolumde = null;
  function bolum(ust, ad, sn = 3) {
    bolumBitir(); if (!ust && !ad) return Promise.resolve(); metin(bUst, ust ?? ''); metin(bAd, ad ?? ''); gor(bolumEl, true); sinif(kok, 'bf-bolum', true); // aynı yere yazan mahalle adı (harita-tema.js #yerGiris) o sırada susar
    return new Promise((coz) => { bolumde = { t: Math.max(1, sn), coz }; });
  }
  function bolumBitir() { const b = bolumde; if (!b) return; bolumde = null; gor(bolumEl, false); sinif(kok, 'bf-bolum', false); b.coz(); }

  // ---- kaset kartı ----
  const kasetKap = oge('div', 'bfKasetKap', kat); kasetKap.setAttribute('data-ipucu-engel', ''); stil(kasetKap, 'display', 'none');
  const kasetEl = oge('button', 'bfKaset', kasetKap); kasetEl.type = 'button'; kasetEl.tabIndex = -1;
  const etiket = oge('span', '', kasetEl, 'bfEtiket'), yuzEl = oge('span', '', etiket, 'bfYuz'), kAdEl = oge('span', '', etiket, 'bfKAd'), pencere = oge('span', '', kasetEl, 'bfPencere');
  const makara = ['sol', 'sag'].map((a) => { const m = oge('span', '', pencere, `bfMakara ${a}`); oge('i', '', m); return m; }), ilerKutu = oge('span', '', kasetEl, 'bfIlerle'), iler = oge('i', '', ilerKutu);
  let kasetVar = null, dokun = null, sonSn = null, yerindeT = 0, cagri = false; // yerindeT: sn kaç saniyedir ilerlemiyor
  kasetEl.addEventListener('pointerdown', (e) => { if (!dokun) return; e.preventDefault(); e.stopPropagation(); dokun(); });
  kasetEl.addEventListener('click', (e) => { e.preventDefault(); if (dokun && e.detail === 0) dokun(); }); // yalnız yardımcı teknoloji: parmak ve fare pointerdown'da
  function yuzYaz(y) {
    if (!degis(kasetEl, 'yuz', y)) return; const ilk = !yuzEl.textContent; clearTimeout(saat.get(yuzEl));
    if (ilk) { yuzEl.textContent = y; return; } // çevirme: kart ince görünürken harf değişir
    kasetEl.classList.remove('cevir'); void kasetEl.offsetWidth; kasetEl.classList.add('cevir'); saat.set(yuzEl, setTimeout(() => { yuzEl.textContent = y; }, 380));
  }
  function kaset(k) {
    if (!k) { if (kasetVar) { kasetVar = null; gor(kasetKap, false); } return; }
    const ad = String(k.ad ?? ''), sn = Number.isFinite(k.sn) ? k.sn : null, oran = sn !== null && k.sure > 0 ? Math.min(1, Math.max(0, sn / k.sure)) : null;
    if (!kasetVar) { sonSn = null; yerindeT = 0; yerlestir(); gor(kasetKap, true); } kasetVar = k; cagri = true;
    yuzYaz(String(k.yuz ?? 'a').toLowerCase() === 'a' ? 'A' : 'B'); metin(kAdEl, ad); sinif(kAdEl, 'uzun', ad.length > 14); if (degis(kasetEl, 'etiket', ad)) kasetEl.setAttribute('aria-label', `Kaset: ${ad}`);
    if (sn !== sonSn) { sonSn = sn; yerindeT = 0; }
    stil(ilerKutu, 'visibility', oran === null ? 'hidden' : ''); const o = oran ?? 0; stil(iler, 'transform', `scaleX(${(Math.round(o * 120) / 120).toFixed(3)})`);
    const s = Math.round(o * 16) / 16; stil(makara[0], '--sarim', (1 - 0.5 * s).toFixed(2)); stil(makara[1], '--sarim', (0.5 + 0.5 * s).toFixed(2)); // bant soldan sağa sarılır
  }

  // ---- yönerge ----
  const ipEl = oge('div', 'bfIpucu', kat), ipYazi = oge('span', '', ipEl); ipEl.setAttribute('role', 'status'); stil(ipEl, 'display', 'none'); let ipVar = '';
  function ipucu(yazi) { ipVar = yazi ? String(yazi) : ''; if (ipVar) { yerlestir(); metin(ipYazi, ipVar); } gor(ipEl, !!ipVar); }

  // üst ortadaki sıra (#ustOrta) sonradan kurulabilir: gösterirken bakılır. Dik telefonda sıra bir parmak enine iner, oraya konmaz
  function yerlestir() {
    const orta = $('ustOrta'), dar = innerHeight > innerWidth && dokMu(), ev = orta && !dar ? orta : kat, kev = dokMu() ? ev : kat;
    if (kasetKap.parentElement !== kev) { if (kev === orta) kev.insertBefore(kasetKap, kev.firstChild); else kev.appendChild(kasetKap); }
    if (ipEl.parentElement !== ev) { if (ev === orta) ev.insertBefore(ipEl, kasetKap.parentElement === ev ? kasetKap.nextSibling : ev.firstChild); else ev.appendChild(ipEl); }
  }
  addEventListener('resize', () => { if (kasetVar || ipVar) yerlestir(); if (sozAcik) sozYeri(); secYeri(); });

  // menü, harita, garaj, telefon paneli, konuşma, fotoğraf kipi: ekran gizli (STIL), süreler bekler
  let telEl = null;
  function gizliMi() { const c = kok.classList; if (c.contains('menu-acik') || c.contains('konusma-acik') || c.contains('ekran-ortulu') || c.contains('foto-mod')) return true; telEl ??= $('telefon'); return telEl?.style?.display === 'flex' || !!ctx.harita?.acikMi?.() || !!ctx.garaj?.acikMi?.(); }

  const api = {
    soyle, sec, bolum, kaset, ipucu,
    kapat() { secBitir(0); sozCoz(false); sozSondur(); bolumBitir(); ipucu(null); kaset(null); },
    guncelle(dt) {
      if (!(dt > 0) || !(sozAcik || secim || bolumde || kasetVar)) return;
      if (kasetVar) { if (cagri) { yerindeT += dt; cagri = false; } sinif(kasetEl, 'duruk', sonSn !== null && yerindeT > 0.5); }
      if (gizliMi()) return;
      if (soz) { if ((soz.t -= dt) <= 0) sozCoz(true); } else if (sozAcik && !secim && (oyalan -= dt) <= 0) sozSondur();
      if (secim) {
        const s = secim; s.gecen += dt; s.t -= dt; if (s.t <= 0) secBitir(0); else if (s.cizgi) stil(s.cizgi, 'transform', `scaleX(${(Math.ceil((s.t / s.sn) * 60) / 60).toFixed(3)})`);
      }
      if (bolumde && (bolumde.t -= dt) <= 0) bolumBitir();
      if ((sozAcik || secim) && dokMu() && (olcT -= dt) <= 0) { sozYeri(); secYeri(); }
    },
    get kasetDokun() { return dokun; }, set kasetDokun(f) { dokun = typeof f === 'function' ? f : null; sinif(kasetEl, 'dokunur', !!dokun); },
    get gorunen() { return sozAcik || secim || bolumde || kasetVar || ipVar ? { soz: sozAcik || null, sec: secim ? secim.dugme.length : 0, bolum: bolumde ? bAd.textContent : null, kaset: kasetVar ? { yuz: kasetVar.yuz, ad: kasetVar.ad } : null, ipucu: ipVar || null, gizli: gizliMi() } : null; },
  };
  void mobil; // yerleşim telefon kalitesine değil dokunmatik düzene (html.dok-acik) bakar
  return api;
}
